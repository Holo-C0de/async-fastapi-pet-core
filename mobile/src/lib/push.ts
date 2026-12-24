import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { api } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface PushRegistrationResult {
  ok: boolean;
  message: string;
}

export interface PushPoint {
  latitude: number;
  longitude: number;
}

const EXPO_TOKEN_KEY = 'expo_push_token';
export const PUSH_ENABLED_KEY = 'push_alerts_enabled';
export const PUSH_SOURCE_KEY = 'push_alert_source';
export const PUSH_POINTS_KEY = 'push_alert_points';

export type PushSource = 'auto' | 'points' | 'dynamic';

// Динамический режим: обновление при смещении от 300 м или раз в 10 минут.
const DYNAMIC_MIN_DISTANCE_M = 300;
const DYNAMIC_MAX_INTERVAL_MS = 10 * 60 * 1000;

/** Имя фоновой задачи геолокации (работает даже когда приложение закрыто). */
export const BACKGROUND_LOCATION_TASK = 'foxtrail-background-location';
const DYNAMIC_LAST_SENT_KEY = 'dynamic_last_sent';

async function getStoredToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(EXPO_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function requestPermissionsAndGetToken(): Promise<string> {
  const settings = await Notifications.getPermissionsAsync();
  let granted = settings.granted;
  if (!granted) {
    const request = await Notifications.requestPermissionsAsync();
    granted = request.granted;
  }
  if (!granted) {
    throw new Error('Уведомления запрещены в настройках системы.');
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('pet-alerts', {
      name: 'Питомец рядом',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#f97316',
    });
  }

  const tokenResponse = await Notifications.getExpoPushTokenAsync();
  const token = tokenResponse.data;
  await AsyncStorage.setItem(EXPO_TOKEN_KEY, token);
  return token;
}

async function getCurrentCoords(): Promise<PushPoint | undefined> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return undefined;
    const position = await Location.getCurrentPositionAsync({});
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    return undefined;
  }
}

/**
 * Базовое включение радара: подписка expo-токена.
 * coords — основная точка (авто/динамика), locations — список статичных точек
 * (полностью заменяет набор в БД; пустой массив стирает старые точки).
 */
async function enable(options: { coords?: PushPoint; locations?: PushPoint[] } = {}): Promise<PushRegistrationResult> {
  const token = await requestPermissionsAndGetToken();
  const coords = options.coords ?? (await getCurrentCoords());
  await api.registerExpoToken(token, coords?.latitude, coords?.longitude, options.locations);
  await AsyncStorage.setItem(PUSH_ENABLED_KEY, '1');
  return { ok: true, message: 'Уведомления включены.' };
}

/** Режим «Авто»: точка = текущее местоположение на момент включения. */
export async function enablePushNotifications(): Promise<PushRegistrationResult> {
  return enable();
}

/** Режим «Мои точки»: до 6 статичных точек, полностью заменяют набор в БД. */
export async function enablePushWithLocations(points: PushPoint[]): Promise<PushRegistrationResult> {
  return enable({ locations: points });
}

/** Режим «Динамическая геолокация»: точка обновляется постоянно, даже когда приложение закрыто. */
export async function enableDynamicPush(): Promise<PushRegistrationResult> {
  // Разрешение на фоновую геолокацию запрашиваем ДО включения.
  const background = await Location.requestBackgroundPermissionsAsync();
  if (background.status !== 'granted') {
    throw new Error(
      'Для постоянного отслеживания разрешите доступ к геолокации «Всегда» в настройках системы.',
    );
  }
  const result = await enable();
  // Стираем статичные точки — экономим место в БД.
  const token = await getStoredToken();
  if (token) await api.registerExpoToken(token, undefined, undefined, []);
  await startDynamicTracking();
  return result;
}

function distanceBetweenM(a: PushPoint, b: PushPoint): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function sendDynamicUpdate(coords: PushPoint): Promise<void> {
  const token = await getStoredToken();
  const enabled = await isPushEnabled();
  if (!token || !enabled) return;
  try {
    await AsyncStorage.setItem(
      DYNAMIC_LAST_SENT_KEY,
      JSON.stringify({ ...coords, at: Date.now() }),
    );
    await api.registerExpoToken(token, coords.latitude, coords.longitude);
  } catch {
    // Сеть недоступна — попробуем при следующем обновлении.
  }
}

/**
 * Фоновая задача геолокации: выполняется системой даже когда приложение закрыто.
 * Обновляет координаты токена в БД по тем же правилам, что и на сайте
 * (мин. 300 м смещения либо раз в 10 минут).
 */
TaskManager.defineTask(
  BACKGROUND_LOCATION_TASK,
  async (taskBody: TaskManager.TaskManagerTaskBody) => {
    if (taskBody.error) return;
    const data = taskBody.data as { locations?: Location.LocationObject[] } | undefined;
    const locations = data?.locations;
    if (!locations || locations.length === 0) return;
    const position = locations[locations.length - 1];
    const coords: PushPoint = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
    let last: (PushPoint & { at: number }) | null = null;
    try {
      const raw = await AsyncStorage.getItem(DYNAMIC_LAST_SENT_KEY);
      if (raw) last = JSON.parse(raw) as PushPoint & { at: number };
    } catch {
      last = null;
    }
    const moved = last ? distanceBetweenM(last, coords) : Infinity;
    const elapsed = last ? Date.now() - last.at : Infinity;
    if (!last || moved >= DYNAMIC_MIN_DISTANCE_M || elapsed >= DYNAMIC_MAX_INTERVAL_MS) {
      await sendDynamicUpdate(coords);
    }
  },
);

/**
 * Включает фоновое отслеживание геолокации (foreground service на Android).
 * Работает и когда приложение свёрнуто, и когда полностью закрыто.
 */
export async function startDynamicTracking(): Promise<void> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Нет доступа к геолокации.');
  if (await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK)) return;
  await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: 30_000,
    distanceInterval: 100,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'Питомец рядом: радар уведомлений',
      notificationBody: 'Отслеживаем вашу геолокацию, чтобы присылать уведомления о питомцах рядом.',
      notificationColor: '#f97316',
      killServiceOnDestroy: false,
    },
  });
}

export async function stopDynamicTracking(): Promise<void> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
    }
  } catch {
    // Задача уже остановлена или недоступна — не критично.
  }
  await AsyncStorage.removeItem(DYNAMIC_LAST_SENT_KEY);
}

export async function disablePushNotifications(): Promise<void> {
  await stopDynamicTracking();
  const token = await getStoredToken();
  if (!token) return;
  await api.removeExpoToken(token);
  await AsyncStorage.multiRemove([EXPO_TOKEN_KEY, PUSH_ENABLED_KEY]);
}

export async function isPushEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(PUSH_ENABLED_KEY)) === '1';
  } catch {
    return false;
  }
}

export function addNotificationResponseHandler(
  onOpenPet: (petId: number) => void,
): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const petId = response.notification.request.content.data?.petId;
    if (typeof petId === 'number') onOpenPet(petId);
  });
  return () => subscription.remove();
}

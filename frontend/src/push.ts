import { ApiError, api } from './api';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

export interface PushCoords {
  latitude: number;
  longitude: number;
}

function getCurrentPosition(): Promise<PushCoords> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('push.locationNeeded'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => reject(new Error('push.locationNeeded')),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  });
}

export async function enablePushNotifications(coords?: PushCoords, locations?: PushCoords[]): Promise<string> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('push.unsupported');
  const { publicKey } = await api.getVapidPublicKey();
  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('push.permissionDenied');
  const existing = await registration.pushManager.getSubscription();
  const subscription = existing ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey).buffer as ArrayBuffer }));
  const position = coords ?? (await getCurrentPosition());
  const payload = subscription.toJSON() as Record<string, unknown>;
  payload.latitude = position.latitude;
  payload.longitude = position.longitude;
  if (locations) {
    payload.locations = locations.map((point) => ({ latitude: point.latitude, longitude: point.longitude }));
  }
  await api.pushSubscribe(payload);
  return 'push.enabled';
}

export async function disablePushNotifications(): Promise<void> {
  stopDynamicPushTracking();
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('push.unsupported');
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  await api.pushUnsubscribe(subscription.endpoint);
  try {
    await subscription.unsubscribe();
  } catch {
    /* browser subscription already gone */
  }
}

/* ---------- Динамическая геолокация радара ---------- */

const DYNAMIC_MIN_DISTANCE_M = 300;      // отправлять обновление при смещении от 300 м
const DYNAMIC_MAX_INTERVAL_MS = 10 * 60 * 1000; // или не реже, чем раз в 10 минут

let dynamicWatchId: number | null = null;
let dynamicEndpoint: string | null = null;
let dynamicLastSent: PushCoords | null = null;
let dynamicLastSentAt = 0;
let visibilityListener: (() => void) | null = null;

function distanceBetweenM(a: PushCoords, b: PushCoords): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function sendDynamicUpdate(coords: PushCoords): Promise<void> {
  if (!dynamicEndpoint) return;
  dynamicLastSent = coords;
  dynamicLastSentAt = Date.now();
  try {
    await api.pushUpdateLocation(dynamicEndpoint, coords.latitude, coords.longitude);
  } catch (err) {
    // Подписку удалили/отключили — прекращаем трекинг.
    if (err instanceof ApiError && err.status === 404) stopDynamicPushTracking();
  }
}

/** Слежение за текущей позицией, пока сайт открыт. */
export async function startDynamicPushTracking(): Promise<void> {
  if (dynamicWatchId !== null) return; // уже отслеживаем
  if (!('geolocation' in navigator)) throw new Error('push.locationNeeded');
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) throw new Error('push.unsupported');
  dynamicEndpoint = subscription.endpoint;

  // При возврате на вкладку сразу отправляем свежую точку.
  if (!visibilityListener) {
    visibilityListener = () => {
      if (document.visibilityState !== 'visible') {
        // Сворачивание: успеваем отправить последнюю известную точку.
        if (dynamicLastSent) void sendDynamicUpdate(dynamicLastSent);
        return;
      }
      if (dynamicWatchId === null) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => void sendDynamicUpdate({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => undefined,
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 },
      );
    };
    document.addEventListener('visibilitychange', visibilityListener);
  }

  dynamicWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      const now = Date.now();
      const moved = dynamicLastSent ? distanceBetweenM(dynamicLastSent, coords) : Infinity;
      if (!dynamicLastSent || moved >= DYNAMIC_MIN_DISTANCE_M || now - dynamicLastSentAt >= DYNAMIC_MAX_INTERVAL_MS) {
        void sendDynamicUpdate(coords);
      }
    },
    () => undefined,
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 },
  );
}

export function stopDynamicPushTracking(): void {
  if (dynamicWatchId !== null) {
    navigator.geolocation.clearWatch(dynamicWatchId);
    dynamicWatchId = null;
  }
  if (visibilityListener) {
    document.removeEventListener('visibilitychange', visibilityListener);
    visibilityListener = null;
  }
  dynamicEndpoint = null;
  dynamicLastSent = null;
  dynamicLastSentAt = 0;
}

/**
 * Включение радара в динамическом режиме: подписка + текущая точка,
 * затем стирание старых статичных точек из БД и запуск слежения.
 */
export async function enableDynamicPushNotifications(): Promise<string> {
  await enablePushNotifications(); // подписка + основная координата через getCurrentPosition
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) throw new Error('push.unsupported');
  await api.pushClearLocations(subscription.endpoint); // экономим место: статичных точек больше нет
  await startDynamicPushTracking();
  return 'push.enabled';
}

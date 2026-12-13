import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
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

export async function enablePushNotifications(): Promise<PushRegistrationResult> {
  const settings = await Notifications.getPermissionsAsync();
  let granted = settings.granted;
  if (!granted) {
    const request = await Notifications.requestPermissionsAsync();
    granted = request.granted;
  }
  if (!granted) {
    return { ok: false, message: 'Уведомления запрещены в настройках системы.' };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('pet-alerts', {
      name: 'Питомцы рядом',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#f97316',
    });
  }

  const tokenResponse = await Notifications.getExpoPushTokenAsync();
  const token = tokenResponse.data;

  let latitude: number | undefined;
  let longitude: number | undefined;
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const position = await Location.getCurrentPositionAsync({});
      latitude = position.coords.latitude;
      longitude = position.coords.longitude;
    }
  } catch {
    // Без геолокации токен всё равно регистрируется.
  }

  await api.registerExpoToken(token, latitude, longitude);
  return { ok: true, message: 'Уведомления включены.' };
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

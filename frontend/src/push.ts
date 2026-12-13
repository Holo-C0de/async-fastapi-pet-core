import { api } from './api';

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

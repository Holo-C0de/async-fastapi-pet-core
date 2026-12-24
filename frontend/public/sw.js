self.addEventListener('push', (event) => {
  let data = {}; try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'Питомец рядом';
  const photo = typeof data.image === 'string' && data.image.startsWith('http') ? data.image : null;
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Новое объявление',
    // Иконка: фото питомца (мелкий круглый значок) или фирменная иконка Питомец рядом.
    icon: photo || '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    // Большая фотография питомца (Chrome/Android разворачивает её в шторке).
    image: photo,
    tag: data.petId ? 'pet-' + data.petId : undefined,
    data: { url: data.url || '/' }
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(clients.openWindow(url));
});

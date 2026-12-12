self.addEventListener('push', (event) => {
  let data = {}; try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'Питомец рядом';
  event.waitUntil(self.registration.showNotification(title, { body: data.body || 'Новое объявление', icon: '/vite.svg', badge: '/vite.svg' }));
});
self.addEventListener('notificationclick', (event) => { event.notification.close(); event.waitUntil(clients.openWindow('/')); });
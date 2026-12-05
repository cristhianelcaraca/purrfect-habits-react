// Service worker: permite mostrar notificações (também no Android) e instalar a app
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
// Ao tocar na notificação, abre (ou volta a) a app
self.addEventListener('notificationclick', e => {
  e.notification.close()
  e.waitUntil(clients.matchAll({ type: 'window' }).then(list => (list.length ? list[0].focus() : clients.openWindow('/'))))
})

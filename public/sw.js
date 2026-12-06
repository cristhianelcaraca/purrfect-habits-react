// Service worker: notificações push, instalação como app (iPhone e Android) e abertura ao tocar na notificação
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
// O Android (Chrome) só oferece "Instalar app" se existir um "fetch handler". Não guardamos nada em cache.
self.addEventListener('fetch', () => {})

// O servidor enviou um lembrete: mostra-o (acontece mesmo com a app fechada)
self.addEventListener('push', e => {
  const d = e.data ? e.data.json() : {}
  e.waitUntil(self.registration.showNotification(d.title || 'Purrfect Habits', {
    body: d.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: d.tag, // lembretes do mesmo hábito não se acumulam
    data: { url: d.url || '/' },
  }))
})

// Ao tocar na notificação, abre (ou volta a) a app
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/'
  e.waitUntil(clients.matchAll({ type: 'window' }).then(list => (list.length ? list[0].focus() : clients.openWindow(url))))
})

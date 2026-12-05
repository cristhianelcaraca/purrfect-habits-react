// Funções de notificações, preparadas para telemóveis
export const canNotify = () => 'Notification' in window
export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

// Pede autorização e devolve: 'granted' | 'denied' | 'default' | 'ios-install' | 'unsupported'
export async function askPermission() {
  if (!canNotify()) return isIOS() && !isInstalled() ? 'ios-install' : 'unsupported'
  return Notification.requestPermission()
}

// Mostra uma notificação. No Android é obrigatório usar o service worker (new Notification() falha lá)
export async function showNotif(title, body) {
  if (!canNotify() || Notification.permission !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker?.ready
    if (reg) { await reg.showNotification(title, { body, icon: '/icon-192.png' }); return true }
  } catch (e) { /* tenta o método clássico */ }
  try { new Notification(title, { body }); return true } catch (e) { return false }
}

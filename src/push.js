// Notificações "push": chegam mesmo com a app fechada, enviadas pelo servidor (Supabase) à hora do lembrete.
import { supabase } from './supabase'

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY // chave pública que identifica o nosso servidor
let active = false // este dispositivo está registado?
export const isPushActive = () => active
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

// Converte a chave de texto (base64) para o formato que o browser pede
const toUint8 = b64 => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, c => c.charCodeAt(0))
}
const currentSub = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription()

// Regista este dispositivo (e guarda o fuso horário e o idioma). Devolve '' se correu bem, ou o motivo do erro.
export async function subscribePush(lang) {
  if (!pushSupported()) return 'no-push'
  if (!KEY) return 'Falta a variável VITE_VAPID_PUBLIC_KEY'
  try {
    const reg = await navigator.serviceWorker.ready
    const sub = (await reg.pushManager.getSubscription()) ||
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toUint8(KEY) }))
    const j = sub.toJSON()
    const { error } = await supabase.from('push_subscriptions').upsert(
      { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang },
      { onConflict: 'user_id,endpoint' }
    )
    if (error) return error.message
    active = true
    return ''
  } catch (e) { return e.message }
}

// Ao abrir a app: se já havia permissão, atualiza o registo (fuso horário e idioma podem ter mudado)
export async function syncPush(lang) {
  if (pushSupported() && Notification.permission === 'granted') await subscribePush(lang)
}

// Ao sair da conta: este telemóvel deixa de receber os avisos dessa conta
export async function unsubscribePush() {
  try {
    const s = pushSupported() && (await currentSub())
    if (s) await supabase.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
  } catch { /* sem problema */ }
  active = false
}

export async function pushStatus() {
  if (!pushSupported() || Notification.permission !== 'granted') return false
  return !!(await currentSub())
}

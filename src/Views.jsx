import { useEffect, useState } from 'react'
import { CATS, key, pad, streakOf, bestStreakOf, hname, MAX_BACK, shiftDay, daysBetween } from './data'
import { useL } from './i18n'
import { askPermission, showNotif, canNotify, isIOS, isInstalled } from './notify'
import { subscribePush, pushStatus } from './push'
import { canInstall, onInstallChange, promptInstall } from './install'

const card = 'bg-white border-2 border-ink shadow-neo rounded-3xl p-4'
const catOf = id => CATS.find(c => c.id === id)

/* ---------- HOJE ---------- */
export function Today({ day, setDay, habits, logs, goal, rem, onToggle, onAdd, onDelete }) {
  const L = useL()
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(false)
  const t0 = key(new Date())
  const back = daysBetween(t0, day) // 0 = hoje, 1 = ontem...
  const today = logs[day] || []
  const pct = Math.min(100, Math.round(today.length / goal * 100))
  const list = habits.filter(h => filter === 'all' || h.cat === filter)
  const chips = [['all', L('Todos', 'All')], ...CATS.map(c => [c.id, c.e + ' ' + L(c.pt, c.en)])]

  return (
    <>
      {/* Navegador de dias: ‹ dia anterior · data · dia seguinte › */}
      <div className="flex items-center justify-between mb-3">
        <button disabled={back >= MAX_BACK} onClick={() => setDay(shiftDay(day, -1))} aria-label={L('Dia anterior', 'Previous day')} className="px-3 py-1 border-2 border-ink rounded-xl font-bold bg-white disabled:opacity-30">‹</button>
        <div className="text-center">
          <p className="font-display font-bold capitalize">{back === 0 ? L('Hoje', 'Today') : back === 1 ? L('Ontem', 'Yesterday') : new Date(day + 'T00:00').toLocaleDateString(L('pt-PT', 'en-GB'), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          {back > 0 && <button onClick={() => setDay(t0)} className="text-xs font-bold underline">{L('Voltar a hoje', 'Back to today')}</button>}
        </div>
        <button disabled={back <= 0} onClick={() => setDay(shiftDay(day, 1))} aria-label={L('Dia seguinte', 'Next day')} className="px-3 py-1 border-2 border-ink rounded-xl font-bold bg-white disabled:opacity-30">›</button>
      </div>
      <div className={card}>
        <div className="flex justify-between font-bold text-sm mb-1.5">
          <span>{today.length} {L('de', 'of')} {goal} {L('(meta diária)', '(daily goal)')}</span>
          <span className="text-lavender-dark">{pct}%</span>
        </div>
        <div className="h-5 bg-lavender-light rounded-full border-2 border-ink p-0.5">
          <div className="h-full rounded-full bg-gradient-to-r from-lavender via-coral to-sunny transition-all" style={{ width: pct + '%' }} />
        </div>
      </div>

      <div className="flex items-center justify-between mt-5 mb-2">
        <h2 className="font-display font-bold text-2xl">{back === 0 ? L('Missões de hoje', 'Today’s quests') : L('Missões deste dia', 'Quests for this day')}</h2>
        <button onClick={() => setOpen(true)} className="neo-btn bg-sunny font-display font-bold px-3 py-2 rounded-2xl border-2 border-ink shadow-neo-sm">{L('+ Novo', '+ New')}</button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {chips.map(([id, label]) => (
          <button key={id} onClick={() => setFilter(id)} className={`shrink-0 text-xs font-bold px-3 py-1.5 rounded-full border-2 border-ink ${filter === id ? 'bg-ink text-white' : 'bg-white'}`}>{label}</button>
        ))}
      </div>

      <div className="space-y-2.5 mt-1">
        {list.map(h => {
          const done = today.includes(h.id), c = catOf(h.cat)
          return (
            <div key={h.id} className={`bg-white border-2 border-ink shadow-neo-sm rounded-2xl p-3 flex items-center gap-2 ${done ? 'opacity-75' : ''}`}>
              <button onClick={() => onToggle(h.id)} className="flex flex-1 items-center gap-3 min-w-0 text-left">
                <span className={`w-8 h-8 shrink-0 rounded-xl border-2 border-ink flex items-center justify-center font-bold ${done ? 'bg-mint' : 'bg-cream'}`}>{done ? '✓' : ''}</span>
                <span className={`w-10 h-10 shrink-0 rounded-xl border-2 border-ink flex items-center justify-center text-xl ${c.bg}`}>{h.emoji}</span>
                <span className="min-w-0">
                  <span className={`block font-display font-bold truncate ${done ? 'line-through text-slate-500' : ''}`}>{hname(h, L)}</span>
                  <span className="text-xs font-semibold text-slate-500">{L(c.pt, c.en)} · +10 XP {rem[h.id] ? '· 🔔 ' + rem[h.id] : ''}</span>
                </span>
              </button>
              {h.custom && <button onClick={() => onDelete(h.id)} aria-label={L('Apagar', 'Delete')} className="p-2 text-slate-400">🗑️</button>}
            </div>
          )
        })}
      </div>
      {open && <NewHabit onClose={() => setOpen(false)} onAdd={onAdd} />}
    </>
  )
}

function NewHabit({ onClose, onAdd }) {
  const L = useL()
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('phys')
  const [emoji, setEmoji] = useState('⭐')
  const submit = e => { e.preventDefault(); if (title.trim()) { onAdd({ title: title.trim(), category, emoji }); onClose() } }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
      <form onSubmit={submit} className="bg-cream w-full max-w-md rounded-3xl border-2 border-ink shadow-neo p-5 space-y-3">
        <h3 className="font-display font-bold text-2xl">{L('✨ Novo hábito', '✨ New habit')}</h3>
        <label className="block text-sm font-bold" htmlFor="nh-t">{L('Nome do hábito', 'Habit name')}</label>
        <input id="nh-t" className="fld" maxLength={40} autoFocus value={title} onChange={e => setTitle(e.target.value)} />
        <label className="block text-sm font-bold" htmlFor="nh-c">{L('Categoria', 'Category')}</label>
        <select id="nh-c" className="fld" value={category} onChange={e => setCategory(e.target.value)}>
          {CATS.map(c => <option key={c.id} value={c.id}>{c.e} {L(c.pt, c.en)}</option>)}
        </select>
        <label className="block text-sm font-bold" htmlFor="nh-e">{L('Ícone', 'Icon')}</label>
        <select id="nh-e" className="fld text-xl" value={emoji} onChange={e => setEmoji(e.target.value)}>
          {['⭐', '🎸', '🏃', '🍎', '🎨', '🐶', '🧹', '💻'].map(x => <option key={x}>{x}</option>)}
        </select>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-2xl border-2 border-ink bg-white font-bold">{L('Cancelar', 'Cancel')}</button>
          <button className="neo-btn flex-1 py-2.5 rounded-2xl border-2 border-ink bg-lavender text-white font-bold shadow-neo-sm">{L('Adicionar', 'Add')}</button>
        </div>
      </form>
    </div>
  )
}

/* ---------- SEMANA ---------- */
export function Week({ habits, logs, daily, weekly }) {
  const L = useL()
  const mon = new Date()
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)) // recua até à segunda-feira
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d })
  const met = days.filter(d => (logs[key(d)] || []).length >= daily).length
  return (
    <div className={card}>
      <h2 className="font-display font-bold text-2xl mb-1">{L('Semana perfeita', 'Purrfect week')}</h2>
      <p className="text-sm font-semibold mb-3">{L('Dias com a meta cumprida', 'Days goal reached')}: <b className="text-lavender-dark">{met}/{weekly}</b> {met >= weekly ? L('🎉 Meta semanal atingida!', '🎉 Weekly goal reached!') : ''}</p>
      <div className="flex gap-2">
        {days.map(d => {
          const n = (logs[key(d)] || []).length
          return (
            <div key={key(d)} className="flex flex-col items-center gap-1 flex-1">
              <span className="text-xs font-bold">{n}</span>
              <div className="w-full h-32 flex items-end"><div className={`w-full rounded-t-xl border-2 border-ink ${n >= daily ? 'bg-mint' : 'bg-lavender'}`} style={{ height: Math.max(4, Math.min(100, n / habits.length * 300)) + '%' }} /></div>
              <span className="text-xs font-bold">{d.toLocaleDateString(L('pt-PT', 'en-GB'), { weekday: 'short' }).slice(0, 3)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- MÊS ---------- */
export function Month({ habits, logs, daily, onEdit }) {
  const L = useL()
  const [ref, setRef] = useState(() => new Date())
  const [sel, setSel] = useState(null)
  const y = ref.getFullYear(), m = ref.getMonth()
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const total = new Date(y, m + 1, 0).getDate()
  const done = sel ? (logs[sel] || []).map(id => habits.find(h => h.id === id)).filter(Boolean) : []
  return (
    <div className={card}>
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => setRef(new Date(y, m - 1, 1))} aria-label={L('Mês anterior', 'Previous month')} className="px-3 py-1 border-2 border-ink rounded-xl font-bold">‹</button>
        <h2 className="font-display font-bold text-xl capitalize">{ref.toLocaleDateString(L('pt-PT', 'en-GB'), { month: 'long', year: 'numeric' })}</h2>
        <button onClick={() => setRef(new Date(y, m + 1, 1))} aria-label={L('Mês seguinte', 'Next month')} className="px-3 py-1 border-2 border-ink rounded-xl font-bold">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-slate-500 mb-1.5">
        {L(['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], ['M', 'T', 'W', 'T', 'F', 'S', 'S']).map((x, i) => <span key={i}>{x}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: offset }, (_, i) => <div key={'o' + i} />)}
        {Array.from({ length: total }, (_, i) => {
          const k = `${y}-${pad(m + 1)}-${pad(i + 1)}`, n = (logs[k] || []).length
          const bg = n >= daily ? 'bg-mint' : n > 0 ? 'bg-lavender-light' : 'bg-slate-50'
          return <button key={k} onClick={() => setSel(k)} className={`aspect-square rounded-xl border-2 font-bold text-sm ${bg} ${k === sel ? 'border-ink ring-2 ring-lavender' : 'border-slate-300'}`}>{i + 1}</button>
        })}
      </div>
      <p className="text-xs font-semibold text-slate-500 mt-3">{L('🟩 meta cumprida · 🟪 alguns hábitos', '🟩 goal reached · 🟪 some habits')}</p>
      {sel && (
        <div className="mt-3 pt-3 border-t-2 border-dashed">
          <div className="flex items-center justify-between mb-1">
            <p className="font-bold text-sm">{sel}</p>
            {daysBetween(key(new Date()), sel) >= 0 && daysBetween(key(new Date()), sel) <= MAX_BACK && (
              <button onClick={() => onEdit(sel)} className="text-xs font-bold px-3 py-1 rounded-full border-2 border-ink bg-sunny-light">{L('✏️ Editar este dia', '✏️ Edit this day')}</button>
            )}
          </div>
          {done.length ? done.map(h => <p key={h.id} className="text-sm">{h.emoji} {hname(h, L)}</p>) : <p className="text-sm text-slate-500">{L('Nada registado neste dia.', 'Nothing logged on this day.')}</p>}
        </div>
      )}
    </div>
  )
}

/* ---------- ESTATÍSTICAS ---------- */
export function Stats({ habits, logs, xp, prizes }) {
  const L = useL()
  const per = {}
  CATS.forEach(c => (per[c.id] = 0))
  let tot = 0
  for (let i = 0; i < 30; i++) { // últimos 30 dias
    const d = new Date(); d.setDate(d.getDate() - i)
    ;(logs[key(d)] || []).forEach(id => { const h = habits.find(x => x.id === id); if (h) { tot++; per[h.cat]++ } })
  }
  const box = (a, b) => <div className="bg-white border-2 border-ink shadow-neo-sm rounded-2xl p-3 text-center"><p className="font-display font-bold text-2xl">{a}</p><p className="text-xs font-bold text-slate-500">{b}</p></div>
  const prizeList = Object.entries(prizes)
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {box(Math.round(tot / (habits.length * 30) * 100) + '%', L('Conclusão (30 dias)', 'Completion (30 days)'))}
        {box(streakOf(logs) + ' 🔥', L('Streak atual', 'Current streak'))}
        {box(bestStreakOf(logs), L('Melhor streak', 'Best streak'))}
        {box(xp + ' XP', L('XP total', 'Total XP'))}
      </div>
      <div className={`${card} mt-4 space-y-2.5`}>
        <h3 className="font-display font-bold text-xl">{L('Por categoria', 'By category')}</h3>
        {CATS.map(c => {
          const r = Math.round(per[c.id] / (habits.filter(h => h.cat === c.id).length * 30) * 100)
          return (
            <div key={c.id}>
              <div className="flex justify-between text-xs font-bold"><span>{c.e} {L(c.pt, c.en)}</span><span>{r}%</span></div>
              <div className="h-3 bg-slate-100 rounded-full border border-ink overflow-hidden"><div className="h-full bg-lavender" style={{ width: r + '%' }} /></div>
            </div>
          )
        })}
      </div>
      <div className={`${card} mt-4 bg-lavender-light/60`}>
        <h3 className="font-display font-bold text-xl mb-2">🎁 {L('Prémios do Mochi', 'Mochi’s prizes')}</h3>
        <div className="flex flex-wrap gap-2">
          {prizeList.length ? prizeList.map(([e, n]) => <span key={e} className="bg-sunny-light border-2 border-ink rounded-xl px-2.5 py-1 font-bold">{e} ×{n}</span>) : <span className="text-sm text-slate-500">{L('Conclui hábitos para ganhar prémios!', 'Complete habits to win prizes!')}</span>}
        </div>
      </div>
    </>
  )
}

/* ---------- METAS E LEMBRETES ---------- */
export function Goals({ habits, settings, onGoal, onRem }) {
  const L = useL()
  const [perm, setPerm] = useState(() => (canNotify() ? Notification.permission : ''))
  const [pushOn, setPushOn] = useState(false) // lembretes com a app fechada ativos?
  const [pushErr, setPushErr] = useState('')
  useEffect(() => { pushStatus().then(setPushOn) }, [perm])
  const notif = async () => { // pede autorização e confirma com uma notificação de teste
    const r = await askPermission()
    setPerm(r)
    if (r === 'granted') {
      const err = await subscribePush(L('pt', 'en')) // regista este telemóvel no servidor
      setPushOn(!err)
      setPushErr(err === 'no-push' ? L('Este browser não suporta notificações push.', 'This browser does not support push notifications.') : err)
      showNotif('Purrfect Habits', L('Notificações ativadas! 🐾', 'Notifications enabled! 🐾'))
    }
  }
  const permMsg = {
    granted: L('✅ Notificações ativadas neste dispositivo.', '✅ Notifications enabled on this device.'),
    denied: L('🚫 Bloqueadas. Ativa-as nas definições do browser, nas permissões deste site.', '🚫 Blocked. Enable them in your browser’s site settings.'),
    'ios-install': L('📱 No iPhone, primeiro adiciona a app ao ecrã inicial (Partilhar → Adicionar ao ecrã principal) e abre-a por lá.', '📱 On iPhone, first add the app to your Home Screen (Share → Add to Home Screen) and open it from there.'),
    unsupported: L('Este browser não suporta notificações.', 'This browser does not support notifications.'),
  }[perm]
  return (
    <>
      <div className={`${card} space-y-3`}>
        <h2 className="font-display font-bold text-2xl">🎯 {L('Metas', 'Goals')}</h2>
        <label className="flex items-center justify-between font-semibold text-sm">{L('Hábitos por dia', 'Habits per day')}
          <input type="number" min="1" max={habits.length} defaultValue={settings.daily_goal} onBlur={e => onGoal('daily_goal', e.target.value, habits.length)} className="w-20 border-2 border-ink rounded-xl px-2 py-1" />
        </label>
        <label className="flex items-center justify-between font-semibold text-sm">{L('Dias com meta por semana', 'Goal days per week')}
          <input type="number" min="1" max="7" defaultValue={settings.weekly_goal} onBlur={e => onGoal('weekly_goal', e.target.value, 7)} className="w-20 border-2 border-ink rounded-xl px-2 py-1" />
        </label>
      </div>
      <div className={`${card} mt-4`}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display font-bold text-2xl">🔔 {L('Lembretes', 'Reminders')}</h2>
          <button onClick={notif} className="text-xs font-bold px-3 py-1.5 rounded-full border-2 border-ink bg-sunny-light">{L('Ativar notificações', 'Enable notifications')}</button>
        </div>
        <p className="text-xs text-slate-500 mb-2">{L('Ativa as notificações para receber os lembretes mesmo com a app fechada. No iPhone, a app tem de estar instalada no ecrã inicial.', 'Enable notifications to get reminders even when the app is closed. On iPhone, the app must be installed on the Home Screen.')}</p>
        {permMsg && <p className="text-xs font-bold mb-2">{permMsg}</p>}
        {perm === 'granted' && <p className="text-xs font-bold mb-2">{pushOn ? L('☁️ Lembretes com a app fechada: ativos.', '☁️ Closed-app reminders: active.') : '⚠️ ' + (pushErr || L('Lembretes com a app fechada ainda não ativos.', 'Closed-app reminders not active yet.'))}</p>}
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {habits.map(h => (
            <label key={h.id} className="flex items-center justify-between gap-2 text-sm font-semibold">
              <span className="truncate">{h.emoji} {hname(h, L)}</span>
              <input type="time" value={settings.reminders[h.id] || ''} onChange={e => onRem(h.id, e.target.value)} className="border-2 border-ink rounded-xl px-2 py-1" />
            </label>
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------- AVATAR (foto ou inicial do nome) ---------- */
export function Avatar({ profile, className = 'w-8 h-8' }) {
  return profile.avatar_url
    ? <img src={profile.avatar_url} alt="" className={`${className} rounded-full object-cover border-2 border-ink`} />
    : <span className={`${className} rounded-full border-2 border-ink bg-lavender-light flex items-center justify-center font-display font-bold`}>{profile.name.trim()[0]?.toUpperCase()}</span>
}

/* ---------- JANELA DE CONFIRMAÇÃO ---------- */
export function Confirm({ title, text, yes, no, onYes, onNo }) {
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4">
      <div className="bg-cream w-full max-w-sm rounded-3xl border-2 border-ink shadow-neo p-5 text-center space-y-3">
        <p className="text-4xl">🐱</p>
        <h3 className="font-display font-bold text-2xl">{title}</h3>
        <p className="text-sm font-semibold text-slate-600">{text}</p>
        <div className="flex gap-2 pt-1">
          <button onClick={onNo} className="flex-1 py-2.5 rounded-2xl border-2 border-ink bg-white font-bold">{no}</button>
          <button onClick={onYes} className="neo-btn flex-1 py-2.5 rounded-2xl border-2 border-ink bg-coral text-white font-bold shadow-neo-sm">{yes}</button>
        </div>
      </div>
    </div>
  )
}

// Corta a imagem ao centro (quadrada) e reduz para 256x256 px: ficheiros pequenos e rápidos
async function resizeImage(file, size = 256) {
  const bmp = await createImageBitmap(file)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const s = Math.min(bmp.width, bmp.height)
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size)
  return new Promise(resolve => c.toBlob(resolve, 'image/jpeg', 0.85))
}

/* ---------- PERFIL ---------- */
export function Profile({ user, profile, onSave, onAvatar, onPassword, onLogout }) {
  const L = useL()
  const [f, setF] = useState({ name: profile.name, birth: profile.birth_date, username: profile.username })
  const [msg, setMsg] = useState('')
  const [photoMsg, setPhotoMsg] = useState('') // mensagem junto à foto
  const [pw, setPw] = useState({ cur: '', n1: '', n2: '' })
  const [pwMsg, setPwMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function saveData(e) {
    e.preventDefault()
    if (f.name.trim().length < 2) return setMsg('❌ ' + L('Indica o teu nome.', 'Enter your name.'))
    if (!f.birth || new Date(f.birth) > new Date() || new Date(f.birth).getFullYear() < 1900) return setMsg('❌ ' + L('Data de nascimento inválida.', 'Invalid date of birth.'))
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(f.username)) return setMsg('❌ ' + L('Utilizador: 3 a 20 letras, números ou _', 'Username: 3–20 letters, numbers or _'))
    const r = await onSave({ name: f.name.trim(), birth_date: f.birth, username: f.username.toLowerCase() })
    setMsg(r === '' ? '✅ ' + L('Dados guardados!', 'Saved!') : '❌ ' + (r === 'taken' ? L('Esse utilizador já existe.', 'That username is already taken.') : r))
  }

  async function pickPhoto(e) {
    const file = e.target.files[0]
    e.target.value = '' // permite escolher o mesmo ficheiro outra vez
    if (!file) return
    setBusy(true)
    try {
      setPhotoMsg('⏳ ' + L('A enviar a foto…', 'Uploading photo…'))
      const r = await onAvatar(await resizeImage(file))
      setPhotoMsg(r ? '❌ ' + r : '✅ ' + L('Foto atualizada!', 'Photo updated!'))
    } catch { setPhotoMsg('❌ ' + L('Não foi possível usar essa imagem.', 'Could not use that image.')) }
    setBusy(false)
  }

  async function removePhoto() {
    setBusy(true)
    const r = await onAvatar(null)
    setPhotoMsg(r ? '❌ ' + r : '✅ ' + L('Foto removida.', 'Photo removed.'))
    setBusy(false)
  }

  async function savePw(e) {
    e.preventDefault()
    if (!pw.cur) return setPwMsg('❌ ' + L('Indica a senha atual.', 'Enter your current password.'))
    if (pw.n1.length < 6) return setPwMsg('❌ ' + L('A nova senha precisa de pelo menos 6 caracteres.', 'New password needs at least 6 characters.'))
    if (pw.n1 !== pw.n2) return setPwMsg('❌ ' + L('As senhas não coincidem.', 'Passwords do not match.'))
    const r = await onPassword(pw.cur, pw.n1)
    if (r === '') { setPw({ cur: '', n1: '', n2: '' }); setPwMsg('✅ ' + L('Senha alterada!', 'Password changed!')) }
    else setPwMsg('❌ ' + (r === 'wrong' ? L('Senha atual incorreta.', 'Current password is wrong.') : r))
  }

  return (
    <>
      <div className={`${card} space-y-3`}>
        <h2 className="font-display font-bold text-2xl">👤 {L('O meu perfil', 'My profile')}</h2>
        <div className="flex items-center gap-4">
          <Avatar profile={profile} className="w-24 h-24 text-3xl" />
          <div className="space-y-2">
            <label className={`neo-btn inline-block cursor-pointer text-sm font-bold px-3 py-2 rounded-2xl border-2 border-ink bg-sunny shadow-neo-sm ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
              <input type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
              📷 {L('Alterar foto', 'Change photo')}
            </label>
            {profile.avatar_url && <button disabled={busy} onClick={removePhoto} className="block text-xs font-bold underline">{L('Remover foto', 'Remove photo')}</button>}
            {photoMsg && <p role="status" className="text-xs font-bold max-w-[11rem]">{photoMsg}</p>}
          </div>
        </div>
        <form onSubmit={saveData} className="space-y-3">
          <label className="block text-xs font-bold">{L('Nome', 'Name')}<input className="fld mt-1" maxLength={40} value={f.name} onChange={set('name')} /></label>
          <label className="block text-xs font-bold">{L('Data de nascimento', 'Date of birth')}<input className="fld mt-1" type="date" value={f.birth} onChange={set('birth')} /></label>
          <label className="block text-xs font-bold">{L('Nome de utilizador', 'Username')}<input className="fld mt-1" maxLength={20} value={f.username} onChange={set('username')} /></label>
          <label className="block text-xs font-bold">Email<input className="fld mt-1 opacity-60" value={user.email} disabled /></label>
          <button className="neo-btn w-full bg-lavender text-white font-display font-bold py-2.5 rounded-2xl border-2 border-ink shadow-neo-sm">{L('Guardar dados', 'Save')}</button>
          {msg && <p role="status" className="text-sm font-bold">{msg}</p>}
        </form>
      </div>

      <form onSubmit={savePw} className={`${card} mt-4 space-y-3`}>
        <h3 className="font-display font-bold text-xl">🔒 {L('Alterar senha', 'Change password')}</h3>
        <input className="fld" type="password" autoComplete="current-password" aria-label="Current password" placeholder={L('Senha atual', 'Current password')} value={pw.cur} onChange={e => setPw({ ...pw, cur: e.target.value })} />
        <input className="fld" type="password" autoComplete="new-password" aria-label="New password" placeholder={L('Nova senha (mín. 6 caracteres)', 'New password (min. 6 characters)')} value={pw.n1} onChange={e => setPw({ ...pw, n1: e.target.value })} />
        <input className="fld" type="password" autoComplete="new-password" aria-label="Repeat new password" placeholder={L('Repetir nova senha', 'Repeat new password')} value={pw.n2} onChange={e => setPw({ ...pw, n2: e.target.value })} />
        <button className="neo-btn w-full bg-white font-display font-bold py-2.5 rounded-2xl border-2 border-ink shadow-neo-sm">{L('Alterar senha', 'Change password')}</button>
        {pwMsg && <p role="status" className="text-sm font-bold">{pwMsg}</p>}
      </form>

      <InstallCard />

      <button onClick={onLogout} className="neo-btn w-full mt-4 bg-coral-light text-coral-dark font-display font-bold py-3 rounded-2xl border-2 border-ink shadow-neo-sm">⎋ {L('Sair da conta', 'Log out')}</button>
    </>
  )
}

/* ---------- INSTALAR A APP NO ECRÃ INICIAL ---------- */
function InstallCard() {
  const L = useL()
  const [, refresh] = useState(0)
  useEffect(() => onInstallChange(() => refresh(n => n + 1)), []) // atualiza quando o Android avisa que dá para instalar
  return (
    <div className={`${card} mt-4 space-y-2`}>
      <h3 className="font-display font-bold text-xl">📲 {L('Instalar no telemóvel', 'Install on your phone')}</h3>
      {isInstalled() ? <p className="text-sm font-bold">✅ {L('App instalada neste dispositivo.', 'App installed on this device.')}</p>
        : canInstall() ? <button onClick={promptInstall} className="neo-btn w-full bg-sunny font-display font-bold py-2.5 rounded-2xl border-2 border-ink shadow-neo-sm">📲 {L('Instalar app', 'Install app')}</button>
        : isIOS() ? <p className="text-sm font-semibold">{L('No iPhone: toca em Partilhar → Adicionar ao ecrã principal.', 'On iPhone: tap Share → Add to Home Screen.')}</p>
        : <p className="text-sm font-semibold">{L('No Android: abre o menu ⋮ do Chrome e escolhe Instalar app (ou Adicionar ao ecrã inicial).', 'On Android: open Chrome’s ⋮ menu and choose Install app (or Add to Home screen).')}</p>}
    </div>
  )
}

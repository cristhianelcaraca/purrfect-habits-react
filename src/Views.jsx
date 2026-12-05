import { useState } from 'react'
import { CATS, key, pad, streakOf, bestStreakOf, hname, MAX_BACK, shiftDay, daysBetween } from './data'
import { useL } from './i18n'
import { askPermission, showNotif, canNotify } from './notify'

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
  const notif = async () => { // pede autorização e confirma com uma notificação de teste
    const r = await askPermission()
    setPerm(r)
    if (r === 'granted') showNotif('Purrfect Habits', L('Notificações ativadas! 🐾', 'Notifications enabled! 🐾'))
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
        <p className="text-xs text-slate-500 mb-2">{L('Os lembretes só tocam com a app aberta (no telemóvel, mantém-na aberta ou instalada).', 'Reminders only ring while the app is open (on mobile, keep it open or installed).')}</p>
        {permMsg && <p className="text-xs font-bold mb-2">{permMsg}</p>}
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

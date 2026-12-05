import { useState } from 'react'
import { supabase } from './supabase'
import { useL } from './i18n'
import Mochi from './Mochi'

export default function Auth({ toggleLang, expired }) {
  const L = useL()
  const [mode, setMode] = useState('login') // 'login' | 'r1' (dados pessoais) | 'r2' (utilizador e senha)
  const [f, setF] = useState({ name: '', birth: '', email: '', username: '', pass: '', pass2: '' })
  const [msg, setMsg] = useState({ err: expired ? L('O link expirou ou já foi usado. Pede um novo.', 'The link expired or was already used. Request a new one.') : '', ok: '' })
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value }) // atualiza um campo do formulário
  const fail = err => setMsg({ err, ok: '' })

  async function submit(e) {
    e.preventDefault()
    setMsg({ err: '', ok: '' })

    if (mode === 'login') {
      setBusy(true)
      const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.pass })
      setBusy(false)
      if (error) fail(L('Email ou senha incorretos.', 'Wrong email or password.'))
      return // se correu bem, o App deteta a sessão e mostra o painel
    }

    if (mode === 'forgot') { // "Esqueci a minha senha": envia um email com um link
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return fail(L('Email inválido.', 'Invalid email.'))
      setBusy(true)
      const { error } = await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: window.location.origin })
      setBusy(false)
      if (error) return fail(error.message.toLowerCase().includes('rate') ? L('Demasiados pedidos. Tenta outra vez daqui a alguns minutos.', 'Too many requests. Try again in a few minutes.') : error.message)
      // A mesma mensagem aparece exista ou não o email (assim ninguém descobre quem tem conta)
      return setMsg({ err: '', ok: L('Se este email estiver registado, vais receber um link para criar uma nova senha.', 'If this email is registered, you’ll receive a link to set a new password.') })
    }

    if (mode === 'r1') { // passo 1
      if (f.name.trim().length < 2) return fail(L('Indica o teu nome.', 'Enter your name.'))
      if (!f.birth || new Date(f.birth) > new Date() || new Date(f.birth).getFullYear() < 1900) return fail(L('Data de nascimento inválida.', 'Invalid date of birth.'))
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return fail(L('Email inválido.', 'Invalid email.'))
      return setMode('r2')
    }

    // passo 2: valida e cria a conta no Supabase
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(f.username)) return fail(L('Utilizador: 3 a 20 letras, números ou _', 'Username: 3–20 letters, numbers or _'))
    if (f.pass.length < 6) return fail(L('A senha precisa de pelo menos 6 caracteres.', 'Password needs at least 6 characters.'))
    if (f.pass !== f.pass2) return fail(L('As senhas não coincidem.', 'Passwords do not match.'))
    setBusy(true)
    const { data, error } = await supabase.auth.signUp({
      email: f.email.trim(),
      password: f.pass,
      // "data" vai para o trigger da base de dados, que cria o perfil
      options: { data: { name: f.name.trim(), birth_date: f.birth, username: f.username.toLowerCase() } },
    })
    setBusy(false)
    if (error) return fail(error.message.includes('Database') ? L('Esse utilizador já existe.', 'That username is already taken.') : error.message)
    if (!data.session) { // projeto com confirmação por email ativa
      setMode('login')
      setMsg({ err: '', ok: L('Conta criada! Confirma o teu email para entrar.', 'Account created! Check your email to confirm it.') })
    }
  }

  const label = mode === 'forgot' ? L('Enviar link 📧', 'Send link 📧') : mode === 'login' ? L('Entrar 🚀', 'Log in 🚀') : mode === 'r1' ? L('Continuar →', 'Continue →') : L('Criar conta 🎉', 'Create account 🎉')

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form noValidate onSubmit={submit} className="bg-white border-2 border-ink shadow-neo rounded-3xl p-6 w-full max-w-sm text-center space-y-3">
        <button type="button" onClick={toggleLang} className="float-right text-xs font-bold px-3 py-1.5 rounded-full border-2 border-ink bg-sunny-light">{L('🌐 EN', '🌐 PT')}</button>
        <Mochi className="w-36 h-36 mx-auto idle clear-both" />
        <h1 className="font-display font-bold text-3xl">Purrfect<span className="text-lavender-dark">Habits</span></h1>
        <p className="text-sm font-semibold text-slate-600">{L('O Mochi está à tua espera! 🐾', 'Mochi is waiting for you! 🐾')}</p>

        <div className="space-y-3 text-left">
          {mode === 'login' && <>
            <input className="fld" type="email" autoComplete="email" aria-label="Email" placeholder="Email" value={f.email} onChange={set('email')} />
            <input className="fld" type="password" autoComplete="current-password" aria-label="Password" placeholder={L('Senha', 'Password')} value={f.pass} onChange={set('pass')} />
          </>}
          {mode === 'forgot' && <>
            <p className="text-xs font-bold text-slate-500">{L('Indica o email da tua conta e enviamos-te um link.', 'Enter your account email and we’ll send you a link.')}</p>
            <input className="fld" type="email" autoComplete="email" aria-label="Email" placeholder="Email" value={f.email} onChange={set('email')} />
          </>}
          {mode === 'r1' && <>
            <p className="text-xs font-bold text-slate-500">{L('Passo 1 de 2 · Cadastro', 'Step 1 of 2 · Sign up')}</p>
            <input className="fld" maxLength={40} autoComplete="name" aria-label="Name" placeholder={L('Nome completo', 'Full name')} value={f.name} onChange={set('name')} />
            <label htmlFor="birth" className="block text-xs font-bold">{L('Data de nascimento', 'Date of birth')}</label>
            <input id="birth" className="fld" type="date" autoComplete="bday" value={f.birth} onChange={set('birth')} />
            <input className="fld" type="email" autoComplete="email" aria-label="Email" placeholder="Email" value={f.email} onChange={set('email')} />
          </>}
          {mode === 'r2' && <>
            <p className="text-xs font-bold text-slate-500">{L('Passo 2 de 2 · Cria o teu acesso', 'Step 2 of 2 · Create your login')}</p>
            <input className="fld" maxLength={20} autoComplete="username" aria-label="Username" placeholder={L('Nome de utilizador', 'Username')} value={f.username} onChange={set('username')} />
            <input className="fld" type="password" autoComplete="new-password" aria-label="Password" placeholder={L('Senha (mín. 6 caracteres)', 'Password (min. 6 characters)')} value={f.pass} onChange={set('pass')} />
            <input className="fld" type="password" autoComplete="new-password" aria-label="Repeat password" placeholder={L('Repetir senha', 'Repeat password')} value={f.pass2} onChange={set('pass2')} />
          </>}
        </div>

        <p role="alert" className="text-sm font-bold text-coral-dark min-h-[1.25rem]">{msg.err}</p>
        {msg.ok && <p className="text-sm font-bold text-mint-dark">{msg.ok}</p>}
        <button disabled={busy} className="neo-btn w-full bg-lavender text-white font-display font-bold text-lg py-3 rounded-2xl border-2 border-ink shadow-neo disabled:opacity-60">{label}</button>
        {mode === 'login' && <button type="button" className="block mx-auto text-xs font-bold underline" onClick={() => { setMsg({ err: '', ok: '' }); setMode('forgot') }}>{L('Esqueci a minha senha', 'Forgot my password')}</button>}
        <button type="button" className="text-sm font-bold underline" onClick={() => { setMsg({ err: '', ok: '' }); setMode(mode === 'login' ? 'r1' : 'login') }}>
          {mode === 'login' ? L('Ainda não tens conta? Cadastra-te', 'No account yet? Sign up') : L('Já tenho conta · Entrar', 'I have an account · Log in')}
        </button>
      </form>
    </div>
  )
}

// Ecrã para escolher a nova senha (aparece quando a pessoa abre o link recebido por email)
export function NewPassword({ onDone }) {
  const L = useL()
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setErr('')
    if (p1.length < 6) return setErr(L('A senha precisa de pelo menos 6 caracteres.', 'Password needs at least 6 characters.'))
    if (p1 !== p2) return setErr(L('As senhas não coincidem.', 'Passwords do not match.'))
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: p1 }) // o link já deu uma sessão temporária
    setBusy(false)
    if (error) return setErr(error.message)
    window.history.replaceState(null, '', window.location.pathname) // limpa o link da barra de endereço
    onDone()
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white border-2 border-ink shadow-neo rounded-3xl p-6 w-full max-w-sm text-center space-y-3">
        <Mochi className="w-32 h-32 mx-auto idle" />
        <h1 className="font-display font-bold text-2xl">{L('Nova senha', 'New password')}</h1>
        <input className="fld" type="password" autoComplete="new-password" aria-label="Password" placeholder={L('Nova senha (mín. 6 caracteres)', 'New password (min. 6 characters)')} value={p1} onChange={e => setP1(e.target.value)} />
        <input className="fld" type="password" autoComplete="new-password" aria-label="Repeat password" placeholder={L('Repetir senha', 'Repeat password')} value={p2} onChange={e => setP2(e.target.value)} />
        <p role="alert" className="text-sm font-bold text-coral-dark min-h-[1.25rem]">{err}</p>
        <button disabled={busy} className="neo-btn w-full bg-lavender text-white font-display font-bold text-lg py-3 rounded-2xl border-2 border-ink shadow-neo disabled:opacity-60">{L('Guardar senha ✅', 'Save password ✅')}</button>
      </form>
    </div>
  )
}

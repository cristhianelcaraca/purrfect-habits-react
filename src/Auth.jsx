import { useState } from 'react'
import { supabase } from './supabase'
import { useL } from './i18n'
import Mochi from './Mochi'

export default function Auth({ toggleLang }) {
  const L = useL()
  const [mode, setMode] = useState('login') // 'login' | 'r1' (dados pessoais) | 'r2' (utilizador e senha)
  const [f, setF] = useState({ name: '', birth: '', email: '', username: '', pass: '', pass2: '' })
  const [msg, setMsg] = useState({ err: '', ok: '' })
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

  const label = mode === 'login' ? L('Entrar 🚀', 'Log in 🚀') : mode === 'r1' ? L('Continuar →', 'Continue →') : L('Criar conta 🎉', 'Create account 🎉')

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
        <button type="button" className="text-sm font-bold underline" onClick={() => { setMsg({ err: '', ok: '' }); setMode(mode === 'login' ? 'r1' : 'login') }}>
          {mode === 'login' ? L('Ainda não tens conta? Cadastra-te', 'No account yet? Sign up') : L('Já tenho conta · Entrar', 'I have an account · Log in')}
        </button>
      </form>
    </div>
  )
}

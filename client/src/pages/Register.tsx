import { useState } from 'react'
import type { FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { AuthLayout, AuthLink, Field, inputClass } from './AuthShared'

export default function RegisterPage() {
  const { user, loading, register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (password !== confirm) {
      setError('As senhas não coincidem.')
      return
    }
    if (password.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await register({ name: name.trim(), username: username.trim().toLowerCase(), email: email.trim(), password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Criar conta"
      subtitle="Junte-se ao InstaX e compartilhe seus momentos."
      footer={
        <>
          Já tem conta? <AuthLink to="/login">Entrar</AuthLink>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome">
          <input className={inputClass} type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
        </Field>
        <Field label="Nome de usuário">
          <input
            className={inputClass}
            type="text"
            autoComplete="username"
            required
            pattern="[a-zA-Z0-9_.-]+"
            title="Use apenas letras, números, ponto, hífen e sublinhado."
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))}
            placeholder="seu.usuario"
          />
        </Field>
        <Field label="E-mail">
          <input className={inputClass} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" />
        </Field>
        <Field label="Senha">
          <input className={inputClass} type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" />
        </Field>
        <Field label="Confirmar senha" error={error ?? undefined}>
          <input className={inputClass} type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repita a senha" />
        </Field>
        <button
          type="submit"
          disabled={busy}
          className="brand-gradient flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Criar conta
        </button>
      </form>
    </AuthLayout>
  )
}

import { LogOut, Moon, ShieldCheck, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Avatar } from '../components/Avatar'
import { ThemeToggle } from '../components/ThemeToggle'

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Configurações</h1>

      {user && (
        <section className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900" aria-label="Conta">
          <Avatar name={user.name} avatarUrl={user.avatarUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">@{user.username}</p>
          </div>
          <Link
            to={`/profile/${user.username}`}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-semibold transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            <User className="h-4 w-4" aria-hidden />
            Ver perfil
          </Link>
        </section>
      )}

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900" aria-label="Aparência">
        <h2 className="mb-1 flex items-center gap-2 font-semibold">
          <Moon className="h-5 w-5 text-indigo-600" aria-hidden />
          Aparência
        </h2>
        <p className="mb-3 text-sm text-zinc-500 dark:text-zinc-400">
          O tema fica salvo neste navegador.
        </p>
        <ThemeToggle />
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900" aria-label="Privacidade">
        <h2 className="mb-1 flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-5 w-5 text-indigo-600" aria-hidden />
          Privacidade
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Seu perfil é público dentro do InstaX. Apenas pessoas que você segue podem ver suas
          publicações no feed delas; qualquer pessoa pode visitar seu perfil.
        </p>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900" aria-label="Sessão">
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/login')
          }}
          className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Sair da conta
        </button>
      </section>

      <p className="text-center text-xs text-zinc-400">InstaX · versão 0.1.0</p>
    </div>
  )
}

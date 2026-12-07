import { Bell, Compass, Home, LogOut, MessageCircle, PlusCircle, Search, Settings, Sparkles, User } from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Avatar } from './Avatar'
import { ThemeToggle } from './ThemeToggle'

const LINKS = [
  { to: '/', label: 'Início', icon: Home },
  { to: '/explore', label: 'Explorar', icon: Compass },
  { to: '/stories', label: 'Stories', icon: Sparkles },
  { to: '/messages', label: 'Mensagens', icon: MessageCircle },
  { to: '/notifications', label: 'Notificações', icon: Bell },
  { to: '/settings', label: 'Configurações', icon: Settings },
]

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="InstaX — página inicial">
      <span className="brand-gradient flex h-9 w-9 items-center justify-center rounded-xl text-lg font-black text-white" aria-hidden>
        X
      </span>
      <span className="brand-text text-2xl font-black tracking-tight">InstaX</span>
    </Link>
  )
}

/** Barra superior (mobile e desktop). */
export function TopBar() {
  const { user } = useAuth()
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
        <Logo />
        <div className="flex items-center gap-1">
          <Link
            to="/explore"
            aria-label="Buscar"
            className="rounded-full p-2 text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800 md:hidden"
          >
            <Search className="h-5 w-5" aria-hidden />
          </Link>
          <Link
            to="/messages"
            aria-label="Mensagens"
            className="rounded-full p-2 text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800 md:hidden"
          >
            <MessageCircle className="h-5 w-5" aria-hidden />
          </Link>
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          {user && (
            <Link to={`/profile/${user.username}`} aria-label="Meu perfil" className="rounded-full">
              <Avatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

/** Menu lateral (desktop). */
export function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 flex-col gap-1 overflow-y-auto py-4 pr-2 md:flex">
      <nav aria-label="Navegação principal" className="flex flex-col gap-1">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }: { isActive: boolean }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                  : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
              }`
            }
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label}
          </NavLink>
        ))}
        <NavLink
          to="/create"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <PlusCircle className="h-5 w-5" aria-hidden />
          Criar publicação
        </NavLink>
      </nav>

      {user && (
        <div className="mt-auto rounded-2xl border border-zinc-200 p-3 dark:border-zinc-800">
          <Link to={`/profile/${user.username}`} className="flex items-center gap-3">
            <Avatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">@{user.username}</span>
            </span>
            <User className="ml-auto h-4 w-4 text-zinc-400" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/login')
            }}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Sair
          </button>
        </div>
      )}
    </aside>
  )
}

/** Navegação inferior (mobile). */
export function BottomNav() {
  const items = [
    { to: '/', label: 'Início', icon: Home },
    { to: '/explore', label: 'Explorar', icon: Compass },
    { to: '/create', label: 'Criar', icon: PlusCircle },
    { to: '/stories', label: 'Stories', icon: Sparkles },
    { to: '/messages', label: 'Mensagens', icon: MessageCircle },
  ]
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-center justify-around">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              aria-label={label}
              className={({ isActive }: { isActive: boolean }) =>
                `flex flex-col items-center gap-0.5 px-3 py-2 text-[11px] ${
                  isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500 dark:text-zinc-400'
                }`
              }
            >
              <Icon className="h-6 w-6" aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

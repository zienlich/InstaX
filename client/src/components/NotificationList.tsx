import { Heart, MessageCircle, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { NotificationItem } from '../lib/api'
import { timeAgo } from '../lib/utils'
import { Avatar } from './Avatar'

const ICONS: Record<string, typeof Heart> = {
  like: Heart,
  comment: MessageCircle,
  follow: UserPlus,
  message: MessageCircle,
}

function notificationText(n: NotificationItem): string {
  if (n.text) return n.text
  const name = n.actor?.name ?? 'Alguém'
  switch (n.type) {
    case 'like':
      return `${name} curtiu sua publicação.`
    case 'comment':
      return `${name} comentou na sua publicação.`
    case 'follow':
      return `${name} começou a seguir você.`
    case 'message':
      return `${name} te enviou uma mensagem.`
    default:
      return `${name} interagiu com você.`
  }
}

export function NotificationList({
  notifications,
  onRead,
}: {
  notifications: NotificationItem[]
  onRead?: (id: string) => void
}) {
  if (notifications.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
        <p className="font-semibold">Nenhuma notificação por aqui</p>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Quando alguém curtir, comentar ou seguir você, vai aparecer aqui.
        </p>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
      {notifications.map((n) => {
        const Icon = ICONS[n.type] ?? Heart
        const body = (
          <span className="flex items-start gap-3 px-4 py-3">
            {n.actor ? (
              <Avatar name={n.actor.name} avatarUrl={n.actor.avatarUrl} size="md" />
            ) : (
              <span className="brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-sm">{notificationText(n)}</span>
              <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">{timeAgo(n.createdAt)}</span>
            </span>
            {!n.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-600" aria-label="Não lida" />}
          </span>
        )
        return (
          <li key={n.id} className={n.read ? '' : 'bg-indigo-50/60 dark:bg-indigo-950/40'}>
            {n.postId ? (
              <Link to={`/posts/${n.postId}`} onClick={() => onRead?.(n.id)} className="block transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                {body}
              </Link>
            ) : n.actor ? (
              <Link to={`/profile/${n.actor.username}`} onClick={() => onRead?.(n.id)} className="block transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                {body}
              </Link>
            ) : (
              <button type="button" onClick={() => onRead?.(n.id)} className="block w-full text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                {body}
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

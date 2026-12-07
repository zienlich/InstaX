import { useCallback, useEffect, useState } from 'react'
import { MessageCircle, Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import type { Conversation } from '../lib/api'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { timeAgo } from '../lib/utils'

export default function MessagesPage() {
  const location = useLocation()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)

  const startWith = (location.state as { startWith?: string } | null)?.startWith

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setConversations(await api.conversations())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar as conversas.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function startConversation(username: string) {
    setStarting(true)
    setStartError(null)
    try {
      // O contrato cria conversa por userId; resolve o username primeiro.
      const other = await api.getUser(username)
      const conv = await api.createConversation(other.id)
      setConversations((list) => [conv, ...list.filter((c) => c.id !== conv.id)])
      // Navega para a conversa recém-criada.
      window.location.assign(`/messages/${conv.id}`)
    } catch (err) {
      setStartError(err instanceof Error ? err.message : 'Não foi possível iniciar a conversa.')
    } finally {
      setStarting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mensagens</h1>
      </div>

      {startWith && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950">
          <p className="text-sm">
            Iniciar conversa com <strong>@{startWith}</strong>?
          </p>
          <button
            type="button"
            onClick={() => void startConversation(startWith)}
            disabled={starting}
            className="brand-gradient mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden />
            {starting ? 'Criando…' : 'Nova conversa'}
          </button>
          {startError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {startError}
            </p>
          )}
        </div>
      )}

      {loading ? (
        <Spinner label="Carregando conversas…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => void load()} />
      ) : conversations.length === 0 ? (
        <EmptyState
          title="Nenhuma conversa ainda"
          description="Visite o perfil de alguém e toque em “Mensagem” para começar a conversar."
        />
      ) : (
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link to={`/messages/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                <Avatar name={c.otherUser.name} avatarUrl={c.otherUser.avatarUrl} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{c.otherUser.name}</span>
                    {c.updatedAt && <span className="shrink-0 text-xs text-zinc-400">{timeAgo(c.updatedAt)}</span>}
                  </span>
                  <span className="block truncate text-sm text-zinc-500 dark:text-zinc-400">
                    {c.lastMessage ? c.lastMessage.text : 'Conversa iniciada'}
                  </span>
                </span>
                {c.unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs font-bold text-white" aria-label={`${c.unreadCount} mensagens não lidas`}>
                    {c.unreadCount}
                  </span>
                )}
                <MessageCircle className="h-4 w-4 shrink-0 text-zinc-300 dark:text-zinc-600" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

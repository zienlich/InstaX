import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, Send } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Message } from '../lib/api'
import { useAuth } from '../lib/auth'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { timeAgo } from '../lib/utils'

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      setMessages(await api.getMessages(id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar as mensagens.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Atualização periódica simples (o contrato não prevê websocket).
  useEffect(() => {
    if (!id) return
    const t = window.setInterval(() => {
      api.getMessages(id).then(setMessages).catch(() => undefined)
    }, 15000)
    return () => window.clearInterval(t)
  }, [id])

  async function send(e: FormEvent) {
    e.preventDefault()
    const content = text.trim()
    if (!content || !id) return
    setSending(true)
    setSendError(null)
    try {
      const created = await api.sendMessage(id, content)
      setMessages((m) => [...m, created])
      setText('')
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Não foi possível enviar a mensagem.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem-6rem)] flex-col md:h-[calc(100vh-3.5rem-2rem)]">
      <div className="mb-3 flex items-center gap-2">
        <Link to="/messages" aria-label="Voltar para conversas" className="rounded-full p-2 transition hover:bg-zinc-200 dark:hover:bg-zinc-800">
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <h1 className="text-xl font-bold">Conversa</h1>
      </div>

      {loading ? (
        <Spinner label="Carregando mensagens…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => void load()} />
      ) : messages.length === 0 ? (
        <EmptyState title="Nenhuma mensagem ainda" description="Envie a primeira mensagem abaixo." />
      ) : (
        <div className="flex-1 space-y-3 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900" aria-live="polite">
          {messages.map((m) => {
            const mine = user?.id === m.senderId
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 ${mine ? 'brand-gradient text-white' : 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'}`}>
                  <p className="whitespace-pre-wrap text-sm">{m.text}</p>
                  <p className={`mt-1 text-right text-[11px] ${mine ? 'text-white/70' : 'text-zinc-400'}`}>{timeAgo(m.createdAt)}</p>
                </div>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>
      )}

      <form onSubmit={send} className="mt-3 flex items-center gap-2">
        <label htmlFor="dm-text" className="sr-only">
          Escrever mensagem
        </label>
        <input
          id="dm-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escreva uma mensagem…"
          maxLength={1000}
          className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:ring-indigo-900"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Enviar mensagem"
          className="brand-gradient rounded-full p-3 text-white transition hover:opacity-90 disabled:opacity-40"
        >
          <Send className="h-5 w-5" aria-hidden />
        </button>
      </form>
      {sendError && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {sendError}
        </p>
      )}
    </div>
  )
}

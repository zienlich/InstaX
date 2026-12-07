import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { NotificationItem } from '../lib/api'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { NotificationList } from '../components/NotificationList'

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.notifications()
      setItems(res.notifications)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar as notificações.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function markRead(id: string) {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)))
    try {
      await api.readNotification(id)
    } catch {
      // A marcação é best-effort; o item já aparece como lido na tela.
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Notificações</h1>
      {loading ? (
        <Spinner label="Carregando notificações…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="Nenhuma notificação por aqui" description="Quando alguém curtir, comentar ou seguir você, vai aparecer aqui." />
      ) : (
        <NotificationList notifications={items} onRead={(id) => void markRead(id)} />
      )}
    </div>
  )
}

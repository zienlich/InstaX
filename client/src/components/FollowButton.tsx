import { useState } from 'react'
import { api } from '../lib/api'

export function FollowButton({
  username,
  initialFollowing,
  isMe,
  onChange,
}: {
  username: string
  initialFollowing?: boolean
  isMe?: boolean
  onChange?: (following: boolean) => void
}) {
  const [following, setFollowing] = useState(Boolean(initialFollowing))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (isMe) return null

  async function toggle() {
    setBusy(true)
    setError(null)
    try {
      const res = following ? await api.unfollow(username) : await api.follow(username)
      setFollowing(res.isFollowing)
      onChange?.(res.isFollowing)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível atualizar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={following}
        className={
          following
            ? 'rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
            : 'brand-gradient rounded-full px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50'
        }
      >
        {busy ? 'Aguarde…' : following ? 'Seguindo' : 'Seguir'}
      </button>
      {error && (
        <span role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </span>
      )}
    </span>
  )
}

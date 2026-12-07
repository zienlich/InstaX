import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, resolveMedia } from '../lib/api'
import type { Post, User } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { FollowButton } from '../components/FollowButton'

export default function ExplorePage() {
  const { user: me } = useAuth()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<User[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [suggested, setSuggested] = useState<User[]>([])
  const [searching, setSearching] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .explore()
      .then((res) => {
        setPosts(res.posts)
        setSuggested(res.suggestedUsers)
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Não foi possível carregar o Explorar.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setSearching(false)
      return
    }
    setSearching(true)
    const t = window.setTimeout(() => {
      api
        .searchUsers(q)
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setSearching(false))
    }, 300)
    return () => window.clearTimeout(t)
  }, [query])

  const searchingMode = query.trim().length >= 2

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Explorar</h1>

      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="explore-search" className="sr-only">
          Buscar pessoas
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" aria-hidden />
          <input
            id="explore-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar pessoas por nome ou @usuário…"
            className="w-full rounded-full border border-zinc-300 bg-white py-2.5 pl-11 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:ring-indigo-900"
          />
        </div>
      </form>

      {searchingMode && (
        <section aria-label="Resultados da busca">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Pessoas</h2>
          {searching ? (
            <Spinner label="Buscando…" />
          ) : results.length === 0 ? (
            <EmptyState title="Nenhuma pessoa encontrada" description={`Não achamos ninguém para “${query.trim()}”.`} />
          ) : (
            <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {results.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-4 py-3">
                  <Link to={`/profile/${u.username}`} aria-label={`Perfil de ${u.name}`}>
                    <Avatar name={u.name} avatarUrl={u.avatarUrl} size="md" />
                  </Link>
                  <Link to={`/profile/${u.username}`} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold hover:underline">{u.name}</span>
                    <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                      @{u.username}
                      {u.bio ? ` · ${u.bio}` : ''}
                    </span>
                  </Link>
                  <FollowButton username={u.username} initialFollowing={u.isFollowing} isMe={me?.id === u.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {!searchingMode && suggested.length > 0 && (
        <section aria-label="Pessoas para seguir">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Pessoas para seguir
          </h2>
          <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
            {suggested.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-4 py-3">
                <Link to={`/profile/${u.username}`} aria-label={`Perfil de ${u.name}`}>
                  <Avatar name={u.name} avatarUrl={u.avatarUrl} size="md" />
                </Link>
                <Link to={`/profile/${u.username}`} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold hover:underline">{u.name}</span>
                  <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                    @{u.username}
                    {u.bio ? ` · ${u.bio}` : ''}
                  </span>
                </Link>
                <FollowButton username={u.username} initialFollowing={u.isFollowing} isMe={me?.id === u.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {!searchingMode && (
        <section aria-label="Publicações em destaque">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Em destaque
          </h2>
          {loading ? (
            <Spinner label="Carregando…" />
          ) : error ? (
            <ErrorBox message={error} />
          ) : posts.length === 0 ? (
            <EmptyState title="Nada em destaque ainda" description="As publicações populares vão aparecer aqui." />
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {posts.map((p) => {
                const src = resolveMedia(p.mediaUrl)
                return (
                  <Link
                    key={p.id}
                    to={`/posts/${p.id}`}
                    className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-200 dark:bg-zinc-800"
                    aria-label={`Publicação de ${p.author.name}`}
                  >
                    {src ? (
                      p.mediaType === 'video' ? (
                        <video src={src} preload="metadata" className="h-full w-full object-cover" />
                      ) : (
                        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                      )
                    ) : (
                      <span className="flex h-full w-full items-center justify-center p-3 text-center text-sm text-zinc-600 dark:text-zinc-300">
                        {p.text}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

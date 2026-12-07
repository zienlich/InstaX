import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Camera, Grid3X3, MessageCircle, Pencil } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { api, resolveMedia } from '../lib/api'
import type { Post, User } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { FollowButton } from '../components/FollowButton'
import { formatCount } from '../lib/utils'
import { inputClass } from './AuthShared'

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>()
  const { user: me, refreshUser } = useAuth()
  const [profile, setProfile] = useState<User | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const avatarRef = useRef<HTMLInputElement>(null)

  const isMe = me?.username === username

  const load = useCallback(async () => {
    if (!username) return
    setLoading(true)
    setError(null)
    try {
      // Posts do perfil: rota própria com paginação (API.md v0.1.1).
      // Filtrar o feed não funcionava: o feed só traz posts de seguidos +
      // próprios e só na primeira página.
      const [u, userPosts] = await Promise.all([api.getUser(username), api.userPosts(username, 12, 0)])
      setProfile(u)
      setName(u.name)
      setBio(u.bio ?? '')
      setPosts(userPosts)
      setHasMore(userPosts.length === 12)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar o perfil.')
    } finally {
      setLoading(false)
    }
  }, [username])

  async function loadMore() {
    if (!username || loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const more = await api.userPosts(username, 12, posts.length)
      setPosts((p) => [...p, ...more])
      setHasMore(more.length === 12)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar mais publicações.')
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    void load()
  }, [load])

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      const updated = await api.updateMe({ name: name.trim(), bio: bio.trim() })
      setProfile(updated)
      setEditing(false)
      await refreshUser()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Não foi possível salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function changeAvatar(file: File | undefined) {
    if (!file) return
    setAvatarBusy(true)
    try {
      const updated = await api.uploadAvatar(file)
      setProfile(updated)
      await refreshUser()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Não foi possível atualizar a foto.')
    } finally {
      setAvatarBusy(false)
    }
  }

  if (loading) return <Spinner label="Carregando perfil…" />
  if (error) return <ErrorBox message={error} onRetry={() => void load()} />
  if (!profile) return <EmptyState title="Perfil não encontrado" description="Confira o nome de usuário e tente novamente." />

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="relative">
            <Avatar name={profile.name} avatarUrl={profile.avatarUrl} size="xl" />
            {isMe && (
              <>
                <input
                  ref={avatarRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => void changeAvatar(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => avatarRef.current?.click()}
                  disabled={avatarBusy}
                  aria-label="Trocar foto de perfil"
                  className="absolute -bottom-1 -right-1 rounded-full border-2 border-white bg-indigo-600 p-2 text-white shadow transition hover:bg-indigo-700 disabled:opacity-50 dark:border-zinc-900"
                >
                  <Camera className="h-4 w-4" aria-hidden />
                </button>
              </>
            )}
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h1 className="text-xl font-bold">{profile.name}</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">@{profile.username}</p>
            {profile.bio && <p className="mt-2 whitespace-pre-wrap text-sm">{profile.bio}</p>}

            <dl className="mt-4 flex justify-center gap-6 text-center sm:justify-start">
              <div>
                <dt className="sr-only">Publicações</dt>
                <dd className="text-sm">
                  <span className="font-bold">{formatCount(profile.postsCount)}</span>{' '}
                  <span className="text-zinc-500 dark:text-zinc-400">publicações</span>
                </dd>
              </div>
              <div>
                <dt className="sr-only">Seguidores</dt>
                <dd className="text-sm">
                  <span className="font-bold">{formatCount(profile.followersCount)}</span>{' '}
                  <span className="text-zinc-500 dark:text-zinc-400">seguidores</span>
                </dd>
              </div>
              <div>
                <dt className="sr-only">Seguindo</dt>
                <dd className="text-sm">
                  <span className="font-bold">{formatCount(profile.followingCount)}</span>{' '}
                  <span className="text-zinc-500 dark:text-zinc-400">seguindo</span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-2 sm:items-end">
            {isMe ? (
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-semibold transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <Pencil className="h-4 w-4" aria-hidden />
                Editar perfil
              </button>
            ) : (
              <>
                <FollowButton
                  username={profile.username}
                  initialFollowing={profile.isFollowing}
                  onChange={(following) =>
                    setProfile((p) => (p ? { ...p, isFollowing: following, followersCount: p.followersCount + (following ? 1 : -1) } : p))
                  }
                />
                <Link
                  to="/messages"
                  state={{ startWith: profile.username }}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-semibold transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />
                  Mensagem
                </Link>
              </>
            )}
          </div>
        </div>

        {isMe && editing && (
          <form onSubmit={saveProfile} className="mt-5 space-y-3 border-t border-zinc-100 pt-5 dark:border-zinc-800">
            <div>
              <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium">
                Nome
              </label>
              <input id="profile-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
            </div>
            <div>
              <label htmlFor="profile-bio" className="mb-1.5 block text-sm font-medium">
                Bio
              </label>
              <textarea id="profile-bio" className={inputClass} value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={200} placeholder="Conte um pouco sobre você…" />
            </div>
            {saveError && (
              <p role="alert" className="text-sm text-red-600">
                {saveError}
              </p>
            )}
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="brand-gradient rounded-full px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
                {saving ? 'Salvando…' : 'Salvar'}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-zinc-300 px-5 py-2 text-sm font-semibold transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
                Cancelar
              </button>
            </div>
          </form>
        )}
        {saveError && !editing && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {saveError}
          </p>
        )}
      </section>

      <section aria-label="Publicações do perfil">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          <Grid3X3 className="h-4 w-4" aria-hidden />
          Publicações
        </h2>
        {posts.length === 0 ? (
          <EmptyState title="Nenhuma publicação ainda" description={isMe ? 'Publique sua primeira foto ou texto no feed.' : 'Essa pessoa ainda não publicou nada.'} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {posts.map((p) => {
                const src = resolveMedia(p.mediaUrl)
                return (
                  <Link key={p.id} to={`/posts/${p.id}`} className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-200 dark:bg-zinc-800" aria-label={`Publicação de ${p.author.name}`}>
                    {src ? (
                      p.mediaType === 'video' ? (
                        <video src={src} preload="metadata" className="h-full w-full object-cover" />
                      ) : (
                        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                      )
                    ) : (
                      <span className="flex h-full w-full items-center justify-center p-3 text-center text-sm text-zinc-600 dark:text-zinc-300">{p.text}</span>
                    )}
                  </Link>
                )
              })}
            </div>
            {hasMore && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  className="rounded-full border border-zinc-300 px-5 py-2 text-sm font-semibold transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  {loadingMore ? 'Carregando…' : 'Carregar mais'}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

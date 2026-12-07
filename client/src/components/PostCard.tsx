import { useState } from 'react'
import type { FormEvent } from 'react'
import { Heart, MessageCircle, MoreHorizontal, Send, Share2, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, resolveMedia } from '../lib/api'
import type { Comment, Post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatCount, timeAgo } from '../lib/utils'
import { Avatar } from './Avatar'
import { ErrorBox } from './Feedback'

export function PostCard({
  post: initial,
  onDeleted,
}: {
  post: Post
  onDeleted?: (id: string) => void
}) {
  const { user } = useAuth()
  const [post, setPost] = useState(initial)
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState<Comment[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentBusy, setCommentBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [shared, setShared] = useState(false)

  const isMine = user?.id === post.author.id
  const mediaSrc = resolveMedia(post.mediaUrl)

  async function toggleLike() {
    const wasLiked = post.likedByMe
    setPost((p) => ({ ...p, likedByMe: !wasLiked, likesCount: p.likesCount + (wasLiked ? -1 : 1) }))
    try {
      const res = wasLiked ? await api.unlikePost(post.id) : await api.likePost(post.id)
      setPost(res)
    } catch {
      setPost((p) => ({ ...p, likedByMe: wasLiked, likesCount: p.likesCount + (wasLiked ? 1 : -1) }))
      setError('Não foi possível curtir agora. Tente novamente.')
    }
  }

  async function loadComments() {
    setCommentsLoading(true)
    setError(null)
    try {
      setComments(await api.getComments(post.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar os comentários.')
    } finally {
      setCommentsLoading(false)
    }
  }

  function toggleComments() {
    const next = !showComments
    setShowComments(next)
    if (next && comments.length === 0) void loadComments()
  }

  async function submitComment(e: FormEvent) {
    e.preventDefault()
    const content = commentText.trim()
    if (!content) return
    setCommentBusy(true)
    try {
      const created = await api.addComment(post.id, content)
      setComments((c) => [...c, created])
      setCommentText('')
      setPost((p) => ({ ...p, commentsCount: p.commentsCount + 1 }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível comentar.')
    } finally {
      setCommentBusy(false)
    }
  }

  async function share() {
    try {
      const res = await api.sharePost(post.id)
      setPost(res)
      setShared(true)
      const url = `${window.location.origin}/posts/${post.id}`
      if (navigator.share) {
        await navigator.share({ title: `Publicação de ${post.author.name} no InstaX`, url }).catch(() => undefined)
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url).catch(() => undefined)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível compartilhar.')
    }
  }

  async function remove() {
    if (!window.confirm('Excluir esta publicação?')) return
    try {
      await api.deletePost(post.id)
      onDeleted?.(post.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir.')
    }
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex items-center gap-3 px-4 py-3">
        <Link to={`/profile/${post.author.username}`} aria-label={`Perfil de ${post.author.name}`}>
          <Avatar name={post.author.name} avatarUrl={post.author.avatarUrl} size="md" />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={`/profile/${post.author.username}`} className="block truncate text-sm font-semibold hover:underline">
            {post.author.name}
          </Link>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            @{post.author.username} · {timeAgo(post.createdAt)}
          </p>
        </div>
        {isMine && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Opções da publicação"
              aria-expanded={menuOpen}
              className="rounded-full p-2 text-zinc-500 transition hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden />
            </button>
            {menuOpen && (
              <div className="absolute right-0 z-10 mt-1 w-44 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => void remove()}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Excluir publicação
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {post.text && <p className="whitespace-pre-wrap px-4 pb-3 text-[15px] leading-relaxed">{post.text}</p>}

      {mediaSrc &&
        (post.mediaType === 'video' ? (
          <video src={mediaSrc} controls playsInline preload="metadata" className="max-h-[32rem] w-full bg-black object-contain" />
        ) : (
          <img src={mediaSrc} alt={`Mídia da publicação de ${post.author.name}`} className="max-h-[32rem] w-full object-cover" loading="lazy" />
        ))}

      <div className="flex items-center gap-1 px-2 py-2">
        <button
          type="button"
          onClick={() => void toggleLike()}
          aria-pressed={post.likedByMe}
          aria-label={post.likedByMe ? 'Descurtir' : 'Curtir'}
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <Heart
            className={`h-6 w-6 ${post.likedByMe ? 'fill-red-500 text-red-500' : 'text-zinc-700 dark:text-zinc-200'}`}
            aria-hidden
          />
          <span>{formatCount(post.likesCount)}</span>
        </button>
        <button
          type="button"
          onClick={toggleComments}
          aria-expanded={showComments}
          aria-label="Ver comentários"
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <MessageCircle className="h-6 w-6 text-zinc-700 dark:text-zinc-200" aria-hidden />
          <span>{formatCount(post.commentsCount)}</span>
        </button>
        <button
          type="button"
          onClick={() => void share()}
          aria-label="Compartilhar"
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <Share2 className="h-6 w-6 text-zinc-700 dark:text-zinc-200" aria-hidden />
          <span>{formatCount(post.sharesCount)}</span>
        </button>
        {shared && <span className="ml-1 text-xs text-emerald-600">Link copiado!</span>}
      </div>

      {error && (
        <div className="px-4 pb-2">
          <ErrorBox message={error} />
        </div>
      )}

      {showComments && (
        <section aria-label="Comentários" className="border-t border-zinc-100 px-4 py-3 dark:border-zinc-800">
          {commentsLoading ? (
            <p className="py-2 text-sm text-zinc-500">Carregando comentários…</p>
          ) : comments.length === 0 ? (
            <p className="py-2 text-sm text-zinc-500 dark:text-zinc-400">Ainda não há comentários. Seja a primeira pessoa a comentar!</p>
          ) : (
            <ul className="space-y-3 py-1">
              {comments.map((c) => (
                <li key={c.id} className="flex gap-2.5">
                  <Link to={`/profile/${c.author.username}`} aria-label={`Perfil de ${c.author.name}`}>
                    <Avatar name={c.author.name} avatarUrl={c.author.avatarUrl} size="sm" />
                  </Link>
                  <div className="min-w-0">
                    <p className="text-sm">
                      <Link to={`/profile/${c.author.username}`} className="font-semibold hover:underline">
                        {c.author.name}
                      </Link>{' '}
                      <span className="text-zinc-500 dark:text-zinc-400">· {timeAgo(c.createdAt)}</span>
                    </p>
                    <p className="whitespace-pre-wrap text-sm">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submitComment} className="mt-3 flex items-center gap-2">
            <label htmlFor={`comment-${post.id}`} className="sr-only">
              Escrever um comentário
            </label>
            <input
              id={`comment-${post.id}`}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Escreva um comentário…"
              maxLength={500}
              className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-zinc-50 px-4 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:focus:ring-indigo-900"
            />
            <button
              type="submit"
              disabled={commentBusy || !commentText.trim()}
              aria-label="Enviar comentário"
              className="brand-gradient rounded-full p-2.5 text-white transition hover:opacity-90 disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden />
            </button>
          </form>
        </section>
      )}
    </article>
  )
}

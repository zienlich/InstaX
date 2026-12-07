import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, resolveMedia } from '../lib/api'
import type { Story, StoryGroup } from '../lib/api'
import { Avatar } from './Avatar'
import { expiresIn } from '../lib/utils'

/** Anel de story (gradiente da marca) com avatar e nome. */
export function StoryRing({
  group,
  onOpen,
}: {
  group: StoryGroup
  onOpen: (group: StoryGroup) => void
}) {
  return (
    <button type="button" onClick={() => onOpen(group)} className="flex w-20 shrink-0 flex-col items-center gap-1.5" aria-label={`Ver stories de ${group.author.name}`}>
      <span className="rounded-full p-[3px] story-ring">
        <span className="block rounded-full border-[3px] border-white bg-white dark:border-zinc-900 dark:bg-zinc-900">
          <Avatar name={group.author.name} avatarUrl={group.author.avatarUrl} size="lg" />
        </span>
      </span>
      <span className="w-full truncate text-center text-xs text-zinc-700 dark:text-zinc-300">
        {group.author.name.split(' ')[0]}
      </span>
    </button>
  )
}

/** Botão "seu story" para criar um novo story. */
export function MyStoryButton({ onCreated }: { onCreated?: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function pick(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('media', file)
      await api.createStory(form)
      onCreated?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível publicar o story.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex w-20 shrink-0 flex-col items-center gap-1.5">
      <label
        htmlFor="my-story"
        className="relative cursor-pointer rounded-full border-2 border-dashed border-zinc-300 p-[3px] transition hover:border-indigo-400 dark:border-zinc-700"
        aria-label="Criar um story"
      >
        <span className="brand-gradient flex h-16 w-16 items-center justify-center rounded-full text-white">
          {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden /> : <Plus className="h-7 w-7" aria-hidden />}
        </span>
      </label>
      <input id="my-story" type="file" accept="image/*,video/*" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
      <span className="w-full truncate text-center text-xs text-zinc-700 dark:text-zinc-300">Seu story</span>
      {error && (
        <span role="alert" className="text-center text-[11px] text-red-600">
          {error}
        </span>
      )}
    </div>
  )
}

/** Visualizador de stories em tela cheia, com avanço automático e expiração. */
export function StoryViewer({
  group,
  onClose,
  onNextGroup,
  onPrevGroup,
}: {
  group: StoryGroup
  onClose: () => void
  onNextGroup: () => void
  onPrevGroup: () => void
}) {
  const [index, setIndex] = useState(0)
  const [stories, setStories] = useState<Story[]>(group.stories)
  const story = stories[index]

  useEffect(() => {
    setStories(group.stories)
    setIndex(0)
  }, [group])

  // Avanço automático de 8 s por story de foto.
  useEffect(() => {
    if (!story || story.mediaType === 'video') return
    const t = window.setTimeout(() => {
      if (index < stories.length - 1) setIndex(index + 1)
      else onNextGroup()
    }, 8000)
    return () => window.clearTimeout(t)
  }, [story, index, stories.length, onNextGroup])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, stories.length])

  function next() {
    if (index < stories.length - 1) setIndex(index + 1)
    else onNextGroup()
  }
  function prev() {
    if (index > 0) setIndex(index - 1)
    else onPrevGroup()
  }

  if (!story) return null
  const src = resolveMedia(story.mediaUrl)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95" role="dialog" aria-modal="true" aria-label={`Stories de ${group.author.name}`}>
      <div className="relative flex h-full w-full max-w-md flex-col">
        <div className="flex gap-1 px-3 pt-4" aria-hidden>
          {stories.map((s, i) => (
            <span key={s.id} className={`h-1 flex-1 rounded-full ${i <= index ? 'bg-white' : 'bg-white/30'}`} />
          ))}
        </div>
        <div className="flex items-center gap-3 px-3 py-3">
          <Avatar name={group.author.name} avatarUrl={group.author.avatarUrl} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{group.author.name}</p>
            <p className="text-xs text-zinc-400">{expiresIn(story.expiresAt)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar stories" className="rounded-full p-2 text-white transition hover:bg-white/10">
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>

        <div className="relative flex flex-1 items-center justify-center overflow-hidden">
          {src &&
            (story.mediaType === 'video' ? (
              <video key={story.id} src={src} autoPlay controls playsInline className="max-h-full w-full object-contain" onEnded={next} />
            ) : (
              <img key={story.id} src={src} alt={`Story de ${group.author.name}`} className="max-h-full w-full object-contain" />
            ))}
          <button type="button" onClick={prev} aria-label="Story anterior" className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white">
            <ChevronLeft className="h-6 w-6" aria-hidden />
          </button>
          <button type="button" onClick={next} aria-label="Próximo story" className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white">
            <ChevronRight className="h-6 w-6" aria-hidden />
          </button>
        </div>

        <div className="px-4 pb-6 pt-2 text-center">
          <Link to={`/profile/${group.author.username}`} onClick={onClose} className="text-sm font-medium text-white underline underline-offset-4">
            Ver perfil de @{group.author.username}
          </Link>
        </div>
      </div>
    </div>
  )
}

import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { api } from '../lib/api'
import type { Post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Avatar } from './Avatar'
import { ErrorBox } from './Feedback'

export function Composer({ onCreated }: { onCreated?: (post: Post) => void }) {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  function pickFile(f: File | undefined) {
    if (!f) return
    if (!f.type.startsWith('image/') && !f.type.startsWith('video/')) {
      setError('Escolha uma foto ou um vídeo.')
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setError(null)
  }

  function clearFile() {
    if (preview) URL.revokeObjectURL(preview)
    setFile(null)
    setPreview(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim() && !file) return
    setBusy(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('text', text.trim())
      if (file) form.append('media', file)
      const created = await api.createPost(form)
      setText('')
      clearFile()
      onCreated?.(created)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível publicar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
      aria-label="Criar publicação"
    >
      <div className="flex gap-3">
        {user && <Avatar name={user.name} avatarUrl={user.avatarUrl} size="md" />}
        <label htmlFor="composer-text" className="sr-only">
          O que você está pensando?
        </label>
        <textarea
          id="composer-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="O que você está pensando?"
          rows={2}
          maxLength={1000}
          className="min-w-0 flex-1 resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-[15px] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:focus:ring-indigo-900"
        />
      </div>

      {preview && file && (
        <div className="relative mt-3">
          {file.type.startsWith('video/') ? (
            <video src={preview} controls className="max-h-80 w-full rounded-xl bg-black object-contain" />
          ) : (
            <img src={preview} alt="Pré-visualização da mídia" className="max-h-80 w-full rounded-xl object-cover" />
          )}
          <button
            type="button"
            onClick={clearFile}
            aria-label="Remover mídia"
            className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white transition hover:bg-black/80"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      {error && (
        <div className="mt-3">
          <ErrorBox message={error} />
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <div>
          <input
            ref={inputRef}
            id="composer-media"
            type="file"
            accept="image/*,video/*"
            className="sr-only"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          <label
            htmlFor="composer-media"
            className="inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950"
          >
            <ImagePlus className="h-5 w-5" aria-hidden />
            Foto ou vídeo
          </label>
        </div>
        <button
          type="submit"
          disabled={busy || (!text.trim() && !file)}
          className="brand-gradient inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-40"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Publicar
        </button>
      </div>
    </form>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { StoryGroup } from '../lib/api'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { MyStoryButton, StoryRing, StoryViewer } from '../components/Stories'

export default function StoriesPage() {
  const [groups, setGroups] = useState<StoryGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewer, setViewer] = useState<StoryGroup | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setGroups(await api.stories())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar os stories.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  function moveViewer(direction: 1 | -1) {
    if (!viewer) return
    const idx = groups.findIndex((g) => g.author.username === viewer.author.username)
    const next = groups[idx + direction]
    if (next) setViewer(next)
    else setViewer(null)
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Stories</h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Stories duram 24 horas e depois somem. Toque em um círculo para assistir.
      </p>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap gap-3">
          <MyStoryButton onCreated={() => void load()} />
          {groups.map((g) => (
            <StoryRing key={g.author.id} group={g} onOpen={setViewer} />
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner label="Carregando stories…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => void load()} />
      ) : groups.length === 0 ? (
        <EmptyState title="Nenhum story por aqui" description="Quando alguém que você segue publicar um story, ele aparece aqui." />
      ) : null}

      {viewer && (
        <StoryViewer
          group={viewer}
          onClose={() => setViewer(null)}
          onNextGroup={() => moveViewer(1)}
          onPrevGroup={() => moveViewer(-1)}
        />
      )}
    </div>
  )
}

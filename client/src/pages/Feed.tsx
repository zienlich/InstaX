import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Post, StoryGroup } from '../lib/api'
import { Composer } from '../components/Composer'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { PostCard } from '../components/PostCard'
import { MyStoryButton, StoryRing, StoryViewer } from '../components/Stories'

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [groups, setGroups] = useState<StoryGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewer, setViewer] = useState<StoryGroup | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [feed, stories] = await Promise.all([api.feed(), api.stories()])
      setPosts(feed)
      setGroups(stories)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar o feed.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  function openViewer(group: StoryGroup) {
    setViewer(group)
  }

  function moveViewer(direction: 1 | -1) {
    if (!viewer) return
    const idx = groups.findIndex((g) => g.author.username === viewer.author.username)
    const next = groups[idx + direction]
    if (next) setViewer(next)
    else setViewer(null)
  }

  return (
    <div className="space-y-5">
      <section aria-label="Stories" className="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <MyStoryButton onCreated={() => void load()} />
          {groups.map((g) => (
            <StoryRing key={g.author.id} group={g} onOpen={openViewer} />
          ))}
        </div>
        {groups.length === 0 && (
          <p className="px-1 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Nenhum story no momento — crie o primeiro!
          </p>
        )}
      </section>

      <Composer onCreated={(post) => setPosts((p) => [post, ...p])} />

      {loading ? (
        <Spinner label="Carregando feed…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => void load()} />
      ) : posts.length === 0 ? (
        <EmptyState
          title="Seu feed está vazio"
          description="Siga pessoas ou publique algo para ver conteúdo por aqui."
        />
      ) : (
        <div className="space-y-5">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onDeleted={(id) => setPosts((p) => p.filter((x) => x.id !== id))} />
          ))}
        </div>
      )}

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

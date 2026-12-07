import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Post } from '../lib/api'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { PostCard } from '../components/PostCard'

export default function PostDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    api
      .getPost(id)
      .then(setPost)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Não foi possível carregar a publicação.'))
      .finally(() => setLoading(false))
  }, [id])

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Publicação</h1>
      {loading ? (
        <Spinner label="Carregando publicação…" />
      ) : error ? (
        <ErrorBox message={error} />
      ) : post ? (
        <PostCard post={post} onDeleted={() => navigate('/')} />
      ) : (
        <EmptyState title="Publicação não encontrada" description="Ela pode ter sido excluída." />
      )}
    </div>
  )
}

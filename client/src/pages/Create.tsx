import { useNavigate } from 'react-router-dom'
import { Composer } from '../components/Composer'

export default function CreatePage() {
  const navigate = useNavigate()
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Criar publicação</h1>
      <Composer onCreated={() => navigate('/')} />
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Sua publicação aparece no seu perfil e no feed de quem segue você.
      </p>
    </div>
  )
}

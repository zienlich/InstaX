import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { BottomNav, Sidebar, TopBar } from './components/Navigation'
import { Spinner } from './components/Feedback'
import { useAuth } from './lib/auth'
import ConversationPage from './pages/Conversation'
import CreatePage from './pages/Create'
import ExplorePage from './pages/Explore'
import FeedPage from './pages/Feed'
import LoginPage from './pages/Login'
import MessagesPage from './pages/Messages'
import NotificationsPage from './pages/Notifications'
import PostDetailPage from './pages/PostDetail'
import ProfilePage from './pages/Profile'
import RegisterPage from './pages/Register'
import SettingsPage from './pages/Settings'
import StoriesPage from './pages/StoriesPage'

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Carregando…" />
      </div>
    )
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return <>{children}</>
}

/** Layout das rotas privadas: TopBar + sidebar (desktop) + BottomNav (mobile). */
function AppLayout() {
  return (
    <div className="min-h-screen">
      <TopBar />
      <div className="mx-auto flex max-w-5xl gap-6 px-4 pb-24 pt-4 md:pb-8">
        <Sidebar />
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

/** Layout das rotas públicas (login/registro): só TopBar, sem navegação. */
function AuthLayoutRoute() {
  return (
    <div className="min-h-screen">
      <TopBar />
      <main>
        <Outlet />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayoutRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="/" element={<FeedPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/stories" element={<StoriesPage />} />
          <Route path="/create" element={<CreatePage />} />
          <Route path="/posts/:id" element={<PostDetailPage />} />
          <Route path="/profile/:username" element={<ProfilePage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:id" element={<ConversationPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

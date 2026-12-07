/**
 * Cliente HTTP do InstaX.
 * Em desenvolvimento as chamadas usam o proxy do Vite ("/api" e "/uploads"
 * apontam para http://localhost:3001). Em produção, VITE_API_URL define a
 * origem da API. Nenhum dado é mockado: tudo vem da API real.
 *
 * Este arquivo segue o contrato documentado em `API.md` (v0.1.1): nomes de
 * campos (`text`, não `content`), envelopes (`{ post }`, `{ user }`, ...) e
 * formatos de lista (`{ posts: [...] }`, `{ comments: [...] }`, etc.) são
 * exatamente os que o backend devolve.
 */

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export const TOKEN_KEY = 'instax_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

/** Resolve uma URL de mídia (ex.: "/uploads/abc.jpg") para URL absoluta. */
export function resolveMedia(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  if (/^https?:\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) return url
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(init.headers)
  if (!(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique sua conexão.')
  }

  const text = await res.text()
  const data: unknown = text ? safeJson(text) : null

  if (!res.ok) {
    // O backend devolve erros como { "error": "mensagem" } (ver API.md).
    const message =
      (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : null) ??
      (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
        ? data.message
        : null) ??
      `Erro ${res.status}`
    throw new ApiError(res.status, message)
  }
  return data as T
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

/* ------------------------------- Tipos ------------------------------- */
/* Espelham as seções "Formatos" de API.md. */

export interface User {
  id: string
  username: string
  name: string
  bio?: string | null
  avatarUrl?: string | null
  followersCount: number
  followingCount: number
  postsCount: number
  isFollowing?: boolean
  /** Conveniência local: o contrato não devolve `isMe`; quem usa compara ids. */
  isMe?: boolean
}

export interface Post {
  id: string
  author: User
  text: string
  mediaUrl?: string | null
  mediaType?: 'image' | 'video' | null
  likesCount: number
  commentsCount: number
  sharesCount: number
  likedByMe: boolean
  createdAt: string
}

export interface Comment {
  id: string
  postId: string
  author: User
  text: string
  createdAt: string
}

export interface Story {
  id: string
  author: User
  mediaUrl?: string | null
  mediaType?: 'image' | 'video' | null
  text: string
  expiresAt: string
  createdAt: string
}

export interface StoryGroup {
  author: User
  stories: Story[]
}

export interface NotificationItem {
  id: string
  type: 'like' | 'comment' | 'follow' | 'message'
  actor?: User | null
  postId?: string | null
  text?: string | null
  read: boolean
  createdAt: string
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  text: string
  read: boolean
  createdAt: string
}

export interface Conversation {
  id: string
  otherUser: User
  lastMessage?: { id: string; senderId: string; text: string; createdAt: string } | null
  unreadCount: number
  updatedAt: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface ExploreResponse {
  suggestedUsers: User[]
  posts: Post[]
}

export interface NotificationsResponse {
  notifications: NotificationItem[]
  unreadCount: number
}

/* ------------------------------ Endpoints ---------------------------- */

export const api = {
  health: () => request<{ status: string }>('/api/health'),

  // Auth
  register: (body: { name: string; username: string; email: string; password: string }) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { emailOrUsername: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: async () => (await request<{ user: User }>('/api/auth/me')).user,

  // Usuários
  searchUsers: async (q: string) =>
    (await request<{ users: User[] }>(`/api/users/search?q=${encodeURIComponent(q)}`)).users,
  getUser: async (username: string) =>
    (await request<{ user: User }>(`/api/users/${encodeURIComponent(username)}`)).user,
  userPosts: async (username: string, limit = 20, offset = 0) =>
    (
      await request<{ posts: Post[] }>(
        `/api/users/${encodeURIComponent(username)}/posts?limit=${limit}&offset=${offset}`,
      )
    ).posts,
  updateMe: async (body: { name?: string; bio?: string }) =>
    (await request<{ user: User }>('/api/users/me', { method: 'PUT', body: JSON.stringify(body) })).user,
  uploadAvatar: async (file: File) => {
    const form = new FormData()
    form.append('avatar', file)
    return (await request<{ user: User }>('/api/users/me/avatar', { method: 'POST', body: form })).user
  },
  follow: (username: string) =>
    request<{ user: User; isFollowing: boolean }>(`/api/users/${encodeURIComponent(username)}/follow`, {
      method: 'POST',
    }),
  unfollow: (username: string) =>
    request<{ user: User; isFollowing: boolean }>(`/api/users/${encodeURIComponent(username)}/follow`, {
      method: 'DELETE',
    }),

  // Feed e posts
  feed: async (limit = 20, offset = 0) =>
    (await request<{ posts: Post[] }>(`/api/feed?limit=${limit}&offset=${offset}`)).posts,
  createPost: async (form: FormData) =>
    (await request<{ post: Post }>('/api/posts', { method: 'POST', body: form })).post,
  getPost: async (id: string) =>
    (await request<{ post: Post }>(`/api/posts/${encodeURIComponent(id)}`)).post,
  deletePost: (id: string) =>
    request<{ ok: boolean }>(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  likePost: async (id: string) =>
    (await request<{ post: Post }>(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'POST' })).post,
  unlikePost: async (id: string) =>
    (await request<{ post: Post }>(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'DELETE' })).post,
  getComments: async (id: string, limit = 20, offset = 0) =>
    (
      await request<{ comments: Comment[] }>(
        `/api/posts/${encodeURIComponent(id)}/comments?limit=${limit}&offset=${offset}`,
      )
    ).comments,
  addComment: async (id: string, text: string) =>
    (
      await request<{ comment: Comment }>(`/api/posts/${encodeURIComponent(id)}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      })
    ).comment,
  sharePost: async (id: string) =>
    (await request<{ post: Post }>(`/api/posts/${encodeURIComponent(id)}/share`, { method: 'POST' })).post,

  // Stories
  stories: async () => (await request<{ stories: StoryGroup[] }>('/api/stories')).stories,
  createStory: async (form: FormData) =>
    (await request<{ story: Story }>('/api/stories', { method: 'POST', body: form })).story,
  userStories: async (username: string) =>
    request<{ author: User; stories: Story[] }>(`/api/stories/${encodeURIComponent(username)}`),

  // Explorar
  explore: async (limit = 20, offset = 0) =>
    request<ExploreResponse>(`/api/explore?limit=${limit}&offset=${offset}`),

  // Notificações
  notifications: async (limit = 20, offset = 0) =>
    request<NotificationsResponse>(`/api/notifications?limit=${limit}&offset=${offset}`),
  readNotification: async (id: string) =>
    (await request<{ notification: NotificationItem }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
    })).notification,

  // Conversas (DM)
  conversations: async (limit = 20, offset = 0) =>
    (
      await request<{ conversations: Conversation[] }>(
        `/api/conversations?limit=${limit}&offset=${offset}`,
      )
    ).conversations,
  createConversation: async (userId: string) =>
    (
      await request<{ conversation: Conversation }>('/api/conversations', {
        method: 'POST',
        body: JSON.stringify({ userId }),
      })
    ).conversation,
  getMessages: async (id: string, limit = 20, offset = 0) =>
    (
      await request<{ messages: Message[] }>(
        `/api/conversations/${encodeURIComponent(id)}/messages?limit=${limit}&offset=${offset}`,
      )
    ).messages,
  sendMessage: async (id: string, text: string) =>
    (
      await request<{ message: Message }>(`/api/conversations/${encodeURIComponent(id)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      })
    ).message,
}

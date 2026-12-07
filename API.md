# InstaX — API (contrato)

Base: `http://localhost:3001` — backend em `server/` (Express 4 + SQLite).
Este documento é o **contrato fixo** entre backend e frontend. Qualquer mudança
de nome de rota, campo ou formato precisa ser registrada aqui antes de ir ao ar.

## Convenções

- Todas as respostas são JSON.
- Erros: `{ "error": "mensagem" }` com o status HTTP adequado
  (400 validação, 401 sem token/inválido, 403 sem permissão, 404 não encontrado,
  409 conflito, 413 arquivo > 10MB, 429 rate-limit, 500 erro interno).
- Autenticação: header `Authorization: Bearer <token>` (JWT, 7 dias).
  Rotas marcadas com 🔒 exigem token.
- Paginação: `?limit=` (padrão 20, máx 50) e `?offset=` (padrão 0), onde aplicável.
- Uploads: `multipart/form-data`, só imagem/vídeo, máx 10 MB. Arquivos servidos
  em `/uploads/<arquivo>` (URL pública, ex.: `/uploads/1234-abcd.jpg`).
- Datas em ISO 8601 (UTC), ex.: `2026-12-07T18:00:00.000Z`.
- IDs são UUIDs (string).

## Formatos

### User

```json
{
  "id": "uuid",
  "name": "Ana Souza",
  "username": "ana",
  "email": "ana@instax.app",
  "bio": "Fotógrafa amadora 📸",
  "avatarUrl": "/uploads/abc.jpg",
  "followersCount": 12,
  "followingCount": 8,
  "postsCount": 5,
  "isFollowing": true,
  "createdAt": "2026-12-07T18:00:00.000Z"
}
```

`isFollowing` é relativo ao usuário autenticado. Em listas (ex.: autor de post),
usa-se a forma curta `{ id, name, username, avatarUrl }`.

### Post

```json
{
  "id": "uuid",
  "author": { "id": "uuid", "name": "Ana Souza", "username": "ana", "avatarUrl": null },
  "text": "Testando a câmera nova!",
  "mediaUrl": "/uploads/abc.jpg",
  "mediaType": "image",
  "likesCount": 3,
  "commentsCount": 1,
  "sharesCount": 0,
  "likedByMe": false,
  "createdAt": "2026-12-07T18:00:00.000Z"
}
```

`mediaType`: `"image"` | `"video"` | `null`. `mediaUrl`: `null` quando não há mídia.

### Comment

```json
{ "id": "uuid", "postId": "uuid", "author": { "id": "...", "name": "...", "username": "...", "avatarUrl": null }, "text": "...", "createdAt": "..." }
```

### Story

```json
{
  "id": "uuid",
  "author": { "id": "...", "name": "...", "username": "...", "avatarUrl": null },
  "mediaUrl": "/uploads/abc.jpg",
  "mediaType": "image",
  "text": "Bastidores 📸",
  "expiresAt": "2026-12-08T18:00:00.000Z",
  "createdAt": "2026-12-07T18:00:00.000Z"
}
```

Stories expiram em 24h e **nunca** aparecem depois de expirados.

### Notification

```json
{
  "id": "uuid",
  "userId": "uuid",
  "actor": { "id": "...", "name": "...", "username": "...", "avatarUrl": null },
  "type": "like",
  "postId": "uuid",
  "text": "@demo curtiu seu post.",
  "read": false,
  "createdAt": "..."
}
```

`type`: `"like"` | `"comment"` | `"follow"` | `"message"`. `postId` é `null`
para follow/message. Notificações **não** são criadas para ações do próprio usuário.

### Conversation / Message

```json
// Conversation
{
  "id": "uuid",
  "otherUser": { "id": "...", "name": "...", "username": "...", "avatarUrl": null },
  "lastMessage": { "id": "uuid", "senderId": "uuid", "text": "Oi!", "createdAt": "..." },
  "unreadCount": 2,
  "updatedAt": "..."
}
// Message
{ "id": "uuid", "conversationId": "uuid", "senderId": "uuid", "text": "Oi!", "read": false, "createdAt": "..." }
```

## Endpoints

### Health

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/api/health` | — | `{ "status": "ok" }` |

### Auth

| Método | Rota | Auth | Body | Resposta |
|---|---|---|---|---|
| POST | `/api/auth/register` | — | `{ name, username, email, password }` | `201 { token, user }` |
| POST | `/api/auth/login` | — | `{ emailOrUsername, password }` | `200 { token, user }` |
| GET | `/api/auth/me` | 🔒 | — | `200 { user }` |

- `register`: `password` ≥ 8 caracteres; `username` 3–30 caracteres
  (letras, números, `.` e `_`); username e email únicos (409 se repetidos).
  Username é normalizado para minúsculas.
- `login`: aceita email **ou** username em `emailOrUsername`.
- Rate-limit: 30 tentativas / 15 min por IP em register e login (429).

### Users

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/api/users/search?q=` | 🔒 | Busca por username ou nome. `{ users: [User] }` |
| GET | `/api/users/:username` | 🔒 | `{ user, followersCount, followingCount, postsCount, isFollowing }` |
| GET | `/api/users/:username/posts?limit=&offset=` | 🔒 | `{ posts: [Post] }` — posts do usuário, mais recentes primeiro (qualquer usuário autenticado pode ver) |
| PUT | `/api/users/me` | 🔒 | Body `{ name?, bio? }`. `{ user }` |
| POST | `/api/users/me/avatar` | 🔒 | Multipart, campo `avatar` (imagem). `{ user }` |
| POST | `/api/users/:username/follow` | 🔒 | Seguir. `{ user, isFollowing: true }` |
| DELETE | `/api/users/:username/follow` | 🔒 | Deixar de seguir. `{ user, isFollowing: false }` |

Seguir a si mesmo retorna 400. Seguir gera notificação `follow` para o alvo.

### Feed e Posts

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/api/feed?limit=&offset=` | 🔒 | Posts de quem sigo + meus, mais recentes primeiro. `{ posts: [Post] }` |
| POST | `/api/posts` | 🔒 | Criar post. Multipart (`text` + `media`) **ou** JSON `{ text }`. `201 { post }` |
| GET | `/api/posts/:id` | 🔒 | `{ post }` |
| DELETE | `/api/posts/:id` | 🔒 | Só o autor (403 caso contrário). `{ ok: true }` |
| POST | `/api/posts/:id/like` | 🔒 | Curtir (idempotente). `{ post }` |
| DELETE | `/api/posts/:id/like` | 🔒 | Descurtir. `{ post }` |
| GET | `/api/posts/:id/comments?limit=&offset=` | 🔒 | `{ comments: [Comment] }` (mais antigos primeiro) |
| POST | `/api/posts/:id/comments` | 🔒 | Body `{ text }` (1–1000 caracteres). `201 { comment }` |
| POST | `/api/posts/:id/share` | 🔒 | Incrementa `sharesCount`. `{ post }` |

O post precisa de texto ou mídia (400 se vazio). Curtir/comentar gera
notificação para o autor do post.

### Stories

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/api/stories` | 🔒 | Stories vivos de seguidos + próprios, agrupados por autor: `{ stories: [{ author, stories: [Story] }] }` |
| POST | `/api/stories` | 🔒 | Multipart (`text` + `media`) ou JSON `{ text }`. Expira em 24h. `201 { story }` |
| GET | `/api/stories/:username` | 🔒 | `{ author, stories: [Story] }` (só vivos) |

### Explore

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/api/explore?limit=&offset=` | 🔒 | `{ suggestedUsers: [User], posts: [Post] }` — sugestões (quem ainda não sigo, por nº de seguidores) e posts em destaque (mais curtidos, depois recentes) |

### Notifications

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/api/notifications?limit=&offset=` | 🔒 | `{ notifications: [Notification], unreadCount }` (mais recentes primeiro) |
| POST | `/api/notifications/:id/read` | 🔒 | Marca como lida. `{ notification }` (403 se não for sua) |

### Conversas (DMs)

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/api/conversations?limit=&offset=` | 🔒 | `{ conversations: [Conversation] }` (mais recentes primeiro) |
| POST | `/api/conversations` | 🔒 | Body `{ userId }`. Cria ou retorna a conversa existente (1 por par). `201 { conversation }` |
| GET | `/api/conversations/:id/messages?limit=&offset=` | 🔒 | `{ messages: [Message] }` (mais antigas primeiro). Ler marca as mensagens do outro como lidas. |
| POST | `/api/conversations/:id/messages` | 🔒 | Body `{ text }` (1–2000 caracteres). `201 { message }` |

Conversar consigo mesmo retorna 400. Enviar mensagem gera notificação
`message` para o outro participante. Só participantes veem a conversa (403).

## Contas demo (seed)

`npm run seed` dentro de `server/` cria (senha de todas: `demo1234`):

- `demo@instax.app` / `@demo` — Demo User
- `ana@instax.app` / `@ana` — Ana Souza
- `kaique@instax.app` / `@kaique` — Kaique Lima

## Histórico de mudanças do contrato

- **2026-12-07 — v0.1.1 (integração/QA):** adicionada `GET /api/users/:username/posts`
  (posts do usuário com paginação), para o perfil não depender de filtrar o feed
  — o feed só traz posts de seguidos + próprios e só na primeira página.
- **2026-12-07 — v0.1.0 (inicial):** contrato criado junto com o backend.
  Nenhuma mudança desde então.

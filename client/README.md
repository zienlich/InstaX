# InstaX — Frontend

Rede social InstaX (web/PWA). React 19 + Vite 7/8 + TypeScript + Tailwind CSS v4.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173 (proxy /api e /uploads -> http://localhost:3001)
npm run build      # verificação de tipos + build de produção
npm run preview    # serve o build
```

## Configuração

Copie `.env.example` para `.env` e ajuste `VITE_API_URL` para a URL da API em
produção. Em desenvolvimento, deixe sem definir (o proxy do Vite assume
`http://localhost:3001`).

## Estrutura

- `src/lib/api.ts` — cliente HTTP + tipos do contrato da API
- `src/lib/auth.tsx` — autenticação (token em localStorage)
- `src/lib/theme.tsx` — tema claro/escuro persistido em localStorage
- `src/components/` — TopBar/Sidebar/BottomNav, PostCard, Composer, Stories, FollowButton, NotificationList, ThemeToggle
- `src/pages/` — Login, Register, Feed, Explore, Stories, Profile, Messages, Conversation, Settings, Notifications, Create, PostDetail

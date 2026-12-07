# InstaX

Rede social nova, tipo Instagram, construída do zero para a equipe **Shadow Corp**.
Web responsiva mobile-first + PWA. Não usa código do Instagram nem do TheSlap.com.

O que dá para fazer: criar conta e entrar, publicar posts com texto e foto/vídeo,
curtir, comentar, compartilhar, seguir pessoas, ver stories (24h), explorar
sugestões e destaques, receber notificações e conversar por DM.

## Stack

| Parte | Tecnologia |
|---|---|
| Backend (`server/`) | Node 24 + Express 4 + SQLite nativo (`node:sqlite`), JWT (7 dias), bcryptjs, multer, zod |
| Frontend (`client/`) | React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + PWA (`vite-plugin-pwa`) |
| Banco | SQLite em arquivo (`server/data/instax.db`), ignorado pelo git |
| Testes | `node:test` no backend (10 testes, sem dependência externa) |

O contrato entre frontend e backend está em [`API.md`](API.md) — é a fonte da
verdade para rotas, campos e formatos. Qualquer mudança de contrato precisa ser
registrada lá antes de ir ao ar.

## Como rodar localmente

Pré-requisitos: Node.js 24+ e npm.

```bash
# 1. Instalar dependências (monorepo com npm workspaces)
npm install

# 2. Popular o banco com as contas demo (idempotente; pode rodar de novo)
npm run seed

# 3. Subir o backend (porta 3001) — em um terminal
npm run dev:server
# ou: npm run dev

# 4. Subir o frontend (porta 5173) — em outro terminal
npm run dev:client
```

Abra **http://localhost:5173**. O Vite faz proxy de `/api` e `/uploads` para
`http://localhost:3001`, então o frontend fala com o backend sem CORS extra.

Health check do backend: `GET http://localhost:3001/api/health` → `{"status":"ok"}`.

### Contas demo (seed) — APENAS DESENVOLVIMENTO

Senha de todas: `demo1234` (marcada como DEMO; troque em produção).

| Usuário | Email |
|---|---|
| Demo User (`@demo`) | demo@instax.app |
| Ana Souza (`@ana`) | ana@instax.app |
| Kaique Lima (`@kaique`) | kaique@instax.app |

O seed também cria posts e stories de exemplo, alguns follows e uma curtida
entre os demos. O login aceita email **ou** username.

## Como testar

```bash
npm test            # backend: 10 testes node:test (banco em memória)
npm run build       # frontend: tsc + vite build (gera client/dist/)
npm run lint        # oxlint no frontend
```

Smoke test manual (com os servidores no ar): entrar com `demo@instax.app`,
publicar um post, curtir/comentar um post da Ana, seguir alguém, criar um
story, abrir Explorar e Mensagens e enviar uma DM. Todos esses fluxos foram
validados ponta a ponta na integração de 2026-12-07 (28/28 checagens na API).

## Estrutura de pastas

```
instax/
├── API.md            # contrato da API (rotas, formatos, erros, paginação)
├── README.md         # este arquivo
├── package.json      # monorepo (workspaces: client + server)
├── client/           # frontend React + Vite + TS + Tailwind + PWA
│   ├── src/
│   │   ├── lib/      # api.ts (cliente HTTP do contrato), auth.tsx, theme.tsx
│   │   ├── pages/    # Feed, Perfil, Explorar, Mensagens, Notificações, ...
│   │   └── components/ # PostCard, Composer, Stories, FollowButton, ...
│   ├── public/       # manifest.webmanifest, ícones PWA, favicon
│   └── dist/         # build de produção (gerado)
└── server/           # backend Express + SQLite
    ├── src/
    │   ├── app.js        # monta o app (exportado p/ os testes)
    │   ├── server.js     # sobe a porta
    │   ├── auth.js       # JWT + bcrypt + rate-limit
    │   ├── db.js         # SQLite (node:sqlite)
    │   ├── upload.js     # multer (imagem/vídeo, máx 10 MB)
    │   ├── utils.js      # formatação pública das entidades
    │   └── routes/       # auth, users, posts (+feed), stories,
    │                     # explore, notifications, conversations
    ├── seed.js       # contas demo + conteúdo de exemplo
    ├── test/         # testes node:test
    └── data/         # instax.db (ignorado pelo git)
```

## Variáveis de ambiente

Copie os `.env.example` para `.env` quando precisar mudar os padrões.

| Variável | Onde | Padrão | Descrição |
|---|---|---|---|
| `PORT` | server | `3001` | Porta da API |
| `JWT_SECRET` | server | segredo DEV (só p/ desenvolvimento) | Segredo do JWT — **defina um valor forte em produção** |
| `DATABASE_URL` | server | `sqlite:server/data/instax.db` | Caminho do banco SQLite (`:memory:` nos testes) |
| `VITE_API_URL` | client | (vazio → usa o proxy do Vite) | Origem da API em produção |

## O que ficou para a próxima etapa

- **App nativo via wrapper** (Capacitor/Tauri): empacotar o PWA atual; a API já
  está pronta para ser consumida pelo app.
- **Deploy**: backend + frontend ainda não publicados; definir hospedagem,
  `JWT_SECRET` forte, `VITE_API_URL` de produção e backup do SQLite.
- **Tempo real**: hoje as DMs e notificações usam polling/refresh manual
  (o contrato não prevê websocket); avaliar WebSocket/SSE para mensagens e
  notificações ao vivo.
- **Moderação**: denúncia de posts/usuários, bloqueio e remoção por
  administrador — ainda não existe.
- **Uploads em produção**: hoje os arquivos ficam em disco local
  (`server/uploads/`); avaliar armazenamento externo (S3 ou similar).
- **Testes de frontend**: hoje só há testes no backend; falta cobertura de
  componentes/fluxos (ex.: login, criar post) no client.
- **Validação visual**: fluxos validados via API + build; a conferência visual
  das telas no navegador ainda não foi feita nesta VM.

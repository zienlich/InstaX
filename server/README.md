# InstaX — Backend (server)

API REST da rede social InstaX, construída do zero para a equipe Shadow Corp.
Não usa código do Instagram nem do TheSlap.com.

## Decisões técnicas

- **JavaScript puro (CommonJS), sem TypeScript.** O server é uma API CRUD com
  validações simples; JS puro elimina o passo de build/transpilação e mantém o
  `npm run dev` instantâneo (`node --watch`). Se o projeto crescer (tipos
  compartilhados com o client, por exemplo), vale reavaliar TS.
- **Node 24 + Express 4.**
- **Banco SQLite via `node:sqlite` (`DatabaseSync`)** — módulo nativo do Node 24,
  sem dependência nativa para compilar (nada de `better-sqlite3`). O arquivo fica
  em `server/data/instax.db` (ignorado pelo git). Para testes, use
  `DATABASE_URL=":memory:"`.
- **Auth JWT (Bearer, 7 dias)** + **bcryptjs** para senhas.
- **Uploads com multer**, só imagem/vídeo, máx 10 MB, servidos em `/uploads/<arquivo>`.
- **Validação com zod** em todos os inputs; erros sempre como `{ "error": "..." }`.
- **Rate-limit simples em memória** (30 tentativas / 15 min por IP) em
  login e registro.

## Como rodar

```bash
cd server
cp .env.example .env   # opcional; sem JWT_SECRET usa o segredo DEV (não use em produção)
npm install
npm run seed           # cria 3 usuários demo (ver abaixo)
npm run dev            # modo dev com --watch, porta 3001
# ou
npm start              # produção local
npm test               # testes (node:test, banco em memória)
```

Health check: `GET http://localhost:3001/api/health` → `{ "status": "ok" }`

## Contas demo (seed)

Senha de todas: `demo1234` — **apenas desenvolvimento**.

| Usuário | Email |
|---|---|
| Demo User (`@demo`) | demo@instax.app |
| Ana Souza (`@ana`) | ana@instax.app |
| Kaique Lima (`@kaique`) | kaique@instax.app |

O seed é idempotente (não duplica) e cria posts e stories de exemplo, além de
alguns follows e uma curtida entre os demos. Rode novamente quando quiser
recriar o conteúdo de exemplo: `npm run seed`.

## Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3001` | Porta da API |
| `JWT_SECRET` | `instax-dev-secret-change-me` (fallback DEV) | Segredo do JWT — **defina um valor forte em produção** |
| `DATABASE_URL` | `sqlite:server/data/instax.db` | Caminho do SQLite (`sqlite:<caminho>`, caminho direto ou `:memory:`) |

## Estrutura

```
server/
├── src/
│   ├── server.js        # entrypoint (sobe na porta)
│   ├── app.js           # monta o Express (exportado p/ testes)
│   ├── db.js            # SQLite + schema (todas as tabelas)
│   ├── auth.js          # JWT, bcrypt, authRequired, rate-limit
│   ├── upload.js        # multer (imagem/vídeo, 10MB)
│   ├── utils.js         # formatação pública, notificações, paginação
│   └── routes/
│       ├── auth.js      # register/login/me
│       ├── users.js     # busca, perfil, editar, avatar, follow
│       ├── posts.js     # feed, posts, likes, comentários, share
│       ├── stories.js   # stories (expiram em 24h)
│       ├── explore.js   # sugestões + posts em destaque
│       ├── notifications.js
│       └── conversations.js  # DMs (1 conversa por par)
├── test/api.test.js     # 9 testes (node:test, banco em memória)
├── seed.js              # seed DEMO
├── data/                # instax.db (ignorado pelo git)
└── uploads/             # arquivos enviados (ignorados pelo git)
```

O contrato completo da API está em [`../API.md`](../API.md).

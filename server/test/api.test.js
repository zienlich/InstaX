'use strict';
/**
 * Testes básicos da API do InstaX (node:test, sem dependência externa).
 * Usa banco SQLite em memória (DATABASE_URL=":memory:") e o app Express
 * diretamente, sem subir porta de rede.
 *
 * IMPORTANTE: DATABASE_URL precisa estar definido ANTES de importar o app,
 * porque src/db.js resolve o caminho na carga do módulo.
 */
process.env.DATABASE_URL = ':memory:';
process.env.JWT_SECRET = 'instax-test-secret';

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { db } = require('../src/db');

const app = createApp();

/** Executa o app Express em memória e devolve {status, body}. */
function request(method, path, { token, body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const payload = body !== undefined ? JSON.stringify(body) : null;
      const req = require('node:http').request(
        {
          hostname: '127.0.0.1',
          port,
          path,
          method,
          headers: {
            ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...headers,
          },
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            server.close();
            let parsed = null;
            try {
              parsed = data ? JSON.parse(data) : null;
            } catch {
              parsed = data;
            }
            resolve({ status: res.statusCode, body: parsed });
          });
        }
      );
      req.on('error', (err) => {
        server.close();
        reject(err);
      });
      if (payload) req.write(payload);
      req.end();
    });
  });
}

let counter = 0;
async function registerUser(suffix) {
  counter += 1;
  const username = `user${suffix}_${counter}`;
  const res = await request('POST', '/api/auth/register', {
    body: { name: `Usuário ${counter}`, username, email: `${username}@instax.test`, password: 'senha1234' },
  });
  assert.equal(res.status, 201, `registro falhou: ${JSON.stringify(res.body)}`);
  return { ...res.body.user, token: res.body.token };
}

beforeEach(() => {
  // Limpa todas as tabelas entre testes (banco em memória compartilhado).
  for (const t of ['notifications', 'messages', 'conversations', 'stories', 'comments', 'likes', 'posts', 'follows', 'users']) {
    db.exec(`DELETE FROM ${t}`);
  }
});

test('health responde {status:"ok"}', async () => {
  const res = await request('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('registro cria usuário e login retorna token', async () => {
  const user = await registerUser('reg');
  assert.ok(user.token);
  assert.equal(user.username.startsWith('userreg_'), true);

  const login = await request('POST', '/api/auth/login', {
    body: { emailOrUsername: user.email, password: 'senha1234' },
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);

  const me = await request('GET', '/api/auth/me', { token: login.body.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.username, user.username);
});

test('registro rejeita senha curta e username duplicado', async () => {
  const short = await request('POST', '/api/auth/register', {
    body: { name: 'X', username: 'curto1', email: 'curto1@instax.test', password: '123' },
  });
  assert.equal(short.status, 400);

  const user = await registerUser('dup');
  const dup = await request('POST', '/api/auth/register', {
    body: { name: 'Outro', username: user.username, email: 'outro@instax.test', password: 'senha1234' },
  });
  assert.equal(dup.status, 409);
});

test('login com senha errada retorna 401', async () => {
  const user = await registerUser('badlogin');
  const res = await request('POST', '/api/auth/login', {
    body: { emailOrUsername: user.email, password: 'errada123' },
  });
  assert.equal(res.status, 401);
});

test('criar post aparece no feed do autor', async () => {
  const user = await registerUser('post');
  const created = await request('POST', '/api/posts', {
    token: user.token,
    body: { text: 'Meu primeiro post de teste' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.post.text, 'Meu primeiro post de teste');
  assert.equal(created.body.post.author.username, user.username);

  const feed = await request('GET', '/api/feed', { token: user.token });
  assert.equal(feed.status, 200);
  assert.equal(feed.body.posts.some((p) => p.id === created.body.post.id), true);
});

test('criar post sem texto nem mídia retorna 400', async () => {
  const user = await registerUser('emptypost');
  const res = await request('POST', '/api/posts', { token: user.token, body: { text: '' } });
  assert.equal(res.status, 400);
});

test('curtir post incrementa likesCount e marca likedByMe', async () => {
  const author = await registerUser('author');
  const liker = await registerUser('liker');
  const created = await request('POST', '/api/posts', {
    token: author.token,
    body: { text: 'Post para curtir' },
  });
  const postId = created.body.post.id;

  const liked = await request('POST', `/api/posts/${postId}/like`, { token: liker.token });
  assert.equal(liked.status, 200);
  assert.equal(liked.body.post.likesCount, 1);
  assert.equal(liked.body.post.likedByMe, true);

  // Curtir de novo não duplica.
  const likedAgain = await request('POST', `/api/posts/${postId}/like`, { token: liker.token });
  assert.equal(likedAgain.body.post.likesCount, 1);

  // Descurtir.
  const unliked = await request('DELETE', `/api/posts/${postId}/like`, { token: liker.token });
  assert.equal(unliked.body.post.likesCount, 0);
  assert.equal(unliked.body.post.likedByMe, false);
});

test('seguir atualiza contadores e isFollowing; deixar de seguir reverte', async () => {
  const alice = await registerUser('alice');
  const bob = await registerUser('bob');

  const followed = await request('POST', `/api/users/${bob.username}/follow`, { token: alice.token });
  assert.equal(followed.status, 200);
  assert.equal(followed.body.isFollowing, true);
  assert.equal(followed.body.user.followersCount, 1);

  const profile = await request('GET', `/api/users/${bob.username}`, { token: alice.token });
  assert.equal(profile.body.isFollowing, true);
  assert.equal(profile.body.followersCount, 1);

  // Notificação de follow foi criada para o bob.
  const notifs = await request('GET', '/api/notifications', { token: bob.token });
  assert.equal(notifs.body.notifications.some((n) => n.type === 'follow'), true);

  const unfollowed = await request('DELETE', `/api/users/${bob.username}/follow`, { token: alice.token });
  assert.equal(unfollowed.body.isFollowing, false);
  assert.equal(unfollowed.body.user.followersCount, 0);
});

test('posts do usuário: rota própria com paginação', async () => {
  const author = await registerUser('uposts');
  const other = await registerUser('uposts2');
  // O outro usuário NÃO segue o autor: o feed dele não teria os posts,
  // mas a rota de posts do perfil deve devolvê-los mesmo assim.
  for (const text of ['Post A', 'Post B', 'Post C']) {
    const created = await request('POST', '/api/posts', { token: author.token, body: { text } });
    assert.equal(created.status, 201);
  }
  const all = await request('GET', `/api/users/${author.username}/posts`, { token: other.token });
  assert.equal(all.status, 200);
  assert.equal(all.body.posts.length, 3);
  assert.equal(all.body.posts[0].text, 'Post C'); // mais recente primeiro

  const page = await request('GET', `/api/users/${author.username}/posts?limit=2&offset=2`, { token: other.token });
  assert.equal(page.body.posts.length, 1);
  assert.equal(page.body.posts[0].text, 'Post A');

  const missing = await request('GET', '/api/users/naoexiste/posts', { token: other.token });
  assert.equal(missing.status, 404);
});

test('rota protegida sem token retorna 401', async () => {
  const res = await request('GET', '/api/feed');
  assert.equal(res.status, 401);
});

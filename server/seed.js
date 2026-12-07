'use strict';
/**
 * Seed DEMO do InstaX — cria 3 usuários de demonstração com posts e stories.
 * Contas (senha de todas: demo1234 — APENAS PARA DESENVOLVIMENTO):
 *   demo@instax.app   / demo     (Demo User)
 *   ana@instax.app    / ana      (Ana Souza)
 *   kaique@instax.app / kaique   (Kaique Lima)
 * Idempotente: se os usuários demo já existirem, não duplica nada.
 * Uso: npm run seed  (dentro de server/) ou npm run seed (na raiz do monorepo)
 */
const { db } = require('./src/db');
const { hashPassword } = require('./src/auth');
const { nowIso, newId, notify } = require('./src/utils');

const PASSWORD = 'demo1234';

const DEMO_USERS = [
  { name: 'Demo User', username: 'demo', email: 'demo@instax.app', bio: 'Conta demo do InstaX. Bem-vindo(a)! 👋' },
  { name: 'Ana Souza', username: 'ana', email: 'ana@instax.app', bio: 'Fotógrafa amadora 📸 | São Paulo' },
  { name: 'Kaique Lima', username: 'kaique', email: 'kaique@instax.app', bio: 'Dev, café e pôr do sol ☕🌇' },
];

const DEMO_POSTS = [
  { username: 'demo', text: 'Olá, InstaX! Este é o primeiro post da rede. 🎉' },
  { username: 'ana', text: 'Testando a câmera nova hoje — o céu estava incrível!' },
  { username: 'ana', text: 'Dica do dia: a melhor luz é a das 17h. 📷' },
  { username: 'kaique', text: 'Deploy feito sem quebrar nada. Hoje é dia de comemorar. ☕' },
  { username: 'kaique', text: 'Alguém mais aí viciado em café? Perguntando por um amigo.' },
];

function ensureUser(u) {
  const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(u.username);
  if (existing) return existing;
  const row = {
    id: newId(),
    name: u.name,
    username: u.username,
    email: u.email,
    passwordHash: hashPassword(PASSWORD),
    bio: u.bio,
    avatarUrl: null,
    createdAt: nowIso(),
  };
  db.prepare(
    'INSERT INTO users (id, name, username, email, passwordHash, bio, avatarUrl, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(row.id, row.name, row.username, row.email, row.passwordHash, row.bio, row.avatarUrl, row.createdAt);
  console.log(`[seed] usuário criado: @${u.username} (${u.email})`);
  return row;
}

function main() {
  const users = DEMO_USERS.map(ensureUser);
  const byUsername = Object.fromEntries(users.map((u) => [u.username, u]));

  // Seguir: demo segue ana e kaique; ana segue kaique.
  const follow = (follower, following) => {
    const exists = db.prepare('SELECT 1 FROM follows WHERE followerId = ? AND followingId = ?').get(follower.id, following.id);
    if (!exists) db.prepare('INSERT INTO follows (followerId, followingId) VALUES (?, ?)').run(follower.id, following.id);
  };
  follow(byUsername.demo, byUsername.ana);
  follow(byUsername.demo, byUsername.kaique);
  follow(byUsername.ana, byUsername.kaique);

  // Posts de exemplo (só cria se o autor ainda não tiver posts).
  for (const p of DEMO_POSTS) {
    const author = byUsername[p.username];
    const count = db.prepare('SELECT COUNT(*) AS c FROM posts WHERE authorId = ? AND text = ?').get(author.id, p.text).c;
    if (count === 0) {
      db.prepare('INSERT INTO posts (id, authorId, text, mediaUrl, mediaType, sharesCount, createdAt) VALUES (?, ?, ?, NULL, NULL, 0, ?)')
        .run(newId(), author.id, p.text, nowIso());
    }
  }

  // Stories de exemplo (expiram em 24h).
  const storyTexts = [
    { username: 'ana', text: 'Bastidores do ensaio de hoje 📸' },
    { username: 'kaique', text: 'Café da manhã de campeão ☕' },
  ];
  for (const s of storyTexts) {
    const author = byUsername[s.username];
    const count = db.prepare('SELECT COUNT(*) AS c FROM stories WHERE authorId = ? AND text = ? AND expiresAt > ?').get(author.id, s.text, nowIso()).c;
    if (count === 0) {
      const createdAt = nowIso();
      db.prepare('INSERT INTO stories (id, authorId, mediaUrl, mediaType, text, expiresAt, createdAt) VALUES (?, ?, NULL, NULL, ?, ?, ?)')
        .run(newId(), author.id, s.text, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), createdAt);
    }
  }

  // Algumas curtidas de exemplo entre os demos.
  const demoPost = db.prepare('SELECT * FROM posts WHERE authorId = ? ORDER BY createdAt ASC LIMIT 1').get(byUsername.ana.id);
  if (demoPost) {
    const liked = db.prepare('SELECT 1 FROM likes WHERE userId = ? AND postId = ?').get(byUsername.demo.id, demoPost.id);
    if (!liked) {
      db.prepare('INSERT INTO likes (userId, postId) VALUES (?, ?)').run(byUsername.demo.id, demoPost.id);
      notify({ userId: demoPost.authorId, actorId: byUsername.demo.id, type: 'like', postId: demoPost.id, text: '@demo curtiu seu post.' });
    }
  }

  console.log('[seed] Seed DEMO concluído.');
  console.log('[seed] Login: demo@instax.app / demo1234 (também ana@ e kaique@, mesma senha)');
}

main();

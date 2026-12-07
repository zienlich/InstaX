'use strict';
/**
 * Banco SQLite do InstaX — node:sqlite (DatabaseSync), nativo do Node 24.
 * Sem dependência nativa externa: nada de better-sqlite3 para compilar.
 *
 * O caminho do banco vem de DATABASE_URL (ex.: "sqlite:server/data/instax.db"
 * ou um caminho direto) ou do padrão server/data/instax.db.
 * Em testes, passe DATABASE_URL=":memory:" para um banco efêmero.
 */
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

function resolveDbPath() {
  const raw = process.env.DATABASE_URL || '';
  let p = raw.replace(/^sqlite:/, '').trim();
  if (!p) p = path.join(__dirname, '..', 'data', 'instax.db');
  if (p !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true });
  }
  return p;
}

const db = new DatabaseSync(resolveDbPath());
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  avatarUrl TEXT,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS follows (
  followerId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followingId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE (followerId, followingId)
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  authorId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL DEFAULT '',
  mediaUrl TEXT,
  mediaType TEXT,
  sharesCount INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS likes (
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  postId TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  UNIQUE (userId, postId)
);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  postId TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  authorId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stories (
  id TEXT PRIMARY KEY,
  authorId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mediaUrl TEXT,
  mediaType TEXT,
  text TEXT NOT NULL DEFAULT '',
  expiresAt TEXT NOT NULL,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  userA TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  userB TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  updatedAt TEXT NOT NULL,
  UNIQUE (userA, userB)
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversationId TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  senderId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actorId TEXT REFERENCES users(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  postId TEXT REFERENCES posts(id) ON DELETE SET NULL,
  text TEXT NOT NULL DEFAULT '',
  read INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(authorId, createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(postId);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(postId, createdAt ASC);
CREATE INDEX IF NOT EXISTS idx_stories_author ON stories(authorId, expiresAt);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversationId, createdAt ASC);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(userId, createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(followerId);
CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(followingId);
`);

module.exports = { db };

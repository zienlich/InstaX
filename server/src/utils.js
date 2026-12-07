'use strict';
/** Utilitários compartilhados: ids, datas, formatação de entidades, notificações. */
const crypto = require('node:crypto');
const { db } = require('./db');

const nowIso = () => new Date().toISOString();
const newId = () => crypto.randomUUID();

function publicUser(row, viewerId) {
  if (!row) return null;
  const followersCount = db.prepare('SELECT COUNT(*) AS c FROM follows WHERE followingId = ?').get(row.id).c;
  const followingCount = db.prepare('SELECT COUNT(*) AS c FROM follows WHERE followerId = ?').get(row.id).c;
  const postsCount = db.prepare('SELECT COUNT(*) AS c FROM posts WHERE authorId = ?').get(row.id).c;
  const isFollowing = viewerId
    ? db.prepare('SELECT 1 FROM follows WHERE followerId = ? AND followingId = ?').get(viewerId, row.id) != null
    : false;
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    bio: row.bio || '',
    avatarUrl: row.avatarUrl || null,
    followersCount,
    followingCount,
    postsCount,
    isFollowing,
    createdAt: row.createdAt,
  };
}

function publicUserLite(row) {
  if (!row) return null;
  return { id: row.id, name: row.name, username: row.username, avatarUrl: row.avatarUrl || null };
}

function publicPost(row, viewerId) {
  const author = db.prepare('SELECT * FROM users WHERE id = ?').get(row.authorId);
  const likesCount = db.prepare('SELECT COUNT(*) AS c FROM likes WHERE postId = ?').get(row.id).c;
  const commentsCount = db.prepare('SELECT COUNT(*) AS c FROM comments WHERE postId = ?').get(row.id).c;
  const likedByMe = viewerId
    ? db.prepare('SELECT 1 FROM likes WHERE userId = ? AND postId = ?').get(viewerId, row.id) != null
    : false;
  return {
    id: row.id,
    author: publicUserLite(author),
    text: row.text || '',
    mediaUrl: row.mediaUrl || null,
    mediaType: row.mediaType || null,
    likesCount,
    commentsCount,
    sharesCount: row.sharesCount || 0,
    likedByMe,
    createdAt: row.createdAt,
  };
}

function publicComment(row) {
  const author = db.prepare('SELECT * FROM users WHERE id = ?').get(row.authorId);
  return { id: row.id, postId: row.postId, author: publicUserLite(author), text: row.text, createdAt: row.createdAt };
}

function publicNotification(row) {
  const actor = row.actorId ? db.prepare('SELECT * FROM users WHERE id = ?').get(row.actorId) : null;
  return {
    id: row.id,
    userId: row.userId,
    actor: actor ? publicUserLite(actor) : null,
    type: row.type,
    postId: row.postId || null,
    text: row.text || '',
    read: Boolean(row.read),
    createdAt: row.createdAt,
  };
}

/** Cria notificação (não notifica a si mesmo). */
function notify({ userId, actorId, type, postId = null, text = '' }) {
  if (!userId || userId === actorId) return;
  db.prepare(
    'INSERT INTO notifications (id, userId, actorId, type, postId, text, read, createdAt) VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
  ).run(newId(), userId, actorId || null, type, postId, text, nowIso());
}

function parsePagination(req, maxLimit = 50) {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), maxLimit);
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
  return { limit, offset };
}

module.exports = { nowIso, newId, publicUser, publicUserLite, publicPost, publicComment, publicNotification, notify, parsePagination };

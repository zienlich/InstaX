'use strict';
/**
 * Usuários: busca, perfil, edição, avatar, seguir/deixar de seguir, posts do usuário.
 * GET /api/users/search, GET /api/users/:username, GET /api/users/:username/posts,
 * PUT /api/users/me, POST /api/users/me/avatar, POST/DELETE /api/users/:username/follow
 */
const express = require('express');
const { z } = require('zod');
const { db } = require('../db');
const { authRequired } = require('../auth');
const { publicUser, publicPost, notify, parsePagination } = require('../utils');
const { upload, mediaTypeOf } = require('../upload');

const router = express.Router();

router.get('/search', authRequired, (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ users: [] });
  const { limit } = parsePagination(req, 30);
  const like = `%${q}%`;
  const rows = db.prepare(
    'SELECT * FROM users WHERE username LIKE ? OR name LIKE ? ORDER BY username ASC LIMIT ?'
  ).all(like, like, limit);
  res.json({ users: rows.map((r) => publicUser(r, req.user.id)) });
});

router.get('/:username', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)').get(req.params.username);
  if (!row) return res.status(404).json({ error: 'Usuário não encontrado.' });
  const user = publicUser(row, req.user.id);
  res.json({
    user,
    followersCount: user.followersCount,
    followingCount: user.followingCount,
    postsCount: user.postsCount,
    isFollowing: user.isFollowing,
  });
});

router.get('/:username/posts', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)').get(req.params.username);
  if (!row) return res.status(404).json({ error: 'Usuário não encontrado.' });
  const { limit, offset } = parsePagination(req);
  const rows = db.prepare(
    'SELECT * FROM posts WHERE authorId = ? ORDER BY createdAt DESC, id DESC LIMIT ? OFFSET ?'
  ).all(row.id, limit, offset);
  res.json({ posts: rows.map((r) => publicPost(r, req.user.id)) });
});

const updateMeSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  bio: z.string().max(500).optional(),
});

router.put('/me', authRequired, (req, res) => {
  const parsed = updateMeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { name, bio } = parsed.data;
  if (name !== undefined) {
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user.id);
  }
  if (bio !== undefined) {
    db.prepare('UPDATE users SET bio = ? WHERE id = ?').run(bio, req.user.id);
  }
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(row, req.user.id) });
});

router.post('/me/avatar', authRequired, upload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Envie um arquivo de imagem no campo "avatar".' });
  if (mediaTypeOf(req.file.mimetype) !== 'image') {
    return res.status(400).json({ error: 'O avatar precisa ser uma imagem.' });
  }
  const avatarUrl = `/uploads/${req.file.filename}`;
  db.prepare('UPDATE users SET avatarUrl = ? WHERE id = ?').run(avatarUrl, req.user.id);
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(row, req.user.id) });
});

function targetUser(req, res) {
  const row = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)').get(req.params.username);
  if (!row) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return null;
  }
  return row;
}

router.post('/:username/follow', authRequired, (req, res) => {
  const target = targetUser(req, res);
  if (!target) return;
  if (target.id === req.user.id) return res.status(400).json({ error: 'Você não pode seguir a si mesmo.' });
  const already = db.prepare('SELECT 1 FROM follows WHERE followerId = ? AND followingId = ?').get(req.user.id, target.id);
  if (!already) {
    db.prepare('INSERT INTO follows (followerId, followingId) VALUES (?, ?)').run(req.user.id, target.id);
    notify({ userId: target.id, actorId: req.user.id, type: 'follow', text: `@${req.user.username} começou a seguir você.` });
  }
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(target.id);
  res.json({ user: publicUser(row, req.user.id), isFollowing: true });
});

router.delete('/:username/follow', authRequired, (req, res) => {
  const target = targetUser(req, res);
  if (!target) return;
  db.prepare('DELETE FROM follows WHERE followerId = ? AND followingId = ?').run(req.user.id, target.id);
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(target.id);
  res.json({ user: publicUser(row, req.user.id), isFollowing: false });
});

module.exports = router;

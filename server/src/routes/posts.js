'use strict';
/**
 * Posts e feed.
 * GET /api/feed, POST /api/posts, GET /api/posts/:id, DELETE /api/posts/:id,
 * POST/DELETE /api/posts/:id/like, GET/POST /api/posts/:id/comments,
 * POST /api/posts/:id/share
 */
const express = require('express');
const { z } = require('zod');
const { db } = require('../db');
const { authRequired } = require('../auth');
const { nowIso, newId, publicPost, publicComment, notify, parsePagination } = require('../utils');
const { upload, mediaTypeOf } = require('../upload');

const router = express.Router();

/** Feed: posts de quem o usuário segue + os próprios, mais recentes primeiro. */
function feedHandler(req, res) {
  const { limit, offset } = parsePagination(req);
  const rows = db.prepare(`
    SELECT p.* FROM posts p
    WHERE p.authorId = ? OR p.authorId IN (SELECT followingId FROM follows WHERE followerId = ?)
    ORDER BY p.createdAt DESC, p.id DESC
    LIMIT ? OFFSET ?
  `).all(req.user.id, req.user.id, limit, offset);
  res.json({ posts: rows.map((r) => publicPost(r, req.user.id)) });
}

const postBodySchema = z.object({
  text: z.string().max(2000).optional().default(''),
});

function createPost(req, res) {
  const parsed = postBodySchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const text = (parsed.data.text || '').trim();
  let mediaUrl = null;
  let mediaType = null;
  if (req.file) {
    mediaUrl = `/uploads/${req.file.filename}`;
    mediaType = mediaTypeOf(req.file.mimetype);
  }
  if (!text && !mediaUrl) {
    return res.status(400).json({ error: 'O post precisa de texto ou mídia.' });
  }
  const post = {
    id: newId(),
    authorId: req.user.id,
    text,
    mediaUrl,
    mediaType,
    sharesCount: 0,
    createdAt: nowIso(),
  };
  db.prepare(
    'INSERT INTO posts (id, authorId, text, mediaUrl, mediaType, sharesCount, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(post.id, post.authorId, post.text, post.mediaUrl, post.mediaType, post.sharesCount, post.createdAt);
  res.status(201).json({ post: publicPost(post, req.user.id) });
}

router.post('/', authRequired, upload.single('media'), createPost);

router.get('/:id', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Post não encontrado.' });
  res.json({ post: publicPost(row, req.user.id) });
});

router.delete('/:id', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Post não encontrado.' });
  if (row.authorId !== req.user.id) return res.status(403).json({ error: 'Só o autor pode apagar este post.' });
  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

router.post('/:id/like', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Post não encontrado.' });
  const already = db.prepare('SELECT 1 FROM likes WHERE userId = ? AND postId = ?').get(req.user.id, row.id);
  if (!already) {
    db.prepare('INSERT INTO likes (userId, postId) VALUES (?, ?)').run(req.user.id, row.id);
    notify({ userId: row.authorId, actorId: req.user.id, type: 'like', postId: row.id, text: `@${req.user.username} curtiu seu post.` });
  }
  res.json({ post: publicPost(row, req.user.id) });
});

router.delete('/:id/like', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Post não encontrado.' });
  db.prepare('DELETE FROM likes WHERE userId = ? AND postId = ?').run(req.user.id, row.id);
  res.json({ post: publicPost(row, req.user.id) });
});

router.get('/:id/comments', authRequired, (req, res) => {
  const post = db.prepare('SELECT 1 FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post não encontrado.' });
  const { limit, offset } = parsePagination(req);
  const rows = db.prepare(
    'SELECT * FROM comments WHERE postId = ? ORDER BY createdAt ASC, id ASC LIMIT ? OFFSET ?'
  ).all(req.params.id, limit, offset);
  res.json({ comments: rows.map(publicComment) });
});

const commentSchema = z.object({
  text: z.string().trim().min(1, 'O comentário não pode estar vazio.').max(1000),
});

router.post('/:id/comments', authRequired, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post não encontrado.' });
  const parsed = commentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const comment = {
    id: newId(),
    postId: post.id,
    authorId: req.user.id,
    text: parsed.data.text,
    createdAt: nowIso(),
  };
  db.prepare('INSERT INTO comments (id, postId, authorId, text, createdAt) VALUES (?, ?, ?, ?, ?)')
    .run(comment.id, comment.postId, comment.authorId, comment.text, comment.createdAt);
  notify({ userId: post.authorId, actorId: req.user.id, type: 'comment', postId: post.id, text: `@${req.user.username} comentou: ${comment.text.slice(0, 100)}` });
  res.status(201).json({ comment: publicComment(comment) });
});

router.post('/:id/share', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Post não encontrado.' });
  db.prepare('UPDATE posts SET sharesCount = sharesCount + 1 WHERE id = ?').run(row.id);
  const updated = db.prepare('SELECT * FROM posts WHERE id = ?').get(row.id);
  res.json({ post: publicPost(updated, req.user.id) });
});

module.exports = router;
module.exports.feedHandler = feedHandler;

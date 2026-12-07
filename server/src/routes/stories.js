'use strict';
/**
 * Stories: expiram em 24h. Stories expirados nunca aparecem nas respostas.
 * GET /api/stories, POST /api/stories, GET /api/stories/:username
 */
const express = require('express');
const { z } = require('zod');
const { db } = require('../db');
const { authRequired } = require('../auth');
const { nowIso, newId, publicUserLite, parsePagination } = require('../utils');
const { upload, mediaTypeOf } = require('../upload');

const router = express.Router();

const STORY_TTL_MS = 24 * 60 * 60 * 1000;

function publicStory(row) {
  const author = db.prepare('SELECT * FROM users WHERE id = ?').get(row.authorId);
  return {
    id: row.id,
    author: publicUserLite(author),
    mediaUrl: row.mediaUrl || null,
    mediaType: row.mediaType || null,
    text: row.text || '',
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
  };
}

/** GET /api/stories — agrupa stories vivos por autor (seguidos + próprios). */
router.get('/', authRequired, (req, res) => {
  const rows = db.prepare(`
    SELECT s.* FROM stories s
    WHERE s.expiresAt > ?
      AND (s.authorId = ? OR s.authorId IN (SELECT followingId FROM follows WHERE followerId = ?))
    ORDER BY s.createdAt DESC
  `).all(nowIso(), req.user.id, req.user.id);
  const grouped = new Map();
  for (const row of rows) {
    const story = publicStory(row);
    if (!grouped.has(story.author.id)) grouped.set(story.author.id, { author: story.author, stories: [] });
    grouped.get(story.author.id).stories.push(story);
  }
  res.json({ stories: [...grouped.values()] });
});

const storyBodySchema = z.object({
  text: z.string().max(500).optional().default(''),
});

router.post('/', authRequired, upload.single('media'), (req, res) => {
  const parsed = storyBodySchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const text = (parsed.data.text || '').trim();
  let mediaUrl = null;
  let mediaType = null;
  if (req.file) {
    mediaUrl = `/uploads/${req.file.filename}`;
    mediaType = mediaTypeOf(req.file.mimetype);
  }
  if (!text && !mediaUrl) {
    return res.status(400).json({ error: 'O story precisa de texto ou mídia.' });
  }
  const createdAt = nowIso();
  const story = {
    id: newId(),
    authorId: req.user.id,
    mediaUrl,
    mediaType,
    text,
    expiresAt: new Date(Date.now() + STORY_TTL_MS).toISOString(),
    createdAt,
  };
  db.prepare(
    'INSERT INTO stories (id, authorId, mediaUrl, mediaType, text, expiresAt, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(story.id, story.authorId, story.mediaUrl, story.mediaType, story.text, story.expiresAt, story.createdAt);
  res.status(201).json({ story: publicStory(story) });
});

router.get('/:username', authRequired, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)').get(req.params.username);
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
  const rows = db.prepare(
    'SELECT * FROM stories WHERE authorId = ? AND expiresAt > ? ORDER BY createdAt DESC'
  ).all(user.id, nowIso());
  res.json({ author: publicUserLite(user), stories: rows.map(publicStory) });
});

module.exports = router;

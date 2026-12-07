'use strict';
/**
 * Conversas (DMs): 1 conversa por par de usuários (userA < userB, ordenado).
 * GET /api/conversations, POST /api/conversations {userId},
 * GET /api/conversations/:id/messages, POST /api/conversations/:id/messages {text}
 */
const express = require('express');
const { z } = require('zod');
const { db } = require('../db');
const { authRequired } = require('../auth');
const { nowIso, newId, publicUserLite, notify, parsePagination } = require('../utils');

const router = express.Router();

function orderedPair(a, b) {
  return a < b ? [a, b] : [b, a];
}

function publicConversation(row, viewerId) {
  const otherId = row.userA === viewerId ? row.userB : row.userA;
  const other = db.prepare('SELECT * FROM users WHERE id = ?').get(otherId);
  const last = db.prepare(
    'SELECT * FROM messages WHERE conversationId = ? ORDER BY createdAt DESC, id DESC LIMIT 1'
  ).get(row.id);
  const unreadCount = db.prepare(
    'SELECT COUNT(*) AS c FROM messages WHERE conversationId = ? AND senderId != ? AND read = 0'
  ).get(row.id, viewerId).c;
  return {
    id: row.id,
    otherUser: publicUserLite(other),
    lastMessage: last ? { id: last.id, senderId: last.senderId, text: last.text, createdAt: last.createdAt } : null,
    unreadCount,
    updatedAt: row.updatedAt,
  };
}

router.get('/', authRequired, (req, res) => {
  const { limit, offset } = parsePagination(req);
  const rows = db.prepare(
    'SELECT * FROM conversations WHERE userA = ? OR userB = ? ORDER BY updatedAt DESC, id DESC LIMIT ? OFFSET ?'
  ).all(req.user.id, req.user.id, limit, offset);
  res.json({ conversations: rows.map((r) => publicConversation(r, req.user.id)) });
});

const createSchema = z.object({
  userId: z.string().min(1, 'Informe o userId do outro usuário.'),
});

router.post('/', authRequired, (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const otherId = parsed.data.userId;
  if (otherId === req.user.id) return res.status(400).json({ error: 'Você não pode conversar consigo mesmo.' });
  const other = db.prepare('SELECT * FROM users WHERE id = ?').get(otherId);
  if (!other) return res.status(404).json({ error: 'Usuário não encontrado.' });

  const [userA, userB] = orderedPair(req.user.id, otherId);
  let conv = db.prepare('SELECT * FROM conversations WHERE userA = ? AND userB = ?').get(userA, userB);
  if (!conv) {
    conv = { id: newId(), userA, userB, updatedAt: nowIso() };
    db.prepare('INSERT INTO conversations (id, userA, userB, updatedAt) VALUES (?, ?, ?, ?)')
      .run(conv.id, conv.userA, conv.userB, conv.updatedAt);
  }
  res.status(201).json({ conversation: publicConversation(conv, req.user.id) });
});

function loadConversation(req, res) {
  const conv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(req.params.id);
  if (!conv) {
    res.status(404).json({ error: 'Conversa não encontrada.' });
    return null;
  }
  if (conv.userA !== req.user.id && conv.userB !== req.user.id) {
    res.status(403).json({ error: 'Você não participa desta conversa.' });
    return null;
  }
  return conv;
}

router.get('/:id/messages', authRequired, (req, res) => {
  const conv = loadConversation(req, res);
  if (!conv) return;
  const { limit, offset } = parsePagination(req);
  const rows = db.prepare(
    'SELECT * FROM messages WHERE conversationId = ? ORDER BY createdAt ASC, id ASC LIMIT ? OFFSET ?'
  ).all(conv.id, limit, offset);
  // Marca como lidas as mensagens do outro participante.
  db.prepare('UPDATE messages SET read = 1 WHERE conversationId = ? AND senderId != ?').run(conv.id, req.user.id);
  res.json({
    messages: rows.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      text: m.text,
      read: Boolean(m.read),
      createdAt: m.createdAt,
    })),
  });
});

const messageSchema = z.object({
  text: z.string().trim().min(1, 'A mensagem não pode estar vazia.').max(2000),
});

router.post('/:id/messages', authRequired, (req, res) => {
  const conv = loadConversation(req, res);
  if (!conv) return;
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const msg = {
    id: newId(),
    conversationId: conv.id,
    senderId: req.user.id,
    text: parsed.data.text,
    read: 0,
    createdAt: nowIso(),
  };
  db.prepare('INSERT INTO messages (id, conversationId, senderId, text, read, createdAt) VALUES (?, ?, ?, ?, ?, ?)')
    .run(msg.id, msg.conversationId, msg.senderId, msg.text, msg.read, msg.createdAt);
  db.prepare('UPDATE conversations SET updatedAt = ? WHERE id = ?').run(nowIso(), conv.id);
  const otherId = conv.userA === req.user.id ? conv.userB : conv.userA;
  notify({ userId: otherId, actorId: req.user.id, type: 'message', text: `@${req.user.username} te enviou uma mensagem.` });
  res.status(201).json({
    message: {
      id: msg.id,
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      text: msg.text,
      read: false,
      createdAt: msg.createdAt,
    },
  });
});

module.exports = router;

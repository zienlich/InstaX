'use strict';
/** GET /api/notifications, POST /api/notifications/:id/read */
const express = require('express');
const { db } = require('../db');
const { authRequired } = require('../auth');
const { publicNotification, parsePagination } = require('../utils');

const router = express.Router();

router.get('/', authRequired, (req, res) => {
  const { limit, offset } = parsePagination(req);
  const rows = db.prepare(
    'SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC, id DESC LIMIT ? OFFSET ?'
  ).all(req.user.id, limit, offset);
  const unreadCount = db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE userId = ? AND read = 0').get(req.user.id).c;
  res.json({ notifications: rows.map(publicNotification), unreadCount });
});

router.post('/:id/read', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Notificação não encontrada.' });
  if (row.userId !== req.user.id) return res.status(403).json({ error: 'Esta notificação não é sua.' });
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(req.params.id);
  const updated = db.prepare('SELECT * FROM notifications WHERE id = ?').get(req.params.id);
  res.json({ notification: publicNotification(updated) });
});

module.exports = router;

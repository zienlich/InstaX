'use strict';
/** GET /api/explore — usuários sugeridos + posts em destaque (mais curtidos/recentes). */
const express = require('express');
const { db } = require('../db');
const { authRequired } = require('../auth');
const { publicUser, publicPost, parsePagination } = require('../utils');

const router = express.Router();

router.get('/', authRequired, (req, res) => {
  const { limit, offset } = parsePagination(req);

  // Sugestões: usuários que o viewer ainda não segue, ordenados por seguidores.
  const suggested = db.prepare(`
    SELECT u.*, (SELECT COUNT(*) FROM follows f WHERE f.followingId = u.id) AS followers
    FROM users u
    WHERE u.id != ? AND u.id NOT IN (SELECT followingId FROM follows WHERE followerId = ?)
    ORDER BY followers DESC, u.createdAt DESC
    LIMIT 10
  `).all(req.user.id, req.user.id);

  // Posts em destaque: mais curtidos, depois mais recentes.
  const posts = db.prepare(`
    SELECT p.* FROM posts p
    ORDER BY (SELECT COUNT(*) FROM likes l WHERE l.postId = p.id) DESC, p.createdAt DESC, p.id DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);

  res.json({
    suggestedUsers: suggested.map((r) => publicUser(r, req.user.id)),
    posts: posts.map((r) => publicPost(r, req.user.id)),
  });
});

module.exports = router;

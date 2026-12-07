'use strict';
/** POST /api/auth/register, /api/auth/login, GET /api/auth/me */
const express = require('express');
const { z } = require('zod');
const { db } = require('../db');
const { hashPassword, checkPassword, signToken, authRequired, simpleRateLimit } = require('../auth');
const { nowIso, newId, publicUser } = require('../utils');

const router = express.Router();

const authLimiter = simpleRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Muitas tentativas de login/registro. Aguarde 15 minutos.',
});

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório.').max(100),
  username: z.string().trim().min(3, 'Username precisa de ao menos 3 caracteres.').max(30)
    .regex(/^[a-zA-Z0-9._]+$/, 'Username só pode conter letras, números, ponto e sublinhado.'),
  email: z.string().trim().email('Email inválido.').max(200),
  password: z.string().min(8, 'A senha precisa de ao menos 8 caracteres.').max(200),
});

const loginSchema = z.object({
  emailOrUsername: z.string().trim().min(1, 'Informe email ou username.'),
  password: z.string().min(1, 'Informe a senha.'),
});

function issueAuth(res, user) {
  return res.json({ token: signToken(user.id), user: publicUser(user) });
}

router.post('/register', authLimiter, (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { name, username, email, password } = parsed.data;
  const usernameTaken = db.prepare('SELECT 1 FROM users WHERE LOWER(username) = LOWER(?)').get(username);
  if (usernameTaken) return res.status(409).json({ error: 'Username já está em uso.' });
  const emailTaken = db.prepare('SELECT 1 FROM users WHERE LOWER(email) = LOWER(?)').get(email);
  if (emailTaken) return res.status(409).json({ error: 'Email já está em uso.' });

  const user = {
    id: newId(),
    name,
    username: username.toLowerCase(),
    email: email.toLowerCase(),
    passwordHash: hashPassword(password),
    bio: '',
    avatarUrl: null,
    createdAt: nowIso(),
  };
  db.prepare(
    'INSERT INTO users (id, name, username, email, passwordHash, bio, avatarUrl, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(user.id, user.name, user.username, user.email, user.passwordHash, user.bio, user.avatarUrl, user.createdAt);
  return res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
});

router.post('/login', authLimiter, (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { emailOrUsername, password } = parsed.data;
  const user = db.prepare(
    'SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)'
  ).get(emailOrUsername, emailOrUsername);
  if (!user || !checkPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Credenciais inválidas.' });
  }
  return issueAuth(res, user);
});

router.get('/me', authRequired, (req, res) => {
  res.json({ user: publicUser(req.user, req.user.id) });
});

module.exports = router;

'use strict';
/** Monta o app Express do InstaX. Exportado para os testes (sem subir porta). */
const express = require('express');
const cors = require('cors');
const path = require('node:path');
const { UPLOADS_DIR } = require('./upload');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const postsRoutes = require('./routes/posts');
const { authRequired } = require('./auth');
const storiesRoutes = require('./routes/stories');
const exploreRoutes = require('./routes/explore');
const notificationsRoutes = require('./routes/notifications');
const conversationsRoutes = require('./routes/conversations');

function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Uploads públicos.
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  // /api/feed é um endpoint próprio (contrato fixo); o handler vive em posts.js.
  app.get('/api/feed', authRequired, postsRoutes.feedHandler);
  app.use('/api/posts', postsRoutes);
  app.use('/api/stories', storiesRoutes);
  app.use('/api/explore', exploreRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/conversations', conversationsRoutes);

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Rota da API não encontrada.' }));

  // Erros do multer (arquivo grande / tipo inválido) e demais erros.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Arquivo maior que 10MB.' });
    }
    if (err && err.message && err.message.startsWith('Tipo de arquivo')) {
      return res.status(400).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  });

  return app;
}

module.exports = { createApp };

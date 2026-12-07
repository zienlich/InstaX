'use strict';
/** Entrypoint do servidor InstaX. */
require('./db'); // garante a criação do schema
const { createApp } = require('./app');

const PORT = parseInt(process.env.PORT, 10) || 3001;

const app = createApp();
app.listen(PORT, () => {
  console.log(`[instax] API rodando em http://localhost:${PORT}`);
  console.log(`[instax] Health: http://localhost:${PORT}/api/health`);
});

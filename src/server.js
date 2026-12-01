'use strict';

const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const routes = require('./routes');

const app = express();

app.disable('x-powered-by');
app.use(
  cors({
    origin:
      env.corsOrigin === '*'
        ? '*'
        : env.corsOrigin.split(',').map((origin) => origin.trim())
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'clinica-dental-backend',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString()
  });
});

app.use('/api/v1', routes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
    }
  });
});

app.use((error, req, res, next) => {
  const status = error.status || 500;
  const defaultCodes = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    503: 'SERVICE_UNAVAILABLE'
  };

  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({
    success: false,
    error: {
      code:
        error.code ||
        defaultCodes[status] ||
        (status === 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR'),
      message:
        status === 500 && env.nodeEnv === 'production'
          ? 'Error interno del servidor'
          : error.message,
      ...(error.details !== undefined ? { details: error.details } : {})
    }
  });
});

if (require.main === module) {
  const server = app.listen(env.port, () => {
    console.log(`Servidor DentaPlus escuchando en http://localhost:${env.port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} recibido, cerrando servidor...`);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = app;

import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import { setupWSConnection } from 'y-websocket/bin/utils';
import { healthRouter } from './routes/health.js';

export function createServer() {
  const app = express();

  // Basic CORS support for REST endpoints (health checks, info)
  app.use((_req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (_req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  app.use(express.json());
  app.use(healthRouter);

  const httpServer = http.createServer(app);

  const wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', (ws, req) => {
    const docName = req.url?.slice(1).split('?')[0] ?? 'default';
    setupWSConnection(ws, req, { docName });
  });

  return { app, httpServer, wss };
}

import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import { setupWSConnection } from 'y-websocket/bin/utils';
import { config } from './config/index.js';
import { healthRouter } from './routes/health.js';

export function createServer() {
  const app = express();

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

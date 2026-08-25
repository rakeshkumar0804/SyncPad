import { createServer } from './server.js';
import { config } from './config/index.js';

const { httpServer } = createServer();

httpServer.listen(config.port, config.host, () => {
  console.log(`🚀 SyncPad server running at http://${config.host}:${config.port}`);
  console.log(`📡 WebSocket accepting connections`);
});

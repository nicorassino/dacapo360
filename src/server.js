import http from 'http';
import { config } from './config.js';
import { createApp } from './app.js';
import { createIo } from './socket/setup.js';

const httpServer = http.createServer();
const { io } = createIo(httpServer, config.corsOrigin);
httpServer.on('request', createApp(io));

httpServer.listen(config.port, () => {
  console.log(`Live server en http://localhost:${config.port}`);
  console.log(`Socket.io listo. CORS: ${JSON.stringify(config.corsOrigin)}`);
});

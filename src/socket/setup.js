import { Server } from 'socket.io';
import { emitCount } from './compactEmit.js';

/**
 * @param {import('http').Server} httpServer
 * @param {import('cors').CorsOptions['origin']} corsOrigin
 */
export function createIo(httpServer, corsOrigin) {
  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25000,
    pingTimeout: 45000,
    maxHttpBufferSize: 1e6,
    perMessageDeflate: {
      threshold: 256,
    },
  });

  function broadcastConnectionCount() {
    emitCount(io, io.engine.clientsCount);
  }

  io.on('connection', (socket) => {
    broadcastConnectionCount();

    socket.on('disconnect', () => {
      broadcastConnectionCount();
    });
  });

  return { io, broadcastConnectionCount };
}

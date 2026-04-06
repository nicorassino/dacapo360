/**
 * Reconexión con backoff exponencial (socket.io-client) para cortes 4G.
 * delay = min(reconnectionDelay * 2^n, reconnectionDelayMax) con jitter.
 */
export const SOCKET_CLIENT_OPTIONS = {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 30000,
  randomizationFactor: 0.5,
  timeout: 25000,
  forceNew: false,
};

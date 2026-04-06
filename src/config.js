import dotenv from 'dotenv';

dotenv.config();

function parseOrigins(raw) {
  if (!raw || raw.trim() === '*') {
    return true;
  }
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  corsOrigin: parseOrigins(process.env.CORS_ORIGIN),
  broadcastApiKey: process.env.BROADCAST_API_KEY?.trim() || null,
  /** Contraseña del panel admin (header `x-admin-password` en /api/broadcast/*) */
  adminPassword: process.env.ADMIN_PASSWORD?.trim() || null,
};

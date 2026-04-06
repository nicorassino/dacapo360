import { config } from '../config.js';

/**
 * Exige `x-api-key` / Bearer (si BROADCAST_API_KEY) y/o `x-admin-password` (si ADMIN_PASSWORD).
 * Si ninguna variable está definida, el API queda abierto (solo desarrollo).
 */
export function requireBroadcastAuth(req, res, next) {
  const headerKey = req.get('x-api-key');
  const auth = req.get('authorization');
  const bearer =
    auth && auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
  const key = headerKey || bearer;
  const adminPass = req.get('x-admin-password');

  const hasKey = Boolean(config.broadcastApiKey);
  const hasAdmin = Boolean(config.adminPassword);

  if (!hasKey && !hasAdmin) {
    return next();
  }

  if (hasKey && key && key === config.broadcastApiKey) {
    return next();
  }

  if (hasAdmin && adminPass && adminPass === config.adminPassword) {
    return next();
  }

  res.status(401).json({ error: 'Unauthorized' });
}

import { Router } from 'express';
import { config } from '../config.js';

export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  if (!config.adminPassword) {
    return res.status(503).json({
      error: 'ADMIN_PASSWORD no está configurado en el servidor',
    });
  }

  const password = req.body?.password;
  if (typeof password !== 'string' || password !== config.adminPassword) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  res.json({ ok: true });
});

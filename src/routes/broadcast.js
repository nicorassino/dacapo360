import { Router } from 'express';
import { requireBroadcastAuth } from '../middleware/authBroadcast.js';
import {
  emitAlert,
  emitFlash,
  emitPreload,
  emitTheme,
  emitVibration,
} from '../socket/compactEmit.js';

/**
 * @param {import('socket.io').Server} io
 */
export function createBroadcastRouter(io) {
  const router = Router();

  router.post('/trigger-vibration', requireBroadcastAuth, (req, res) => {
    const { pattern } = req.body;
    if (!Array.isArray(pattern) || !pattern.every((n) => typeof n === 'number')) {
      return res.status(400).json({
        error: 'Body debe incluir pattern: number[] (milisegundos)',
      });
    }
    emitVibration(io, pattern);
    res.json({ ok: true });
  });

  router.post('/change-theme', requireBroadcastAuth, (req, res) => {
    const { backgroundColor, textColor, imageUrl } = req.body;
    if (typeof backgroundColor !== 'string' || typeof textColor !== 'string') {
      return res.status(400).json({
        error:
          'Body debe incluir backgroundColor y textColor (hex). imageUrl es opcional.',
      });
    }
    const payload = { backgroundColor, textColor };
    if (imageUrl != null && imageUrl !== '') {
      if (typeof imageUrl !== 'string') {
        return res.status(400).json({ error: 'imageUrl debe ser string' });
      }
      payload.imageUrl = imageUrl;
    }
    emitTheme(io, payload);
    res.json({ ok: true });
  });

  router.post('/preload-theme', requireBroadcastAuth, (req, res) => {
    const raw =
      typeof req.body?.imageUrl === 'string'
        ? req.body.imageUrl
        : typeof req.body?.i === 'string'
          ? req.body.i
          : null;
    if (raw == null || raw.trim() === '') {
      return res.status(400).json({
        error: 'imageUrl (o i) requerido para precargar',
      });
    }
    emitPreload(io, raw.trim());
    res.json({ ok: true });
  });

  router.post('/show-alert', requireBroadcastAuth, (req, res) => {
    const text =
      typeof req.body?.text === 'string'
        ? req.body.text
        : typeof req.body === 'string'
          ? req.body
          : null;
    if (text == null || text.trim() === '') {
      return res.status(400).json({ error: 'Body debe incluir text (string breve)' });
    }
    emitAlert(io, text.trim());
    res.json({ ok: true });
  });

  router.post('/sync-flash', requireBroadcastAuth, (req, res) => {
    const durationMs =
      typeof req.body?.durationMs === 'number' && req.body.durationMs > 0
        ? Math.min(req.body.durationMs, 5000)
        : undefined;
    const intense = req.body?.intense === true;
    emitFlash(io, {
      ts: Date.now(),
      durationMs,
      intense,
    });
    res.json({ ok: true });
  });

  return router;
}

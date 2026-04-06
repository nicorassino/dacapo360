/**
 * Contrato compacto (wire): minimiza bytes en 4G con ~300 clientes.
 *
 * v — vibración     { p: number[] }
 * t — tema          { b: hex fondo, f: hex texto, i?: url imagen }
 * a — alerta        { t: string }
 * f — flash sync    { ts: number, d?: ms, z?: 0|1 intenso }
 * c — conexiones    { n: number }
 * p — precarga img  { i: url } (sin cambiar UI hasta `t`)
 */

/** @param {import('socket.io').Server} io */
export function emitVibration(io, pattern) {
  io.emit('v', { p: pattern });
}

/** @param {import('socket.io').Server} io */
export function emitTheme(io, { backgroundColor: b, textColor: f, imageUrl: i }) {
  const payload = { b, f };
  if (i != null && i !== '') payload.i = i;
  io.emit('t', payload);
}

/** @param {import('socket.io').Server} io */
export function emitAlert(io, text) {
  io.emit('a', { t: text });
}

/** @param {import('socket.io').Server} io */
export function emitFlash(io, { ts, durationMs: d, intense: z }) {
  const payload = { ts };
  if (d != null) payload.d = d;
  if (z === true) payload.z = 1;
  io.emit('f', payload);
}

/** @param {import('socket.io').Server} io */
export function emitCount(io, n) {
  io.emit('c', { n });
}

/** @param {import('socket.io').Server} io */
export function emitPreload(io, imageUrl) {
  io.emit('p', { i: imageUrl });
}

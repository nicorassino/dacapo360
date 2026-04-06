import { getApiBase } from './apiBase.js';

const STORAGE_KEY = 'dacapo_admin_pw';

export function getStoredAdminPassword() {
  return sessionStorage.getItem(STORAGE_KEY) || '';
}

export function setStoredAdminPassword(password) {
  sessionStorage.setItem(STORAGE_KEY, password);
}

export function clearAdminSession() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export async function loginAdmin(password) {
  const r = await fetch(`${getApiBase()}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(data.error || 'No se pudo iniciar sesión');
  }
  setStoredAdminPassword(password);
}

function authHeaders() {
  const h = { 'Content-Type': 'application/json' };
  const pw = getStoredAdminPassword();
  if (pw) h['x-admin-password'] = pw;
  return h;
}

async function postBroadcast(path, body) {
  const r = await fetch(`${getApiBase()}/api/broadcast${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body ?? {}),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(data.error || `Error ${r.status}`);
    err.status = r.status;
    throw err;
  }
  return data;
}

export function broadcastVibrate(pattern) {
  return postBroadcast('/trigger-vibration', { pattern });
}

export function broadcastTheme(payload) {
  return postBroadcast('/change-theme', payload);
}

export function broadcastAlert(text) {
  return postBroadcast('/show-alert', { text });
}

export function broadcastSyncFlash(opts = {}) {
  return postBroadcast('/sync-flash', opts);
}

/** Precarga solo imagen (evento `p`); no cambia el tema hasta `change-theme`. */
export function broadcastPreloadImage(imageUrl) {
  return postBroadcast('/preload-theme', { imageUrl });
}

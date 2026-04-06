import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import songs from './data/songs.json';
import { getApiBase } from './lib/apiBase.js';
import { SOCKET_CLIENT_OPTIONS } from './lib/socketOptions.js';
import {
  broadcastAlert,
  broadcastPreloadImage,
  broadcastSyncFlash,
  broadcastTheme,
  broadcastVibrate,
  clearAdminSession,
  getStoredAdminPassword,
  loginAdmin,
} from './lib/adminApi.js';

const PULSE_SHORT = [72];
const PULSE_DOUBLE = [120, 45, 120, 45, 200];

export default function AdminDashboard() {
  const [hasSession, setHasSession] = useState(() => !!getStoredAdminPassword());
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [audience, setAudience] = useState(0);
  const [story, setStory] = useState('');
  const [selectedSongId, setSelectedSongId] = useState(songs[0]?.id ?? '');
  const [preloadEtaSec, setPreloadEtaSec] = useState(null);
  const preloadTimerRef = useRef(null);

  useEffect(() => {
    if (!hasSession) return undefined;

    const base = getApiBase();
    const socket = io(base, SOCKET_CLIENT_OPTIONS);

    socket.on('c', (p) => {
      const n = typeof p?.n === 'number' ? p.n : 0;
      setAudience(n);
    });

    fetch(`${base}/api/stats`)
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.activeConnections === 'number') setAudience(d.activeConnections);
      })
      .catch(() => {});

    return () => {
      socket.disconnect();
    };
  }, [hasSession]);

  useEffect(() => {
    return () => {
      if (preloadTimerRef.current) {
        clearInterval(preloadTimerRef.current);
        preloadTimerRef.current = null;
      }
    };
  }, []);

  const run = useCallback(async (key, fn) => {
    setActionError(null);
    setBusyKey(key);
    try {
      await fn();
    } catch (e) {
      const msg = e?.message || 'Error';
      setActionError(msg);
      if (e?.status === 401 || /Unauthorized/i.test(msg)) {
        clearAdminSession();
        setHasSession(false);
      }
    } finally {
      setBusyKey(null);
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError(null);
    try {
      await loginAdmin(passwordInput);
      setPasswordInput('');
      setHasSession(true);
    } catch (err) {
      setLoginError(err?.message || 'Error de acceso');
    }
  };

  const handleSongChange = (e) => {
    const id = e.target.value;
    setSelectedSongId(id);
    const song = songs.find((s) => s.id === id);
    if (!song) return;
    run('theme', () =>
      broadcastTheme({
        backgroundColor: song.backgroundColor,
        textColor: song.textColor,
        imageUrl: song.imageUrl,
      }),
    );
  };

  const sendStory = (e) => {
    e.preventDefault();
    const text = story.trim();
    if (!text) return;
    run('story', () => broadcastAlert(text)).then(() => setStory(''));
  };

  const schedulePreloadIn60s = () => {
    setActionError(null);
    if (preloadTimerRef.current) {
      clearInterval(preloadTimerRef.current);
      preloadTimerRef.current = null;
    }
    const song = songs.find((s) => s.id === selectedSongId);
    if (!song?.imageUrl) {
      setActionError('El preset no tiene imagen para precargar');
      return;
    }
    let left = 60;
    setPreloadEtaSec(left);
    preloadTimerRef.current = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (preloadTimerRef.current) {
          clearInterval(preloadTimerRef.current);
          preloadTimerRef.current = null;
        }
        setPreloadEtaSec(null);
        run('preload60', () => broadcastPreloadImage(song.imageUrl));
      } else {
        setPreloadEtaSec(left);
      }
    }, 1000);
  };

  const cancelScheduledPreload = () => {
    if (preloadTimerRef.current) {
      clearInterval(preloadTimerRef.current);
      preloadTimerRef.current = null;
    }
    setPreloadEtaSec(null);
  };

  if (!hasSession) {
    return (
      <div className="min-h-dvh bg-zinc-950 px-4 py-16 text-zinc-100 safe-pad">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="font-show text-3xl tracking-[0.2em]">BACKSTAGE</h1>
          <p className="mt-2 text-sm text-zinc-500">Panel de control — acceso restringido</p>
          <form onSubmit={handleLogin} className="mt-10 space-y-4">
            <label className="block text-xs uppercase tracking-widest text-zinc-500">
              Contraseña
              <input
                type="password"
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="mt-2 w-full border border-zinc-700 bg-zinc-900 px-3 py-2 text-base text-white outline-none focus:border-amber-600"
              />
            </label>
            {loginError && <p className="text-sm text-red-400">{loginError}</p>}
            <button
              type="submit"
              className="w-full border border-amber-700 bg-amber-950/40 py-3 font-show text-lg tracking-widest text-amber-100 hover:bg-amber-900/50"
            >
              ENTRAR
            </button>
          </form>
          <p className="mt-8 text-center text-xs text-zinc-600">
            <Link to="/" className="underline hover:text-zinc-400">
              Volver al público
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const selected = songs.find((s) => s.id === selectedSongId);

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 safe-pad">
      <div className="mx-auto max-w-lg px-4 py-8">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-6">
          <div>
            <h1 className="font-show text-3xl tracking-[0.25em] text-amber-100">BACKSTAGE</h1>
            <p className="mt-1 text-xs uppercase tracking-widest text-zinc-500">Monitor & acciones</p>
          </div>
          <div className="flex gap-3 text-sm">
            <Link
              to="/"
              className="border border-zinc-700 px-3 py-1 text-zinc-400 hover:border-zinc-500 hover:text-white"
            >
              Público
            </Link>
            <button
              type="button"
              onClick={() => {
                clearAdminSession();
                setHasSession(false);
              }}
              className="border border-zinc-700 px-3 py-1 text-zinc-400 hover:border-red-900 hover:text-red-300"
            >
              Salir
            </button>
          </div>
        </header>

        <section className="mt-8 rounded border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-xs uppercase tracking-[0.3em] text-zinc-500">Monitor de red</h2>
          <p className="mt-4 font-show text-6xl tabular-nums text-white">{audience}</p>
          <p className="mt-1 text-sm text-zinc-500">dispositivos conectados</p>
        </section>

        <section className="mt-8">
          <h2 className="text-xs uppercase tracking-[0.3em] text-zinc-500">Acción rápida</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              disabled={busyKey != null}
              onClick={() => run('v1', () => broadcastVibrate(PULSE_SHORT))}
              className="border border-zinc-600 bg-zinc-900 py-4 font-show text-lg tracking-wider hover:border-amber-700 hover:text-amber-100 disabled:opacity-50"
            >
              {busyKey === 'v1' ? '…' : 'VIBRAR'}
            </button>
            <button
              type="button"
              disabled={busyKey != null}
              onClick={() => run('v2', () => broadcastVibrate(PULSE_DOUBLE))}
              className="border border-zinc-600 bg-zinc-900 py-4 font-show text-lg tracking-wider hover:border-amber-700 hover:text-amber-100 disabled:opacity-50"
            >
              {busyKey === 'v2' ? '…' : 'VIBRAR DOBLE'}
            </button>
            <button
              type="button"
              disabled={busyKey != null}
              onClick={() =>
                run('flash', () =>
                  broadcastSyncFlash({ durationMs: 780, intense: true }),
                )
              }
              className="border border-white/30 bg-white py-4 font-show text-lg tracking-wider text-black hover:bg-zinc-200 disabled:opacity-50"
            >
              {busyKey === 'flash' ? '…' : 'FLASH TOTAL'}
            </button>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xs uppercase tracking-[0.3em] text-zinc-500">Presets (tema + tapa)</h2>
          <label className="mt-4 block text-sm text-zinc-400">
            Canción / disco
            <select
              value={selectedSongId}
              onChange={handleSongChange}
              className="mt-2 w-full border border-zinc-700 bg-zinc-900 px-3 py-3 font-sans text-white outline-none focus:border-amber-600"
            >
              {songs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {selected && (
            <p className="mt-3 text-xs text-zinc-600">
              Color {selected.backgroundColor}
              {selected.imageUrl ? ` · imagen lista al elegir` : ''}
            </p>
          )}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              disabled={busyKey != null || !selected?.imageUrl}
              onClick={() =>
                selected?.imageUrl &&
                run('preload', () => broadcastPreloadImage(selected.imageUrl))
              }
              className="border border-zinc-600 bg-zinc-900 px-4 py-2 text-sm uppercase tracking-wider text-zinc-300 hover:border-amber-800 hover:text-amber-100 disabled:opacity-50"
            >
              {busyKey === 'preload' ? '…' : 'Precargar imagen ahora'}
            </button>
            <button
              type="button"
              disabled={busyKey != null || preloadEtaSec != null || !selected?.imageUrl}
              onClick={schedulePreloadIn60s}
              className="border border-amber-900/60 bg-amber-950/30 px-4 py-2 text-sm uppercase tracking-wider text-amber-200/90 hover:bg-amber-950/50 disabled:opacity-50"
            >
              Precargar en 60s (~1 min antes)
            </button>
            {preloadEtaSec != null && (
              <button
                type="button"
                onClick={cancelScheduledPreload}
                className="border border-red-900/50 px-4 py-2 text-sm text-red-300/90 hover:bg-red-950/40"
              >
                Cancelar ({preloadEtaSec}s)
              </button>
            )}
          </div>
          {preloadEtaSec != null && (
            <p className="mt-2 text-xs text-amber-600/90">
              En {preloadEtaSec}s se envía solo precarga (evento <code className="text-amber-500">p</code>); el
              tema visible cambia cuando elijas el preset o envíes tema.
            </p>
          )}
        </section>

        <section className="mt-10">
          <h2 className="text-xs uppercase tracking-[0.3em] text-zinc-500">Storyteller</h2>
          <form onSubmit={sendStory} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Ej: Canten con nosotros"
              className="min-w-0 flex-1 border border-zinc-700 bg-zinc-900 px-3 py-2 text-white outline-none focus:border-amber-600"
            />
            <button
              type="submit"
              disabled={busyKey != null || !story.trim()}
              className="border border-amber-800 bg-amber-950/50 px-6 py-2 font-show tracking-wider text-amber-100 hover:bg-amber-900/40 disabled:opacity-50"
            >
              {busyKey === 'story' ? '…' : 'Enviar'}
            </button>
          </form>
        </section>

        {actionError && (
          <p className="mt-8 text-center text-sm text-red-400" role="alert">
            {actionError}
          </p>
        )}
      </div>
    </div>
  );
}

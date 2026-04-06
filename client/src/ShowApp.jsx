import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useWakeLock } from './hooks/useWakeLock.js';
import { isIOS } from './utils/platform.js';
import { preloadImage } from './utils/preloadImage.js';
import { getApiBase } from './lib/apiBase.js';
import { SOCKET_CLIENT_OPTIONS } from './lib/socketOptions.js';

const DEFAULT_BG = '#0a0a0a';
const DEFAULT_FG = '#f5f5f5';

function unlockWebAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();
  const buf = ctx.createBuffer(1, 1, 22050);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  try {
    src.start(0);
  } catch {
    /* noop */
  }
  ctx.resume?.().catch(() => {});
}

async function runVisualFlashPattern(pattern, flashEl) {
  if (!flashEl || !Array.isArray(pattern) || pattern.length === 0) return;
  for (let i = 0; i < pattern.length; i++) {
    const ms = pattern[i];
    if (i % 2 === 0) {
      flashEl.style.opacity = '0.92';
      await new Promise((r) => setTimeout(r, ms));
      flashEl.style.opacity = '0';
    } else {
      await new Promise((r) => setTimeout(r, ms));
    }
  }
}

async function quickFlash(flashEl, ms = 85, intense = false) {
  if (!flashEl) return;
  flashEl.style.opacity = intense ? '1' : '0.95';
  await new Promise((r) => setTimeout(r, ms));
  flashEl.style.opacity = '0';
}

export default function ShowApp() {
  const [entered, setEntered] = useState(false);
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [audience, setAudience] = useState(0);
  const [bg, setBg] = useState(DEFAULT_BG);
  const [fg, setFg] = useState(DEFAULT_FG);
  const [imageUrl, setImageUrl] = useState(null);
  const [imageReady, setImageReady] = useState(false);
  const [alertText, setAlertText] = useState(null);
  const flashRef = useRef(null);
  const socketRef = useRef(null);

  useWakeLock(entered);

  const handleVibration = useCallback((payload) => {
    const pattern = payload?.p;
    console.log('[show] v', payload);
    if (!Array.isArray(pattern) || pattern.length === 0) {
      console.warn('[show] patrón inválido');
      return;
    }

    if (typeof navigator.vibrate === 'function') {
      const ok = navigator.vibrate(pattern);
      console.log('[show] navigator.vibrate', { pattern, ok });
      if (ok === false && isIOS()) {
        runVisualFlashPattern(pattern, flashRef.current);
      }
    } else if (isIOS()) {
      console.log('[show] vibración no soportada (iOS) → flash visual');
      runVisualFlashPattern(pattern, flashRef.current);
    } else {
      console.log('[show] vibración no disponible en este dispositivo');
    }
  }, []);

  const applyTheme = useCallback((payload) => {
    const nextBg = payload?.b ?? DEFAULT_BG;
    const nextFg = payload?.f ?? DEFAULT_FG;
    const nextImg = typeof payload?.i === 'string' ? payload.i.trim() : '';

    setBg(nextBg);
    setFg(nextFg);

    if (nextImg) {
      setImageReady(false);
      preloadImage(nextImg)
        .then(() => {
          setImageUrl(nextImg);
          setImageReady(true);
        })
        .catch((e) => {
          console.warn('[show] imagen tema falló', e);
          setImageUrl(null);
          setImageReady(false);
        });
    } else {
      setImageUrl(null);
      setImageReady(false);
    }
  }, []);

  const handlePreloadOnly = useCallback((payload) => {
    const url = typeof payload?.i === 'string' ? payload.i.trim() : '';
    console.log('[show] p precarga', url);
    if (!url) return;
    preloadImage(url).catch(() => {});
  }, []);

  useEffect(() => {
    if (!entered) return undefined;

    const base = getApiBase();

    const socket = io(base, SOCKET_CLIENT_OPTIONS);

    socketRef.current = socket;

    const onConnect = () => {
      setConnected(true);
      setReconnecting(false);
      console.log('[show] socket conectado', socket.id);
    };

    const onDisconnect = (reason) => {
      setConnected(false);
      console.log('[show] socket desconectado', reason);
      if (reason === 'io server disconnect') {
        socket.connect();
      }
    };

    const onReconnectAttempt = (n) => {
      setReconnecting(true);
      console.log('[show] reintento reconexión', n);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    socket.io.on('reconnect', () => {
      setReconnecting(false);
      console.log('[show] reconectado');
    });
    socket.io.on('reconnect_failed', () => {
      console.warn('[show] reconexión: revisá red o servidor');
    });

    socket.on('c', (p) => {
      const n = typeof p?.n === 'number' ? p.n : 0;
      setAudience(n);
    });

    socket.on('v', handleVibration);

    socket.on('t', (p) => {
      console.log('[show] t tema', p);
      applyTheme(p);
    });

    socket.on('p', handlePreloadOnly);

    socket.on('a', (p) => {
      const text = typeof p?.t === 'string' ? p.t : '';
      console.log('[show] a alerta', text);
      setAlertText(text || null);
    });

    socket.on('f', (p) => {
      console.log('[show] f flash', p);
      const ms =
        typeof p?.d === 'number' && p.d > 0 ? Math.min(p.d, 5000) : 90;
      const intense = p?.z === 1;
      quickFlash(flashRef.current, ms, intense);
    });

    return () => {
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [entered, handleVibration, applyTheme, handlePreloadOnly]);

  useEffect(() => {
    if (!alertText) return undefined;
    const t = setTimeout(() => setAlertText(null), 4500);
    return () => clearTimeout(t);
  }, [alertText]);

  const onEnter = async () => {
    unlockWebAudio();
    setEntered(true);
  };

  const statusLabel = !connected
    ? reconnecting
      ? 'Reconectando…'
      : 'Sin señal…'
    : 'En vivo';

  return (
    <div
      className="relative min-h-dvh overflow-hidden safe-pad font-show"
      style={{ backgroundColor: bg, color: fg }}
    >
      <div
        ref={flashRef}
        className="pointer-events-none fixed inset-0 z-50 bg-white opacity-0 transition-none"
        aria-hidden
      />

      {imageUrl && imageReady && (
        <img
          src={imageUrl}
          alt=""
          decoding="async"
          loading="eager"
          fetchPriority="high"
          className="fixed inset-0 z-0 h-full w-full object-cover opacity-90"
        />
      )}

      <div className="relative z-10 flex min-h-dvh flex-col">
        {!entered ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
            <p className="max-w-sm text-sm font-normal tracking-wide opacity-80">
              Tocá para unirte al show, mantener la pantalla activa y habilitar vibración / audio.
            </p>
            <button
              type="button"
              onClick={onEnter}
              className="border-2 border-current px-10 py-4 text-3xl tracking-[0.2em] transition hover:opacity-90 active:scale-[0.98]"
            >
              ENTRAR AL SHOW
            </button>
          </div>
        ) : (
          <>
            <header className="flex items-center justify-between px-4 py-3 text-xs uppercase tracking-widest opacity-60">
              <span>{statusLabel}</span>
              <span>{audience} en sala</span>
            </header>

            <main className="flex flex-1 flex-col items-center justify-center px-4 pb-12 text-center">
              <h1 className="text-4xl tracking-[0.35em] sm:text-5xl">LIVE</h1>
              <p className="mt-4 max-w-xs text-sm font-normal opacity-70">
                Pantalla lista. Mirá el escenario.
              </p>
            </main>
          </>
        )}
      </div>

      {alertText && (
        <div
          className="fixed bottom-24 left-1/2 z-40 max-w-[90vw] -translate-x-1/2 border border-current px-4 py-3 text-center text-base shadow-lg"
          style={{ backgroundColor: bg, color: fg }}
          role="status"
        >
          {alertText}
        </div>
      )}
    </div>
  );
}

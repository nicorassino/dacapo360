import { useCallback, useEffect, useRef } from 'react';

/**
 * Mantiene la pantalla encendida mientras `enabled` es true.
 * Re-adquiere al volver a la pestaña (Wake Lock se libera al minimizar).
 */
export function useWakeLock(enabled) {
  const lockRef = useRef(null);

  const release = useCallback(async () => {
    try {
      await lockRef.current?.release();
    } catch {
      /* noop */
    }
    lockRef.current = null;
  }, []);

  const request = useCallback(async () => {
    if (!enabled || !('wakeLock' in navigator)) return;
    try {
      await release();
      lockRef.current = await navigator.wakeLock.request('screen');
    } catch (e) {
      console.warn('[show] Wake Lock no disponible:', e?.message ?? e);
    }
  }, [enabled, release]);

  useEffect(() => {
    if (!enabled) {
      release();
      return undefined;
    }

    request();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        request();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      release();
    };
  }, [enabled, request, release]);

  return { requestWakeLock: request };
}

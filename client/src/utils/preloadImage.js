const loaded = new Map();

/**
 * Precarga imagen (y hint link rel=preload) para reducir latencia al mostrarla.
 * @param {string} url
 * @returns {Promise<void>}
 */
export function preloadImage(url) {
  if (!url || loaded.has(url)) {
    return loaded.get(url) ?? Promise.resolve();
  }

  const inner = new Promise((resolve, reject) => {
    const key = encodeURIComponent(url);
    if (!document.querySelector(`link[data-preload-img="${key}"]`)) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = url;
      link.setAttribute('data-preload-img', key);
      document.head.appendChild(link);
    }

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        if ('decode' in img) {
          img.decode().then(resolve).catch(resolve);
        } else {
          resolve();
        }
      } catch {
        resolve();
      }
    };
    img.onerror = () => reject(new Error(`No se pudo cargar imagen: ${url}`));
    img.src = url;
  });

  const promise = inner.catch((e) => {
    loaded.delete(url);
    throw e;
  });
  loaded.set(url, promise);
  return promise;
}

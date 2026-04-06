/** URL base del API (Express). Misma lógica que el socket en desarrollo. */
export function getApiBase() {
  return (
    import.meta.env.VITE_API_URL?.replace(/\/$/, '') ||
    import.meta.env.VITE_SOCKET_URL?.replace(/\/$/, '') ||
    (import.meta.env.DEV
      ? 'http://localhost:3000'
      : `${window.location.protocol}//${window.location.host}`)
  );
}

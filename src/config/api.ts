/**
 * Resolves the backend API URL.
 * - Uses VITE_API_URL when explicitly set (e.g. /api.php in .env.production).
 * - In non-localhost browser environments, defaults to same-origin /api.php (InfinityFree).
 * - Locally on localhost/127.0.0.1, defaults to XAMPP's http://localhost/mapindo-api/api.php.
 */
export function getApiUrl(): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_API_URL;
  if (envUrl) return envUrl;

  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return '/api.php';
  }

  return 'http://localhost/mapindo-api/api.php';
}

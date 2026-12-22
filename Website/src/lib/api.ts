const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://api.aapnorajasthannews.com";

export { API_BASE_URL };
export const apiFetch = (endpoint: string, options?: RequestInit) =>
  fetch(`${API_BASE_URL}${endpoint}`, options);

type CachedEntry<T> = { expiresAt: number; value?: T; pending?: Promise<T> };
const jsonCache = new Map<string, CachedEntry<unknown>>();

// Prevents repeated components (for example the home page and breaking ticker)
// from downloading the same public API response on first paint. A short TTL
// keeps news content fresh while making route changes feel immediate.
export async function getCachedJson<T>(endpoint: string, ttlMs = 30_000): Promise<T> {
  const now = Date.now();
  const existing = jsonCache.get(endpoint) as CachedEntry<T> | undefined;
  if (existing?.value !== undefined && existing.expiresAt > now) return existing.value;
  if (existing?.pending) return existing.pending;

  const pending = fetch(`${API_BASE_URL}${endpoint}`)
    .then(async (response) => {
      if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
      const value = await response.json() as T;
      jsonCache.set(endpoint, { value, expiresAt: Date.now() + ttlMs });
      return value;
    })
    .catch((error) => {
      jsonCache.delete(endpoint);
      throw error;
    });

  jsonCache.set(endpoint, { expiresAt: now + ttlMs, pending });
  return pending;
}

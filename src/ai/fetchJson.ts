import { AI_TIMEOUT_MS, type AiError, type AiResult } from './providers';

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

/** Reads a provider's own error code, for what its status does not say. */
export type ErrorReader = (body: unknown) => AiError | null;

/** What a status says about the key, the quota or the request. */
export function statusError(status: number): AiError {
  if (status === 401 || status === 403) return 'badKey';
  if (status === 429) return 'quota';
  return 'unreadable';
}

/**
 * GET a JSON answer from a provider, within `AI_TIMEOUT_MS` in all. Never rejects, and never
 * keeps an error's text: a failed fetch could quote the headers, and so the key.
 * `src/shared/request.ts` does not fit here: it hides the status.
 */
export async function fetchJson(
  url: string,
  headers: Record<string, string>,
  fetchFn: FetchFn = fetch,
  readError?: ErrorReader,
): Promise<AiResult<unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetchFn(url, { method: 'GET', headers, signal: controller.signal });
    } catch {
      return { ok: false, error: 'offline' };
    }
    let value: unknown;
    try {
      value = await response.json();
    } catch {
      return { ok: false, error: response.ok ? 'unreadable' : statusError(response.status) };
    }
    if (response.ok) return { ok: true, value };
    return { ok: false, error: readError?.(value) ?? statusError(response.status) };
  } finally {
    clearTimeout(timer);
  }
}

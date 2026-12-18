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
export function fetchJson(
  url: string,
  headers: Record<string, string>,
  fetchFn: FetchFn = fetch,
  readError?: ErrorReader,
): Promise<AiResult<unknown>> {
  return requestJson(url, { method: 'GET', headers }, AI_TIMEOUT_MS, fetchFn, readError);
}

export type PostOptions = { fetchFn?: FetchFn; readError?: ErrorReader; signal?: AbortSignal };

/** POST a JSON body, within `timeoutMs`; given up too when `signal` aborts (the screen was left). */
export function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  timeoutMs: number,
  { fetchFn = fetch, readError, signal }: PostOptions = {},
): Promise<AiResult<unknown>> {
  const init = {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
  return requestJson(url, init, timeoutMs, fetchFn, readError, signal);
}

async function requestJson(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchFn: FetchFn,
  readError?: ErrorReader,
  signal?: AbortSignal,
): Promise<AiResult<unknown>> {
  // Already given up before it started: nothing is sent.
  if (signal?.aborted) return { ok: false, error: 'offline' };
  const controller = new AbortController();
  // Our own timer, not the person leaving the screen: the provider was too slow.
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const stop = () => controller.abort();
  signal?.addEventListener('abort', stop);
  try {
    let response: Response;
    try {
      response = await fetchFn(url, { ...init, signal: controller.signal });
    } catch {
      return { ok: false, error: timedOut ? 'tooSlow' : 'offline' };
    }
    let value: unknown;
    try {
      value = await response.json();
    } catch {
      if (timedOut) return { ok: false, error: 'tooSlow' };
      return { ok: false, error: response.ok ? 'unreadable' : statusError(response.status) };
    }
    if (response.ok) return { ok: true, value };
    return { ok: false, error: readError?.(value) ?? statusError(response.status) };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

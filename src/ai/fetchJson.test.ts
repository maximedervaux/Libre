import { type FetchFn, fetchJson, postJson } from './fetchJson';
import { AI_TIMEOUT_MS } from './providers';

// Never answers: only an abort ends it.
const hanging: FetchFn = (_url, init) =>
  new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(new Error('aborted'))));

afterEach(() => {
  jest.useRealTimers();
});

test('délai dépassé : trop long', async () => {
  jest.useFakeTimers();
  const pending = fetchJson('https://example.test', {}, hanging);
  jest.advanceTimersByTime(AI_TIMEOUT_MS);
  expect(await pending).toEqual({ ok: false, error: 'tooSlow' });
});

test('délai dépassé pendant la lecture de la réponse : trop long', async () => {
  jest.useFakeTimers();
  const slowBody: FetchFn = async (_url, init) => {
    const body = new Promise<unknown>((_resolve, reject) =>
      init.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    return { ok: true, status: 200, json: () => body } satisfies Partial<Response> as Response;
  };
  const pending = postJson('https://example.test', {}, {}, 1000, { fetchFn: slowBody });
  await Promise.resolve();
  jest.advanceTimersByTime(1000);
  expect(await pending).toEqual({ ok: false, error: 'tooSlow' });
});

test('écran quitté : pas « trop long »', async () => {
  const controller = new AbortController();
  const pending = postJson('https://example.test', {}, {}, 60_000, { fetchFn: hanging, signal: controller.signal });
  controller.abort();
  expect(await pending).toEqual({ ok: false, error: 'offline' });
});

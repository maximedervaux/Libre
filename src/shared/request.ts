const TIMEOUT_MS = 10_000;

/**
 * Asks a web address and reads the answer, within 10 seconds in all. Never rejects: offline,
 * error status, unreadable answer and timeout all give null.
 */
export async function request<T>(
  url: string,
  read: (response: Response) => T | Promise<T>,
  method: 'GET' | 'HEAD' = 'GET',
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { method, signal: controller.signal });
    return response.ok ? await read(response) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

import type { AiResult } from './providers';

/** What the AI answers: every field required, nothing else. The same for the three providers. */
export const SUGGESTIONS_SCHEMA = {
  type: 'object',
  properties: {
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          author: { type: 'string' },
          why: { type: 'string' },
        },
        required: ['title', 'author', 'why'],
        additionalProperties: false,
      },
    },
  },
  required: ['suggestions'],
  additionalProperties: false,
};

/** The question, apart from the library it carries. */
export type Prompt = { system: string; user: string };

/** A recommendation takes longer than listing models. */
export const ASK_TIMEOUT_MS = 60_000;

/** The JSON the model wrote, not yet checked; unreadable when it is not JSON (cut short, say). */
export function parseJsonText(text: string): AiResult<unknown> {
  try {
    const value: unknown = JSON.parse(text);
    return { ok: true, value };
  } catch {
    return { ok: false, error: 'unreadable' };
  }
}

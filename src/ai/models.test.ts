import Anthropic from '@anthropic-ai/sdk';
import type { AnthropicClient } from './anthropic';
import type { FetchFn } from './fetchJson';
import { readGeminiModels } from './gemini';
import { defaultModel, listModels } from './models';
import { readOpenAiModels } from './openai';
import { type AiError, aiMessage, maskKey, type ProviderId } from './providers';

const KEY = 'sk-LIBREFAKE-0000-TEST9876';

const answer = (status: number, body: unknown): FetchFn => async () =>
  new Response(JSON.stringify(body), { status });

function client(models: string[] | Error): () => AnthropicClient {
  return () => ({
    models: {
      list: async function* () {
        if (models instanceof Error) throw models;
        for (const id of models) yield { id };
      },
    },
  });
}

describe('defaultModel', () => {
  test('Anthropic : Claude Opus 5.5 s’il est là', () => {
    expect(defaultModel('anthropic', ['claude-sonnet-5', 'claude-opus-5-5', 'claude-opus-6'])).toBe(
      'claude-opus-5-5',
    );
  });
  test('Anthropic : sinon le premier Opus, sinon le premier', () => {
    expect(defaultModel('anthropic', ['claude-sonnet-5', 'claude-opus-6', 'claude-opus-4'])).toBe(
      'claude-opus-6',
    );
    expect(defaultModel('anthropic', ['claude-sonnet-5', 'claude-haiku-5'])).toBe('claude-sonnet-5');
  });
  test('Gemini : le premier « pro », sinon le premier', () => {
    expect(defaultModel('gemini', ['gemini-3-flash', 'gemini-3-pro', 'gemini-2-pro'])).toBe('gemini-3-pro');
    expect(defaultModel('gemini', ['gemini-3-flash', 'gemini-3-lite'])).toBe('gemini-3-flash');
  });
  test('OpenAI : le premier de la liste, déjà triée', () => {
    expect(defaultModel('openai', ['gpt-6', 'gpt-5'])).toBe('gpt-6');
  });
  test('liste vide : aucun', () => {
    for (const provider of ['anthropic', 'gemini', 'openai'] as const) {
      expect(defaultModel(provider, [])).toBeNull();
    }
  });
});

describe('lecture des réponses', () => {
  test('OpenAI : modèles gpt de texte, du plus récent au plus ancien', () => {
    const data = [
      { id: 'gpt-5', created: 100 },
      { id: 'gpt-6', created: 300 },
      { id: 'gpt-6-audio', created: 400 },
      { id: 'gpt-realtime', created: 400 },
      { id: 'gpt-4o-transcribe', created: 400 },
      { id: 'gpt-4o-mini-tts', created: 400 },
      { id: 'gpt-image-2', created: 400 },
      { id: 'gpt-5-search-api', created: 400 },
      { id: 'o3', created: 500 },
      { id: 'gpt-5-mini', created: 200 },
    ];
    expect(readOpenAiModels({ object: 'list', data })).toEqual(['gpt-6', 'gpt-5-mini', 'gpt-5']);
  });
  test('OpenAI : sans instruct, ni date absente ou non numérique', () => {
    const data = [
      { id: 'gpt-3.5-turbo-instruct', created: 900 },
      { id: 'gpt-6', created: 300 },
      { id: 'gpt-7' },
      { id: 'gpt-7-mini', created: '2026-12-01' },
      { id: 'gpt-7-nano', created: null },
      { id: 'gpt-5', created: 100 },
    ];
    expect(readOpenAiModels({ data })).toEqual(['gpt-6', 'gpt-5']);
  });
  test('OpenAI : une réponse sans liste est illisible', () => {
    expect(readOpenAiModels({ data: 'gpt-6' })).toBeNull();
    expect(readOpenAiModels([{ id: 'gpt-6' }])).toBeNull();
    expect(readOpenAiModels({ data: [{ created: 1 }] })).toBeNull();
  });
  test('Gemini : modèles gemini qui écrivent du texte, sans « models/ »', () => {
    const text = ['generateContent', 'countTokens'];
    const models = [
      { name: 'models/gemini-3-flash', supportedGenerationMethods: text },
      { name: 'models/gemini-3-pro', supportedGenerationMethods: text },
      { name: 'models/gemini-embedding-1', supportedGenerationMethods: ['embedContent'] },
      { name: 'models/gemini-embedding-2', supportedGenerationMethods: text },
      { name: 'models/gemini-3-pro-image', supportedGenerationMethods: text },
      { name: 'models/gemini-3-flash-tts', supportedGenerationMethods: text },
      { name: 'models/gemini-live-3', supportedGenerationMethods: text },
      { name: 'models/gemma-4', supportedGenerationMethods: text },
      { name: 'models/gemini-old' },
    ];
    expect(readGeminiModels({ models })).toEqual(['gemini-3-flash', 'gemini-3-pro']);
  });
  test('Gemini : sans les modèles audio', () => {
    const text = ['generateContent'];
    const models = [
      { name: 'models/gemini-3-flash-native-audio', supportedGenerationMethods: text },
      { name: 'models/gemini-3-pro', supportedGenerationMethods: text },
    ];
    expect(readGeminiModels({ models })).toEqual(['gemini-3-pro']);
  });
  test('Gemini : une réponse sans liste est illisible', () => {
    expect(readGeminiModels({})).toBeNull();
    expect(readGeminiModels({ models: [{ displayName: 'Gemini' }] })).toBeNull();
  });
});

describe('erreurs OpenAI et Gemini', () => {
  const cases: [number, AiError][] = [[401, 'badKey'], [403, 'badKey'], [429, 'quota'], [500, 'unreadable']];
  for (const provider of ['openai', 'gemini'] as const) {
    test.each(cases)(`${provider} : statut %i → %s`, async (status, error) => {
      expect(await listModels(provider, KEY, { fetchFn: answer(status, {}) })).toEqual({ ok: false, error });
    });
    test(`${provider} : pas de réseau`, async () => {
      const fetchFn: FetchFn = () => Promise.reject(new TypeError('Network request failed'));
      expect(await listModels(provider, KEY, { fetchFn })).toEqual({ ok: false, error: 'offline' });
    });
    test(`${provider} : JSON inattendu ou tronqué`, async () => {
      expect(await listModels(provider, KEY, { fetchFn: answer(200, { nope: 1 }) })).toEqual({
        ok: false, error: 'unreadable',
      });
      const truncated: FetchFn = async () => new Response('{"data": [', { status: 200 });
      expect(await listModels(provider, KEY, { fetchFn: truncated })).toEqual({
        ok: false, error: 'unreadable',
      });
    });
  }
  test('Gemini : 400 API_KEY_INVALID → clé refusée', async () => {
    const body = { error: { code: 400, details: [{ reason: 'API_KEY_INVALID' }] } };
    expect(await listModels('gemini', KEY, { fetchFn: answer(400, body) })).toEqual({
      ok: false, error: 'badKey',
    });
    expect(await listModels('gemini', KEY, { fetchFn: answer(400, { error: {} }) })).toEqual({
      ok: false, error: 'unreadable',
    });
  });
  test('la clé part dans l’en-tête, jamais dans l’adresse', async () => {
    const calls: [string, RequestInit][] = [];
    const fetchFn: FetchFn = async (url, init) => {
      calls.push([url, init]);
      return new Response('{}', { status: 200 });
    };
    await listModels('gemini', KEY, { fetchFn });
    await listModels('openai', KEY, { fetchFn });
    expect(calls.map(([url]) => url.includes(KEY))).toEqual([false, false]);
    expect(calls[0]?.[1].headers).toEqual({ 'x-goog-api-key': KEY });
    expect(calls[1]?.[1].headers).toEqual({ Authorization: `Bearer ${KEY}` });
  });
});

describe('erreurs Anthropic', () => {
  const headers = new Headers();
  const cases: [string, Error, AiError][] = [
    ['clé refusée', new Anthropic.AuthenticationError(401, undefined, KEY, headers), 'badKey'],
    ['accès refusé', new Anthropic.PermissionDeniedError(403, undefined, KEY, headers), 'badKey'],
    ['quota', new Anthropic.RateLimitError(429, undefined, KEY, headers), 'quota'],
    ['réseau', new Anthropic.APIConnectionError({ message: KEY }), 'offline'],
    ['délai', new Anthropic.APIConnectionTimeoutError({ message: KEY }), 'offline'],
    ['serveur', new Anthropic.InternalServerError(500, undefined, KEY, headers), 'unreadable'],
    ['autre', new Error(KEY), 'unreadable'],
  ];
  test.each(cases)('%s', async (_, thrown, error) => {
    expect(await listModels('anthropic', KEY, { anthropic: client(thrown) })).toEqual({ ok: false, error });
  });
  test('la liste des modèles, dans l’ordre d’Anthropic', async () => {
    const anthropic = client(['claude-opus-6', 'claude-opus-5-5']);
    expect(await listModels('anthropic', KEY, { anthropic })).toEqual({
      ok: true, value: ['claude-opus-6', 'claude-opus-5-5'],
    });
  });
});

describe('la clé ne sort jamais', () => {
  const errors: AiError[] = ['badKey', 'quota', 'offline', 'unreadable', 'refused'];
  test('messages en français, sans la clé', () => {
    for (const error of errors) {
      expect(aiMessage(error)).toMatch(/\.$/);
      expect(aiMessage(error)).not.toContain(KEY);
    }
  });
  test('seuls les 4 derniers caractères sont montrés', () => {
    expect(maskKey(KEY)).toBe('Clé •••• 9876');
  });
  test('une erreur qui cite la clé ne la rapporte pas, et rien ne lève', async () => {
    const leaky: FetchFn = () => Promise.reject(new Error(`bad header ${KEY}`));
    const body = { error: { message: `Incorrect API key provided: ${KEY}` } };
    const providers: ProviderId[] = ['anthropic', 'gemini', 'openai'];
    for (const provider of providers) {
      for (const network of [
        { fetchFn: leaky, anthropic: client(new Error(KEY)) },
        { fetchFn: answer(401, body), anthropic: client(new Anthropic.AuthenticationError(401, body, KEY, new Headers())) },
      ]) {
        const result = await listModels(provider, KEY, network);
        expect(JSON.stringify(result)).not.toContain(KEY);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(aiMessage(result.error)).not.toContain(KEY);
      }
    }
  });
});

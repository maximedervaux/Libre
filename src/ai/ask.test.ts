import Anthropic from '@anthropic-ai/sdk';
import type { BetaMessage } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { type AnthropicAsker, anthropicParams, askAnthropic, readAnthropicAnswer } from './anthropic';
import type { FetchFn } from './fetchJson';
import { askGemini, readGeminiAnswer } from './gemini';
import { askOpenAi, readOpenAiAnswer } from './openai';

const KEY = 'sk-LIBREFAKE-0000-TEST9876';
const prompt = { system: 'Système', user: 'Ma bibliothèque' };
const json = '{"suggestions":[]}';
const parsed = { ok: true, value: { suggestions: [] } };

type Answer = Pick<BetaMessage, 'stop_reason' | 'content'>;
const message = (stop: Answer['stop_reason'], text?: string) =>
  ({ stop_reason: stop, content: text === undefined ? [] : [{ type: 'text', text, citations: null }] }) as Answer;

describe('Anthropic', () => {
  test('lecture : refus, réponse coupée, texte JSON, JSON tronqué', () => {
    expect(readAnthropicAnswer(message('refusal'))).toEqual({ ok: false, error: 'refused' });
    expect(readAnthropicAnswer(message('max_tokens', '{"sugg'))).toEqual({ ok: false, error: 'unreadable' });
    expect(readAnthropicAnswer(message('end_turn', json))).toEqual(parsed);
    expect(readAnthropicAnswer(message('end_turn', '{"sugg'))).toEqual({ ok: false, error: 'unreadable' });
    expect(readAnthropicAnswer(message('end_turn'))).toEqual({ ok: false, error: 'unreadable' });
  });
  test('sortie structurée, effort bas ; fallbacks seulement pour les modèles 5.x qui les prennent', () => {
    const opus = anthropicParams('claude-opus-5-5', prompt);
    expect(opus).toMatchObject({
      model: 'claude-opus-5-5', max_tokens: 16000, system: 'Système',
      output_config: { effort: 'low', format: { type: 'json_schema' } },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    });
    for (const model of ['claude-sonnet-5-5', 'claude-fable-5-2', 'claude-opus-5']) {
      expect(anthropicParams(model, prompt).fallbacks).toBe('default');
    }
    for (const model of ['claude-haiku-5-5', 'claude-sonnet-5', 'claude-opus-4-8']) {
      const params = anthropicParams(model, prompt);
      expect('fallbacks' in params || 'betas' in params).toBe(false);
    }
  });
  test('délai de 60 s, erreurs du SDK sans leur texte', async () => {
    const calls: unknown[] = [];
    const asker = (outcome: Answer | Error): (() => AnthropicAsker) => () => ({
      beta: { messages: { create: async (_params, options) => {
        calls.push(options);
        if (outcome instanceof Error) throw outcome;
        return outcome;
      } } },
    });
    expect(await askAnthropic(KEY, 'claude-opus-5-5', prompt, { makeClient: asker(message('end_turn', json)) })).toEqual(parsed);
    expect(calls[0]).toEqual({ timeout: 60_000 });
    const denied = new Anthropic.AuthenticationError(401, undefined, KEY, new Headers());
    const result = await askAnthropic(KEY, 'claude-opus-5-5', prompt, { makeClient: asker(denied) });
    expect(result).toEqual({ ok: false, error: 'badKey' });
  });
});

describe('OpenAI', () => {
  test('lecture : output_text, sinon le contenu des messages ; refus ; incomplet', () => {
    expect(readOpenAiAnswer({ output_text: json })).toEqual(parsed);
    const output = [
      { type: 'reasoning', summary: [] },
      { type: 'message', content: [{ type: 'output_text', text: json }] },
    ];
    expect(readOpenAiAnswer({ output })).toEqual(parsed);
    const refusal = [{ type: 'message', content: [{ type: 'refusal', refusal: 'Non.' }] }];
    expect(readOpenAiAnswer({ output: refusal })).toEqual({ ok: false, error: 'refused' });
    expect(readOpenAiAnswer({ status: 'incomplete', output_text: '{"s' })).toEqual({ ok: false, error: 'unreadable' });
    expect(readOpenAiAnswer({ output: [] })).toEqual({ ok: false, error: 'unreadable' });
    expect(readOpenAiAnswer('nope')).toEqual({ ok: false, error: 'unreadable' });
  });
  test('la requête : Responses API, schéma strict, clé dans l’en-tête', async () => {
    const calls: [string, RequestInit][] = [];
    const fetchFn: FetchFn = async (url, init) => {
      calls.push([url, init]);
      return new Response(JSON.stringify({ output_text: json }), { status: 200 });
    };
    expect(await askOpenAi(KEY, 'gpt-6', prompt, { fetchFn })).toEqual(parsed);
    const [url, init] = calls[0] ?? ['', {}];
    expect(url).toBe('https://api.openai.com/v1/responses');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body as string)).toMatchObject({
      model: 'gpt-6', instructions: 'Système', input: 'Ma bibliothèque',
      text: { format: { type: 'json_schema', name: 'suggestions', strict: true } },
      store: false,
    });
  });
  test('quota atteint ; écran quitté pendant l’appel', async () => {
    const quota: FetchFn = async () => new Response('{}', { status: 429 });
    expect(await askOpenAi(KEY, 'gpt-6', prompt, { fetchFn: quota })).toEqual({ ok: false, error: 'quota' });
    const controller = new AbortController();
    const hanging: FetchFn = (_url, init) =>
      new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    const pending = askOpenAi(KEY, 'gpt-6', prompt, { fetchFn: hanging, signal: controller.signal });
    controller.abort();
    expect(await pending).toEqual({ ok: false, error: 'offline' });
  });
});

test('signal déjà annulé : rien ne part', async () => {
  const controller = new AbortController();
  controller.abort();
  let called = false;
  const fetchFn: FetchFn = async () => {
    called = true;
    return new Response('{}', { status: 200 });
  };
  expect(await askOpenAi(KEY, 'gpt-6', prompt, { fetchFn, signal: controller.signal })).toEqual({ ok: false, error: 'offline' });
  expect(called).toBe(false);
});

describe('Gemini', () => {
  const answer = (candidate: object) => ({ candidates: [candidate] });
  test('lecture : texte des parts, sans les pensées ; refus ; coupé', () => {
    const parts = [{ text: 'je réfléchis', thought: true }, { text: json }];
    expect(readGeminiAnswer(answer({ content: { parts }, finishReason: 'STOP' }))).toEqual(parsed);
    expect(readGeminiAnswer({ promptFeedback: { blockReason: 'SAFETY' } })).toEqual({ ok: false, error: 'refused' });
    expect(readGeminiAnswer(answer({ finishReason: 'SAFETY' }))).toEqual({ ok: false, error: 'refused' });
    expect(readGeminiAnswer(answer({ content: { parts: [{ text: '{"s' }] }, finishReason: 'MAX_TOKENS' }))).toEqual({
      ok: false, error: 'unreadable',
    });
    expect(readGeminiAnswer({ candidates: [] })).toEqual({ ok: false, error: 'unreadable' });
  });
  test('la requête : generateContent, JSON imposé, clé dans l’en-tête ; clé invalide', async () => {
    const calls: [string, RequestInit][] = [];
    const fetchFn: FetchFn = async (url, init) => {
      calls.push([url, init]);
      const body = { error: { code: 400, details: [{ reason: 'API_KEY_INVALID' }] } };
      return new Response(JSON.stringify(body), { status: 400 });
    };
    expect(await askGemini(KEY, 'gemini-3-pro', prompt, { fetchFn })).toEqual({ ok: false, error: 'badKey' });
    const [url, init] = calls[0] ?? ['', {}];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro:generateContent');
    expect(url).not.toContain(KEY);
    expect(init.headers).toEqual({ 'x-goog-api-key': KEY, 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body as string)).toMatchObject({
      systemInstruction: { parts: [{ text: 'Système' }] },
      generationConfig: { responseMimeType: 'application/json', responseJsonSchema: { type: 'object' } },
    });
  });
});

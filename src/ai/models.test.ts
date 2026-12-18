import { readGeminiModels } from './gemini';
import { defaultModel } from './models';
import { readOpenAiModels } from './openai';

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
  test('OpenAI : ni pro, codex, deep-research, chat-latest, nano ni mini', () => {
    const ids = [
      'gpt-7-pro', 'gpt-7-codex', 'gpt-7-deep-research', 'gpt-7-chat-latest', 'gpt-7-nano', 'gpt-7-mini',
      'gpt-6', 'gpt-5',
    ];
    expect(defaultModel('openai', ids)).toBe('gpt-6');
  });
  test('OpenAI : s’il ne reste rien, le plus récent de tous', () => {
    expect(defaultModel('openai', ['gpt-7-mini', 'gpt-7-pro'])).toBe('gpt-7-mini');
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
      { id: 'gpt-6-pro', created: 350 },
    ];
    // The ones never taken by default stay in the list the person picks from.
    expect(readOpenAiModels({ object: 'list', data })).toEqual(['gpt-6-pro', 'gpt-6', 'gpt-5-mini', 'gpt-5']);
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


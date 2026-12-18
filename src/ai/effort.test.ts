import { anthropicParams } from './anthropic';

const prompt = { system: 'Système', user: 'Ma bibliothèque' };

test('effort seulement pour les modèles qui le prennent ; le format pour tous', () => {
  const withEffort = [
    'claude-opus-5', 'claude-sonnet-5-5', 'claude-haiku-5', 'claude-fable-5-2',
    'claude-opus-4-8', 'claude-opus-4-7', 'claude-opus-4-6', 'claude-sonnet-4-6',
  ];
  for (const model of withEffort) {
    expect(anthropicParams(model, prompt).output_config?.effort).toBe('low');
  }
  for (const model of ['claude-opus-4-5', 'claude-sonnet-4-5', 'claude-haiku-4-5', 'claude-3-7-sonnet']) {
    const config = anthropicParams(model, prompt).output_config;
    expect(config && 'effort' in config).toBe(false);
    expect(config?.format).toMatchObject({ type: 'json_schema' });
  }
});

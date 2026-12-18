import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AI_PRIVACY } from './providers';

test('le texte sous la clé est celui de la spec, mot pour mot', () => {
  const spec = readFileSync(join(__dirname, '../../docs/spec.md'), 'utf8');
  const sentence = /Texte affiché sous la clé : « (.+) »/.exec(spec)?.[1];
  expect(sentence).toBeDefined();
  expect(AI_PRIVACY).toBe(sentence);
});

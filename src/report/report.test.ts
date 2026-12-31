import { type AppState, errorText, REPORT_ADDRESS, reportUrl } from './report';

const state: AppState = {
  version: '1.5.0',
  system: 'Android 16 (API 36)',
  model: 'Google Pixel 8a',
  screen: { width: 411.4, height: 914.3 },
  fontScale: 1.15,
};

function read(url: string) {
  const [address, query = ''] = url.split('?');
  const [subject = '', body = ''] = query.split('&').map((part) => part.split('=')[1]);
  return { address, subject: decodeURIComponent(subject), body: decodeURIComponent(body) };
}

test('l’e-mail part vers le support, avec l’état de l’app', () => {
  const { address, subject, body } = read(reportUrl(state, null));
  expect(address).toBe(`mailto:${REPORT_ADDRESS}`);
  expect(subject).toBe('Libre 1.5.0 : un problème');
  expect(body.split('\r\n')).toEqual([
    'Que s’est-il passé ?', '', '', '',
    '--- État de l’app ---',
    'Libre 1.5.0',
    'Android 16 (API 36)',
    'Téléphone : Google Pixel 8a',
    'Écran : 411 × 914',
    'Taille du texte : 115 %',
    'Aucune erreur enregistrée',
  ]);
});

test('une erreur garde ses caractères spéciaux, sans couper l’adresse', () => {
  const error = 'échec & « 100 % » ? a=b + c #1\nà la ligne';
  const url = reportUrl(state, error);
  expect(read(url).body.endsWith(`Dernière erreur :\r\n${error}`)).toBe(true);
  expect(url).not.toMatch(/[\s+#]/);
});

test('version et modèle inconnus : l’e-mail reste lisible', () => {
  const { subject, body } = read(reportUrl({ ...state, version: null, model: null }, null));
  expect(subject).toBe('Libre (version inconnue) : un problème');
  expect(body).not.toContain('Téléphone');
});

test('le message est toujours là, une seule fois, et le texte est coupé', () => {
  const error = new Error('base illisible');
  error.stack = 'Error: base illisible\n    at a';
  expect(errorText(error)).toBe('Error: base illisible\n    at a');
  error.stack = 'at a';
  expect(errorText(error)).toBe('base illisible\nat a');
  expect(errorText('texte seul')).toBe('texte seul');
  expect(errorText(new Error('x'.repeat(5000)))).toHaveLength(1500);
});

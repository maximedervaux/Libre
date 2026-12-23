import { decodeText } from './decode';

const utf8 = (text: string) => new Uint8Array(Buffer.from(text, 'utf8'));

test('UTF-8, avec ou sans marque de début', () => {
  const text = 'Thérèse, œuvre, 本, 📖';
  expect(decodeText(utf8(text))).toBe(text);
  expect(decodeText(utf8(`\uFEFF${text}`))).toBe(text);
  expect(decodeText(new Uint8Array())).toBe('');
});
test('Windows-1252 : accents, œ, apostrophe courbe, euro', () => {
  const bytes = [0x54, 0x68, 0xe9, 0x72, 0xe8, 0x73, 0x65, 0x20, 0x9c, 0x92, 0x80, 0xa0, 0xab];
  expect(decodeText(new Uint8Array(bytes))).toBe('Thérèse œ’€\u00a0«');
});
test('un seul caractère abîmé ne change pas l’encodage du reste', () => {
  const bytes = new Uint8Array([...utf8('é à ê '), 0xc3, 0x20, ...utf8('fin')]);
  expect(decodeText(bytes)).toBe('é à ê \uFFFD fin');
});
test.each([[[0xc0, 0xaf]], [[0xed, 0xa0, 0x80]], [[0xf5, 0x80, 0x80, 0x80]], [[0xe2, 0x82]]])(
  'octets interdits en UTF-8 : %j', (bytes) => expect(decodeText(new Uint8Array(bytes))).not.toContain('\uFFFD'));
test('long texte, au-delà d’un morceau', () => {
  const text = 'é📖a'.repeat(5000);
  expect(decodeText(utf8(text))).toBe(text);
});

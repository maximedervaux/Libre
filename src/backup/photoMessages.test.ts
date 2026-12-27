import { leftOut, notRestored } from './photoMessages';

test('leftOut : rien, singulier, pluriel', () => {
  expect(leftOut(0)).toBeNull();
  expect(leftOut(1)).toBe('1 photo n’est pas dans la sauvegarde.');
  expect(leftOut(2)).toBe('2 photos ne sont pas dans la sauvegarde.');
});

test('notRestored : rien, singulier, pluriel', () => {
  expect(notRestored(0)).toBeNull();
  expect(notRestored(1)).toBe('1 photo n’a pas pu être reprise.');
  expect(notRestored(2)).toBe('2 photos n’ont pas pu être reprises.');
});

import { sheetToShow } from './sheets';

const none = { focused: true, news: false, newsLeaving: false, achievements: false };

test('rien à montrer : aucune feuille', () => {
  expect(sheetToShow(none)).toBeNull();
});
test('les nouveautés d’abord, puis les succès, jamais ensemble', () => {
  expect(sheetToShow({ ...none, news: true, achievements: true })).toBe('news');
  // iOS drops a sheet opened while another one is sliding away.
  expect(sheetToShow({ ...none, newsLeaving: true, achievements: true })).toBeNull();
  expect(sheetToShow({ ...none, achievements: true })).toBe('achievements');
});
test('jamais par-dessus un autre écran', () => {
  expect(sheetToShow({ focused: false, news: true, newsLeaving: false, achievements: true })).toBeNull();
});

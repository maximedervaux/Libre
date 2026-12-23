import { addDays, formatDate, formatMinutes, formatWeekday, isValidDate, parseMinutes, toLocalDate } from './dates';

test('après minuit, la date est celle du téléphone', () =>
  expect(toLocalDate(new Date('2026-12-16T23:30:00Z'))).toBe('2026-12-17'));

test('ajouter des jours traverse changement d’heure et année', () => {
  expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  expect(addDays('2026-10-26', -1)).toBe('2026-10-25');
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
});

test('dates valides', () => {
  expect(isValidDate('2028-02-29')).toBe(true);
  for (const d of ['2026-02-29', '2026-13-01', '17/12/2026', '']) expect(isValidDate(d)).toBe(false);
});

test('affichage', () => {
  expect(['2026-12-17', '2026-12-01'].map(formatDate)).toEqual(['17 décembre 2026', '1er décembre 2026']);
  expect([0, 45, 60, 65, 95].map(formatMinutes)).toEqual(['0 min', '45 min', '1 h', '1 h 05', '1 h 35']);
});

test('jour de la semaine, sans l’année', () =>
  expect(['2026-12-21', '2026-12-27', '2027-01-01'].map(formatWeekday)).toEqual([
    'lundi 21 décembre', 'dimanche 27 décembre', 'vendredi 1er janvier',
  ]));

test('minutes saisies', () => {
  expect([' 25 ', '1440'].map(parseMinutes)).toEqual([25, 1440]);
  for (const t of ['', '0', '-5', '12,5', 'abc', '1441']) expect(parseMinutes(t)).toBeNull();
});

import { dayChoice, dayOf, minutesOf } from './timeChoice';

const lateEvening = new Date(2026, 11, 17, 23, 59);
const afterMidnight = new Date(2026, 11, 18, 0, 1);

test('« Aujourd’hui » et « Hier » se calculent à l’enregistrement', () => {
  expect(dayOf('today', lateEvening)).toBe('2026-12-17');
  expect(dayOf('today', afterMidnight)).toBe('2026-12-18');
  expect(dayOf('yesterday', lateEvening)).toBe('2026-12-16');
  expect(dayOf('yesterday', afterMidnight)).toBe('2026-12-17');
});

test('« Hier » traverse le changement de mois, d’année et d’heure', () => {
  expect(dayOf('yesterday', new Date(2027, 0, 1, 0, 30))).toBe('2026-12-31');
  expect(dayOf('yesterday', new Date(2026, 2, 30, 1, 0))).toBe('2026-03-29');
});

test('un autre jour reste le jour choisi', () => {
  expect(dayOf({ day: '2026-11-02' }, afterMidnight)).toBe('2026-11-02');
});

test('le jour pris dans le calendrier reste cette date, même aujourd’hui ou hier', () => {
  expect(dayChoice(new Date(2026, 11, 17, 8), lateEvening)).toEqual({ day: '2026-12-17' });
  expect(dayChoice(new Date(2026, 11, 16, 8), lateEvening)).toEqual({ day: '2026-12-16' });
  expect(dayChoice(new Date(2026, 11, 2, 8), lateEvening)).toEqual({ day: '2026-12-02' });
  // Picked before midnight, saved after: the date does not move.
  expect(dayOf(dayChoice(new Date(2026, 11, 17, 8), lateEvening), afterMidnight)).toBe('2026-12-17');
});

test('un jour futur ne peut pas être choisi : il devient la date du jour', () => {
  expect(dayChoice(new Date(2026, 11, 20), lateEvening)).toEqual({ day: '2026-12-17' });
});

test('durée : une pastille, ou le champ libre dans les limites', () => {
  expect(minutesOf(null, '')).toBeNull();
  expect(minutesOf(45, '')).toBe(45);
  expect(minutesOf(30, '90')).toBe(30); // the field is hidden: what it holds does not count
  expect(minutesOf('other', ' 90 ')).toBe(90);
  for (const typed of ['', '0', '1441', '12,5']) expect(minutesOf('other', typed)).toBeNull();
});

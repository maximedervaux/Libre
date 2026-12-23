import { weekDays } from './stats';
import { longestLine, weekOf } from './week';

const today = '2026-12-23'; // mercredi
const read = new Map([['2026-12-21', 40], ['2026-12-23', 25]]);
const week = weekOf(weekDays(today), read, today);

test('la ligne de chaque jour, jours sans lecture compris', () => {
  expect(week.slice(0, 3).map(({ line }) => line)).toEqual([
    'lundi 21 décembre : 40 min', 'mardi 22 décembre : 0 min', 'Aujourd’hui : 25 min',
  ]);
});

test('seuls les jours à venir ne se touchent pas', () => {
  expect(week.map(({ toCome }) => toCome)).toEqual([false, false, false, true, true, true, true]);
});

test('le lendemain, la veille reprend son nom', () => {
  const next = weekOf(weekDays('2026-12-24'), read, '2026-12-24');
  expect(next.slice(2, 4).map(({ line }) => line)).toEqual([
    'mercredi 23 décembre : 25 min', 'Aujourd’hui : 0 min',
  ]);
});

test('la hauteur des barres suit le jour le plus lu', () => {
  expect(week.map(({ share }) => share)).toEqual([1, 0, 25 / 40, 0, 0, 0, 0]);
  const empty = weekOf(weekDays(today), new Map(), today);
  expect(empty.every(({ share }) => share === 0)).toBe(true);
});

test('la ligne la plus longue garde la place, sans compter les jours à venir', () => {
  expect(longestLine(week)).toBe('lundi 21 décembre : 40 min');
  const monday = weekOf(weekDays('2026-12-21'), read, '2026-12-21');
  expect(longestLine(monday)).toBe('Aujourd’hui : 40 min');
});

import { periodLabel, recapOf, sessionsLabel } from './recap';
import type { Reading } from './readings';

let next = 1;
function reading(date: string, minutes: number): Reading {
  return { id: next++, bookId: 'b', date, minutes, createdAt: '2026-01-01T00:00:00Z' };
}

test('sans temps de lecture : pas de bilan', () => {
  expect(recapOf([], '2026-04-12T10:00:00Z')).toBeNull();
});

test('total, séances, moyenne arrondie et minutes par jour', () => {
  const recap = recapOf(
    [reading('2026-04-12', 20), reading('2026-03-03', 30), reading('2026-03-03', 15)],
    '2026-04-12T10:00:00Z',
  );
  expect(recap).toMatchObject({ total: 65, sessions: 3, average: 22, from: '2026-03-03', to: '2026-04-12' });
  expect([...recap!.minutes]).toEqual([['2026-04-12', 20], ['2026-03-03', 45]]);
});

test('la période finit au jour terminé, ou à une séance ajoutée après', () => {
  expect(recapOf([reading('2026-03-03', 30)], '2026-04-12T10:00:00Z')?.to).toBe('2026-04-12');
  expect(recapOf([reading('2026-05-01', 30)], '2026-04-12T10:00:00Z')?.to).toBe('2026-05-01');
});

test('sans date de fin : la dernière séance', () => {
  expect(recapOf([reading('2026-03-03', 30), reading('2026-03-09', 5)], null)?.to).toBe('2026-03-09');
});

test('le jour terminé est celui du téléphone', () => {
  const finishedAt = new Date(2026, 3, 12, 23, 30).toISOString();
  expect(recapOf([reading('2026-03-03', 30)], finishedAt)?.to).toBe('2026-04-12');
});

test('une séance : pas de moyenne', () => {
  expect(sessionsLabel({ sessions: 1, average: 40 })).toBe('1 séance');
  expect(sessionsLabel({ sessions: 12, average: 35 })).toBe('12 séances, 35 min en moyenne');
  expect(sessionsLabel({ sessions: 2, average: 90 })).toBe('2 séances, 1 h 30 en moyenne');
});

test('la période, ou un seul jour', () => {
  expect(periodLabel({ from: '2026-03-03', to: '2026-04-12' })).toBe('Du 3 mars 2026 au 12 avril 2026');
  expect(periodLabel({ from: '2026-03-01', to: '2026-03-01' })).toBe('Le 1er mars 2026');
});

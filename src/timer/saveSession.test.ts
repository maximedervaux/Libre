import { saveSession } from './saveSession';

/** Steps that write their name, and fail as many times as asked. */
function steps(failures: { reading?: number; page?: number; note?: number } = {}) {
  const left = { reading: 0, page: 0, note: 0, ...failures };
  const written: string[] = [];
  const step = (name: 'reading' | 'page' | 'note') => async () => {
    await Promise.resolve(); // a step not awaited would write out of order
    if (left[name]-- > 0) throw new Error(name);
    written.push(name);
  };
  return { written, reading: step('reading'), page: step('page'), note: step('note') };
}

test('le temps, puis la page, puis la note', async () => {
  const all = steps();
  await saveSession(all, false);
  expect(all.written).toEqual(['reading', 'page', 'note']);
});

test('page et note absentes : le temps seul', async () => {
  const { written, reading } = steps();
  await saveSession({ reading, page: null, note: null }, false);
  expect(written).toEqual(['reading']);
});

test('page seule, note seule', async () => {
  const { written, reading, page, note } = steps();
  await saveSession({ reading, page, note: null }, false);
  await saveSession({ reading, page: null, note }, false);
  expect(written).toEqual(['reading', 'page', 'reading', 'note']);
});

test('temps en échec : ni page ni note', async () => {
  const all = steps({ reading: 1 });
  await expect(saveSession(all, false)).rejects.toThrow('reading');
  expect(all.written).toEqual([]);
});

test.each(['page', 'note'] as const)('%s en échec, puis nouvel essai : rien n’est compté deux fois', async (name) => {
  const all = steps({ [name]: 1 });
  let recorded = false;
  const reading = async () => {
    await all.reading();
    recorded = true;
  };
  await expect(saveSession({ ...all, reading }, recorded)).rejects.toThrow(name);
  expect(recorded).toBe(true);
  await saveSession({ ...all, reading }, recorded);
  expect(all.written.filter((step) => step === 'reading')).toHaveLength(1);
  expect(all.written.filter((step) => step === 'note')).toHaveLength(1);
  expect(all.written.at(-1)).toBe('note');
});

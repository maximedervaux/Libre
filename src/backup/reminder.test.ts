import { addBook } from '../books/books';
import { saveNote } from '../notes/notes';
import { addReading } from '../readings/readings';
import type { Db } from '../shared/db';
import { getSetting, setSetting } from '../shared/settings';
import { openTestDb } from '../test/openTestDb';
import { backupReminder, markBackedUp, snoozeReminder } from './reminder';

const now = new Date('2026-12-17T10:00:00Z');
const daysAfter = (days: number) => new Date(now.getTime() + days * 86_400_000);

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

/** Books, readings and notes mixed: `count` items in all. */
async function fill(count: number) {
  const { id } = await addBook(db, { title: 'Livre', author: 'A', genre: null, isbn: '', pages: '' }, now);
  for (let i = 1; i < count; i++) {
    if (i % 3 === 0) await addBook(db, { title: `L${i}`, author: 'A', genre: null, isbn: '', pages: '' }, now);
    else if (i % 3 === 1) await addReading(db, id, '2026-12-16', 5, now);
    else await saveNote(db, { bookId: id, text: `n${i}`, page: '', chapter: '' }, now);
  }
}

describe('backupReminder', () => {
  it('shows nothing under 20 items, and from 20 when never saved', async () => {
    await fill(19);
    expect(await backupReminder(db, now)).toBeNull();
    await fill(1);
    expect(await backupReminder(db, now)).toEqual({ last: null });
  });

  it('counts from the last backup', async () => {
    await fill(5);
    await markBackedUp(db, now);
    expect(await getSetting(db, 'lastBackup')).toBe(`{"at":"${now.toISOString()}","size":5}`);
    await fill(19);
    expect(await backupReminder(db, now)).toBeNull();
    await fill(1);
    expect(await backupReminder(db, now)).toEqual({ last: '2026-12-17' });
  });

  it('shows nothing when the library shrank since the backup', async () => {
    await fill(30);
    await markBackedUp(db, now);
    await db.runAsync('DELETE FROM notes');
    await db.runAsync('DELETE FROM readings');
    expect(await backupReminder(db, now)).toBeNull();
  });

  it('is hidden for 30 days by « Plus tard »', async () => {
    await fill(20);
    await snoozeReminder(db, now);
    expect(await backupReminder(db, daysAfter(29))).toBeNull();
    expect(await backupReminder(db, daysAfter(30))).toEqual({ last: null });
  });

  it('shows when the clock went back before the snooze', async () => {
    await fill(20);
    await snoozeReminder(db, daysAfter(5));
    expect(await backupReminder(db, now)).toEqual({ last: null });
  });

  it.each(['x', '{}', '{"at":"2026-12-17T10:00:00Z","size":"5"}', '{"at":"nope","size":5}', '[]'])(
    'treats an unreadable lastBackup (%s) as never saved',
    async (value) => {
      await fill(20);
      await setSetting(db, 'lastBackup', value);
      expect(await backupReminder(db, now)).toEqual({ last: null });
    },
  );

  it('ignores an unreadable snooze', async () => {
    await fill(20);
    await setSetting(db, 'backupSnoozed', 'x');
    expect(await backupReminder(db, now)).toEqual({ last: null });
  });

  it('gives the local day of the backup', async () => {
    await fill(1);
    await markBackedUp(db, new Date('2026-12-16T23:30:00Z'));
    await fill(20);
    expect(await backupReminder(db, now)).toEqual({ last: '2026-12-17' });
  });
});

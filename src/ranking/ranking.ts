import type { Book } from '../books/books';
import type { Db } from '../shared/db';
import { inTransaction } from '../shared/transaction';

export type Scope = { kind: 'overall' } | { kind: 'genre'; genre: string };

/** The column holding the ranks, and the finished books that may have one. */
function sqlOf(scope: Scope): { column: string; inScope: string; params: string[] } {
  return scope.kind === 'overall'
    ? { column: 'overallRank', inScope: "status = 'finished'", params: [] }
    : { column: 'genreRank', inScope: "status = 'finished' AND genre = ?", params: [scope.genre] };
}

/** Ranks may have gaps, left by a book that was removed: only their order counts. */
export function listRanking(db: Db, scope: Scope): Promise<Book[]> {
  const { column, inScope, params } = sqlOf(scope);
  return db.getAllAsync<Book>(
    `SELECT * FROM books WHERE ${inScope} AND ${column} IS NOT NULL ORDER BY ${column}`, ...params,
  );
}

/** Finished books missing from this ranking, the last finished first. */
export function listUnranked(db: Db, scope: Scope): Promise<Book[]> {
  const { column, inScope, params } = sqlOf(scope);
  return db.getAllAsync<Book>(
    `SELECT * FROM books WHERE ${inScope} AND ${column} IS NULL ORDER BY finishedAt DESC, rowid DESC`,
    ...params,
  );
}

/** Genres with at least one finished book, alphabetically. */
export async function listRankableGenres(db: Db): Promise<string[]> {
  const rows = await db.getAllAsync<{ genre: string }>(
    "SELECT DISTINCT genre FROM books WHERE status = 'finished' AND genre IS NOT NULL",
  );
  return rows.map((row) => row.genre).sort((a, b) => a.localeCompare(b, 'fr'));
}

async function checkRankable(db: Db, scope: Scope, ids: string[]): Promise<void> {
  if (new Set(ids).size < ids.length) throw new Error('Un livre ne se classe qu’une fois.');
  const books = await db.getAllAsync<Pick<Book, 'status' | 'genre'>>(
    'SELECT status, genre FROM books WHERE id IN (SELECT value FROM json_each(?))',
    JSON.stringify(ids),
  );
  if (books.length < ids.length) throw new Error('Ce livre n’existe plus.');
  for (const { status, genre } of books) {
    if (status !== 'finished') throw new Error('Seuls les livres terminés se classent.');
    if (scope.kind === 'genre' && genre !== scope.genre) {
      throw new Error(`Ce livre n’est pas du genre ${scope.genre}.`);
    }
  }
}

/** The date belongs to the ranks: a book ranked again later is a new action. */
async function forgetUnranked(db: Db): Promise<void> {
  await db.runAsync(
    'UPDATE books SET rankedAt = NULL WHERE rankedAt IS NOT NULL AND overallRank IS NULL AND genreRank IS NULL',
  );
}

/** `ids` is the whole ranking, best first: a book left out is no longer ranked. */
export async function saveRanking(db: Db, scope: Scope, ids: string[], now: Date): Promise<void> {
  const { column, inScope, params } = sqlOf(scope);
  await inTransaction(db, async () => {
    await checkRankable(db, scope, ids);
    // One statement: a screen reading at the same time never sees half an order.
    await db.runAsync(
      `UPDATE books SET ${column} = (SELECT key + 1 FROM json_each(?) WHERE value = books.id),
         rankedAt = CASE WHEN overallRank IS NULL AND genreRank IS NULL THEN ? ELSE rankedAt END
       WHERE ${inScope}`,
      JSON.stringify(ids), now.toISOString(), ...params,
    );
    await forgetUnranked(db);
  });
}

/** Waits for its turn: a ranking saved just before must not bring the book back. */
export async function removeFromRanking(db: Db, scope: Scope, id: string): Promise<void> {
  await inTransaction(db, async () => {
    await db.runAsync(`UPDATE books SET ${sqlOf(scope).column} = NULL WHERE id = ?`, id);
    await forgetUnranked(db);
  });
}

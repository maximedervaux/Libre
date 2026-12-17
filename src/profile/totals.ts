import type { Book } from '../books/books';
import type { Db } from '../shared/db';

export type GenreCount = { genre: string | null; count: number };

/** Every reading ever noted. `days`: days with at least one. */
export async function readingTotals(db: Db): Promise<{ minutes: number; days: number }> {
  const totals = await db.getFirstAsync<{ minutes: number; days: number }>(
    'SELECT COALESCE(SUM(minutes), 0) AS minutes, COUNT(DISTINCT date) AS days FROM readings',
  );
  return totals ?? { minutes: 0, days: 0 };
}

/** Finished books only: the most read genre first, books without a genre last. */
export function countByGenre(books: Book[]): GenreCount[] {
  const counts = new Map<string | null, number>();
  for (const { genre, status } of books) {
    if (status === 'finished') counts.set(genre, (counts.get(genre) ?? 0) + 1);
  }
  return [...counts]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => {
      if (a.genre === null) return 1;
      if (b.genre === null) return -1;
      return b.count - a.count || a.genre.localeCompare(b.genre, 'fr');
    });
}

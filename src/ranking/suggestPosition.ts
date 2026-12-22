/**
 * Where to insert a book in the ranking of its genre, following the overall ranking: just before
 * the next book of the genre, else last.
 */
export function suggestPosition(overall: string[], genre: string[], id: string): number {
  const rank = overall.indexOf(id);
  if (rank === -1) return genre.length;
  const next = overall.slice(rank + 1).find((other) => genre.includes(other));
  return next === undefined ? genre.length : genre.indexOf(next);
}

import { isPageCount } from '../books/bookValues';

export function check(valid: boolean): asserts valid {
  if (!valid) throw new Error('Ce fichier n’est pas une sauvegarde Libre valide.');
}

/** Trimmed, like what the forms save. */
export function parseText(value: unknown): string {
  check(typeof value === 'string');
  return value.trim();
}

export function parseOptionalText(value: unknown): string | null {
  return value === null ? null : parseText(value) || null;
}

/** Exactly what `toISOString` writes: dates are sorted as text. */
export function parseTime(value: unknown): string {
  check(typeof value === 'string');
  const time = Date.parse(value);
  check(!Number.isNaN(time) && new Date(time).toISOString() === value);
  return value;
}

export function parseOptionalTime(value: unknown): string | null {
  return value === null ? null : parseTime(value);
}

/** A page, or a number of pages: the same limits. */
export function parseOptionalPage(value: unknown): number | null {
  if (value === null) return null;
  check(isPageCount(value));
  return value;
}

export function parseList<T>(value: unknown, parse: (item: unknown) => T): T[] {
  check(Array.isArray(value));
  return value.map((item: unknown) => parse(item));
}

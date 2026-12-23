import { isPageCount } from '../books/bookValues';
import { normalizeIsbn } from '../books/isbn';
import { isValidDate, toLocalDate } from '../shared/dates';
import { normalizeText } from '../shared/text';

/** Lowercase words, without accents nor punctuation: « Date d`entrée » is « date d entree ». */
export function words(text: string): string {
  // A lone accent used as an apostrophe is a separator: `normalizeText` would glue the two words.
  return normalizeText(text.replace(/[`´]/g, ' ')).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const NAMED = new Map([['amp', '&'], ['quot', '"'], ['apos', "'"], ['lt', '<'], ['gt', '>'], ['nbsp', ' ']]);

/** In one pass: « &amp;lt; » is the text « &lt; ». An unknown entity stays as it is. */
function decodeEntities(text: string): string {
  return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (all, decimal, hex, name) => {
    if (typeof name === 'string') return NAMED.get(name.toLowerCase()) ?? all;
    const code = typeof decimal === 'string' ? Number(decimal) : parseInt(String(hex), 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
}

/** For a title or a name: on one line. */
export function parseLine(field: string): string {
  return decodeEntities(field).replace(/\s+/g, ' ').trim();
}

/** A review, often in HTML, as the plain text of a note. */
export function parseReview(field: string): string {
  const text = field
    .replace(/\r\n?/g, '\n')
    .replace(/<br\b[^<>]*>|<\/(?:p|div|li|blockquote)\s*>/gi, '\n')
    .replace(/<\/?[a-z][^<>]*>/gi, '');
  return decodeEntities(text).replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Goodreads writes ="978…" so that a spreadsheet keeps it. Null for an ASIN or an inner code. */
export function parseIsbn(field: string): string | null {
  return normalizeIsbn(field.replace(/[="]/g, ''));
}

export function parsePageCount(field: string): number | null {
  const pages = /^\d+$/.test(field.trim()) ? Number(field) : null;
  return isPageCount(pages) ? pages : null;
}

/**
 * An instant for « 2024/08/23 », « 2026-09-05 13:42:22 », or the start of « 2024/12 » or « 2021 ».
 * A day alone is noon on this phone, far from both midnights. Null for a day to come, and for any
 * other order: « 05/09 » can be read two ways.
 */
export function parseDate(field: string, now: Date): string | null {
  const match = /^(\d{4})(?:[/-](\d{1,2})(?:[/-](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?)?)?$/.exec(field.trim());
  if (!match) return null;
  const [, year = '', month = '1', day = '1', hour = '12', minute = '0', second = '0'] = match;
  const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  if (!isValidDate(date) || date > toLocalDate(now)) return null;
  const time = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
  return (time > now ? now : time).toISOString();
}

const PARTICLES = new Set([
  'le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'da', 'di', 'del', 'della', 'van', 'von', 'der', 'den', 'ten', 'ter',
]);
const isParticle = (word: string | undefined) => word !== undefined && PARTICLES.has(words(word));

/**
 * Babelio writes « Saint-Exupéry Antoine de ». The first word is the family name, with the particles
 * before it; those at the end come back in front of it. In doubt, the name stays as written.
 */
export function givenNameFirst(name: string): string {
  const parts = name.split(' ');
  if (/[,;/&]/.test(name) || parts.some((part) => /^\p{Ll}/u.test(part) && !isParticle(part))) return name;
  let start = 0;
  while (isParticle(parts[start])) start++;
  let end = parts.length;
  while (end > start + 1 && isParticle(parts[end - 1])) end--;
  const family = parts.slice(0, start + 1);
  const given = parts.slice(start + 1, end);
  return given.length === 0 ? name : [...given, ...parts.slice(end), ...family].join(' ');
}

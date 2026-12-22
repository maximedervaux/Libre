import { request } from '../shared/request';
import { pagesOf } from './bnfPages';
import type { Lookup } from './openLibrary';

export type BnfLookup = Lookup & { coverUrl?: string };

type Field = { tag: string; subfields: { code: string; value: string }[] };

/** It often needs 2 to 5 seconds, and more than 10 at times. */
export const BNF_TIMEOUT_MS = 20_000;

const AUTHOR_ROLE = '070';
const ENTITIES = new Map([['amp', '&'], ['lt', '<'], ['gt', '>'], ['quot', '"'], ['apos', "'"]]);

function decodeEntity(entity: string, name: string): string {
  if (!name.startsWith('#')) return ENTITIES.get(name) ?? entity;
  const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
  return code <= 0x10ffff ? String.fromCodePoint(code) : '';
}

/** Without the marks the BnF puts around a leading article, nor the punctuation it ends with. */
function clean(text: string): string {
  return text
    .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, decodeEntity)
    .replace(/[\u0080-\u009f]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s:;,/=]+$/, '')
    .trim();
}

function fieldsOf(record: string): Field[] {
  const fields = record.matchAll(/<mxc:datafield tag="(\d{3})"[^>]*>(.*?)<\/mxc:datafield>/gs);
  return Array.from(fields, ([, tag = '', content = '']) => ({
    tag,
    subfields: Array.from(
      content.matchAll(/<mxc:subfield code="(\w)">(.*?)<\/mxc:subfield>/gs),
      ([, code = '', value = '']) => ({ code, value: clean(value) }),
    ),
  }));
}

function first(field: Field | undefined, code: string): string {
  return field?.subfields.find((subfield) => subfield.code === code)?.value ?? '';
}

/** "1" and "II" become "tome 1" and "tome II"; "Livre 1" already says what it is. */
function volumeOf(written: string): string {
  const volume = written.replace(/[[\]]/g, '');
  if (/^(\d+|[IVXLCDM]+)(?![\p{L}\d])/u.test(volume)) return `tome ${volume}`;
  return volume.charAt(0).toLowerCase() + volume.slice(1);
}

/** Written as on Open Library: « Le trône de fer - tome 1 ». */
function titleOf(fields: Field[]): string {
  const field = fields.find(({ tag }) => tag === '200');
  const title = first(field, 'a');
  if (title === '') return '';
  const volume = volumeOf(first(field, 'h'));
  const part = first(field, 'i');
  return title + (volume && ` - ${volume}`) + (part && ` : ${part}`);
}

function isAuthor({ tag, subfields }: Field): boolean {
  const roles = subfields.filter(({ code }) => code === '4');
  if (roles.some(({ value }) => value === AUTHOR_ROLE)) return /^70[012]$/.test(tag);
  return roles.length === 0 && /^70[01]$/.test(tag); // 702 is for the other contributors
}

function authorsOf(fields: Field[]): string {
  const names = fields
    .filter(isAuthor)
    .map((field) => `${first(field, 'b')} ${first(field, 'a')}`.trim());
  return names.filter((name) => name !== '').join(', ');
}

function coverUrlOf(ark: string): string {
  return `https://catalogue.bnf.fr/couverture?&appName=NE&idArk=${ark}&couverture=1`;
}

/** True only when the catalogue really answered that it has nothing. */
function saysNone(xml: string): boolean {
  if (/<(\w+:)?diagnostics?\b/.test(xml)) return false; // the search itself failed
  return /<(\w+:)?numberOfRecords>\s*0\s*</.test(xml);
}

/**
 * Null when the answer cannot be read. The genre stays empty: few records have subjects, and
 * those of children's books say "Romans".
 */
function parseRecords(xml: string): BnfLookup | null {
  const records = [...xml.matchAll(/<mxc:record\b([^>]*)>(.*?)<\/mxc:record>/gs)];
  for (const [, attributes = '', content = ''] of records) {
    const fields = fieldsOf(content);
    const title = titleOf(fields);
    if (title === '') continue;
    const ark = /\bid="(ark:\/12148\/\w+)"/.exec(attributes)?.[1];
    return {
      status: 'found',
      title,
      author: authorsOf(fields),
      genre: null,
      pages: pagesOf(first(fields.find(({ tag }) => tag === '215'), 'a')),
      ...(ark !== undefined && { coverUrl: coverUrlOf(ark) }),
    };
  }
  return records.length > 0 || saysNone(xml) ? { status: 'notFound' } : null;
}

/** The catalogue of the French national library. Never rejects. */
export async function lookupBnf(isbn: string): Promise<BnfLookup> {
  const query = encodeURIComponent(`bib.isbn adj "${isbn}"`);
  const url = `https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&recordSchema=unimarcXchange&query=${query}`;
  const found = await request(url, async (response) => parseRecords(await response.text()), {
    timeoutMs: BNF_TIMEOUT_MS,
  });
  return found ?? { status: 'unavailable' };
}

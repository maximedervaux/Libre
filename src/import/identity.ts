import { words } from './values';

/** The same for « Camus Albert » and « Albert Camus », whatever the accents and the punctuation. */
export function bookKey(title: string, author: string): string {
  return `${words(title) || title}|${words(author).split(' ').sort().join(' ')}`;
}

/** 53 bits (cyrb53): among thousands of books, two never share it in practice. */
function fingerprint(text: string): number {
  let high = 0xdeadbeef;
  let low = 0x41c6ce57;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    high = Math.imul(high ^ code, 2654435761);
    low = Math.imul(low ^ code, 1597334677);
  }
  high = Math.imul(high ^ (high >>> 16), 2246822507) ^ Math.imul(low ^ (low >>> 13), 3266489909);
  low = Math.imul(low ^ (low >>> 16), 2246822507) ^ Math.imul(high ^ (high >>> 13), 3266489909);
  return 4294967296 * (2097151 & low) + (high >>> 0);
}

/**
 * For a book without ISBN: always the same id, so that importing the file again finds it, even
 * renamed since. Never change this: the ids are in the databases and in the backups.
 */
export function importedId(title: string, author: string): string {
  return `local-${fingerprint(bookKey(title, author)).toString(36)}-import`;
}

/** Lowercase, without accents, with a straight apostrophe: for comparing and searching. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/’/g, "'");
}

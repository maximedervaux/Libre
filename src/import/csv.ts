const SEPARATORS = [',', ';', '\t'];

/** The one that cuts the first line, its quoted parts left out, into the most fields. */
export function findSeparator(text: string): string {
  const [header = ''] = text.replace(/"[^"]*"/g, '').trimStart().split(/[\r\n]/, 1);
  const count = (separator: string) => header.split(separator).length;
  return SEPARATORS.reduce((best, separator) => (count(separator) > count(best) ? separator : best));
}

/** The quoted field opened just before `from`, or null when nothing closes it. */
function readQuoted(text: string, from: number): { value: string; end: number } | null {
  let value = '';
  for (let start = from; ; ) {
    const quote = text.indexOf('"', start);
    if (quote === -1) return null;
    value += text.slice(start, quote);
    if (text[quote + 1] !== '"') return { value, end: quote + 1 };
    value += '"';
    start = quote + 2;
  }
}

/**
 * Rows of fields, empty lines left out. A quoted field can hold separators, doubled quotes and new
 * lines. A quote that nothing closes is an ordinary character: it spoils its row, not the rest.
 */
export function parseCsv(text: string, separator = findSeparator(text)): string[][] {
  const rows: string[][] = [];
  const plain = new RegExp(`[${separator}\\r\\n]`, 'g');
  let row: string[] = [];
  const endRow = () => {
    if (row.some((field) => field.trim() !== '')) rows.push(row);
    row = [];
  };
  for (let index = 0; index < text.length; ) {
    const quoted = text[index] === '"' ? readQuoted(text, index + 1) : null;
    const rest = quoted?.end ?? index;
    plain.lastIndex = rest;
    const end = plain.exec(text)?.index ?? text.length;
    row.push((quoted?.value ?? '') + text.slice(rest, end));
    if (text[end] !== separator) endRow();
    index = end + (text.startsWith('\r\n', end) ? 2 : 1);
  }
  endRow();
  return rows;
}

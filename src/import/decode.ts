/** 0x80 to 0x9F in Windows-1252; the other bytes are the same as in Unicode. */
const WINDOWS_1252 =
  '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009DžŸ';

const CHUNK = 4096;

/** One string per few thousand characters: joining millions of them one by one is slow. */
function createWriter() {
  const parts: string[] = [];
  let units: number[] = [];
  const flush = () => {
    parts.push(String.fromCharCode(...units));
    units = [];
  };
  return {
    add(code: number) {
      if (code > 0xffff) units.push(0xd800 + ((code - 0x10000) >> 10), 0xdc00 + ((code - 0x10000) & 0x3ff));
      else units.push(code);
      if (units.length >= CHUNK) flush();
    },
    end() {
      flush();
      return parts.join('');
    },
  };
}

/** The accented or longer character starting at `index`, or null when these bytes are not UTF-8. */
function readUtf8(bytes: Uint8Array, index: number): { code: number; length: number } | null {
  const first = bytes[index] ?? 0;
  const length = first >= 0xf0 ? 4 : first >= 0xe0 ? 3 : 2;
  if (first < 0xc2 || first > 0xf4) return null;
  let code = first & (0x7f >> length);
  for (let next = 1; next < length; next++) {
    const byte = bytes[index + next] ?? 0;
    if ((byte & 0xc0) !== 0x80) return null;
    code = (code << 6) | (byte & 0x3f);
  }
  const smallest = length === 4 ? 0x10000 : length === 3 ? 0x800 : 0x80;
  if (code < smallest || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return null;
  return { code, length };
}

function decodeWindows1252(bytes: Uint8Array): string {
  const writer = createWriter();
  for (const byte of bytes) {
    writer.add(byte >= 0x80 && byte < 0xa0 ? WINDOWS_1252.charCodeAt(byte - 0x80) : byte);
  }
  return writer.end();
}

/**
 * UTF-8, otherwise the Windows-1252 that Babelio writes: no file says which one it is. One damaged
 * character does not turn a UTF-8 file into the other: the most frequent kind decides.
 */
export function decodeText(bytes: Uint8Array): string {
  const marked = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  const writer = createWriter();
  let accents = 0;
  let damaged = 0;
  for (let index = marked ? 3 : 0; index < bytes.length; ) {
    const byte = bytes[index] ?? 0;
    if (byte < 0x80) { // nearly all of them: no object for each
      writer.add(byte);
      index++;
      continue;
    }
    const character = readUtf8(bytes, index);
    if (character === null) damaged++;
    else accents++;
    writer.add(character?.code ?? 0xfffd);
    index += character?.length ?? 1;
  }
  return marked || damaged <= accents ? writer.end() : decodeWindows1252(bytes);
}

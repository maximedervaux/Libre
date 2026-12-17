function isIsbn13(digits: string): boolean {
  if (!/^97[89]\d{10}$/.test(digits)) return false;
  return checkDigit13(digits.slice(0, 12)) === digits.slice(12);
}

function checkDigit13(first12: string): string {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3);
  return String((10 - (sum % 10)) % 10);
}

function isIsbn10(code: string): boolean {
  if (!/^\d{9}[\dX]$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) sum += (code[i] === 'X' ? 10 : Number(code[i])) * (10 - i);
  return sum % 11 === 0;
}

/** Returns the ISBN-13 without hyphens, or null if the code is not a valid ISBN. */
export function normalizeIsbn(input: string): string | null {
  const code = input.replace(/[\s-]/g, '').toUpperCase();
  if (code.length === 13) return isIsbn13(code) ? code : null;
  if (!isIsbn10(code)) return null;
  const first12 = `978${code.slice(0, 9)}`;
  return first12 + checkDigit13(first12);
}

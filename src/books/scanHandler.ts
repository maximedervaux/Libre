import { normalizeIsbn } from './isbn';

/** The camera reports the same barcode many times a second: only the first ISBN goes through. */
export function createScanHandler(onIsbn: (isbn: string) => void): (data: string) => void {
  let done = false;
  return (data) => {
    if (done) return;
    const isbn = normalizeIsbn(data);
    if (isbn === null) return;
    done = true;
    onIsbn(isbn);
  };
}

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lookupBnf } from './bnf';

const isbn = '9782017080114';
const read = (name: string) => readFileSync(join(__dirname, '../test/bnf', `${name}.xml`), 'utf8');
const reply = (body: string, ok = true) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok, text: async () => body } as Response);
const coverOf = (ark: string) =>
  `https://catalogue.bnf.fr/couverture?&appName=NE&idArk=ark:/12148/${ark}&couverture=1`;
const asterixWith = (title: string) => read('asterix').replace('Astérix le Gaulois', title);
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

test('livre trouvé, sans le traducteur ; seul l’ISBN est envoyé', async () => {
  const fetch = reply(read('redRising'));
  expect(await lookupBnf(isbn)).toEqual({
    status: 'found', title: 'Red rising', author: 'Pierce Brown', genre: null, pages: 601,
    coverUrl: coverOf('cb45651350v'),
  });
  expect(fetch).toHaveBeenCalledTimes(1);
  const url = new URL(fetch.mock.calls[0]![0] as string);
  expect(url.origin + url.pathname).toBe('https://catalogue.bnf.fr/api/SRU');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    version: '1.2', operation: 'searchRetrieve', recordSchema: 'unimarcXchange', query: `bib.isbn adj "${isbn}"`,
  });
});

test.each([
  ['troneDeFer', 'Le trône de fer - tome 1', 'George R. R. Martin', 785],
  ['onePiece67', 'One Piece - tome 67 : Cool fight', 'Eiichirō Oda', 240],
  ['madeleines', 'Madeleines & crèmes brûlées', 'Emmanuel Renault', null],
  ['asterix', 'Astérix le Gaulois', 'Albert Uderzo, René Goscinny', 48],
])('notice réelle %s', async (file, title, author, pages) => {
  reply(read(file));
  expect(await lookupBnf(isbn)).toMatchObject({ status: 'found', title, author, pages });
});

test.each([
  ['Tome I', 'tome I'], ['II', 'tome II'], ['[Livre 1]', 'livre 1'], ['Tomes 10 à 11', 'tomes 10 à 11'],
  ['1re partie', '1re partie'], ['Vol. 2', 'vol. 2'],
])('tome écrit « %s »', async (written, shown) => {
  reply(read('troneDeFer').replace('<mxc:subfield code="h">1<', `<mxc:subfield code="h">${written}<`));
  expect(await lookupBnf(isbn)).toMatchObject({ title: `Le trône de fer - ${shown}` });
});

test.each([
  ['&#136;Une &#137;aventure', 'Une aventure'],
  ['\u0098Les \u009cmisérables', 'Les misérables'],
  ['L&apos;&#xE9;t&#233; &amp;lt; &lt;3', "L'été &lt; <3"],
  ['Le  titre\n :', 'Le titre'],
  ['Danse de la joie !', 'Danse de la joie !'],
  ['S.O.S.', 'S.O.S.'],
  ['A &#99999999; &inconnu; B', 'A &inconnu; B'],
])('titre « %s »', async (written, shown) => {
  reply(asterixWith(written));
  expect(await lookupBnf(isbn)).toMatchObject({ title: shown });
});

test('sans auteur : le traducteur ne le remplace pas', async () => {
  reply(read('redRising').replace('>070<', '>340<'));
  expect(await lookupBnf(isbn)).toMatchObject({ status: 'found', title: 'Red rising', author: '' });
});

test('auteur principal sans rôle indiqué, et auteur connu sous un seul nom', async () => {
  reply(read('asterix')
    .replace('<mxc:subfield code="4">070</mxc:subfield>', '')
    .replace('<mxc:subfield code="b">René</mxc:subfield>', ''));
  expect(await lookupBnf(isbn)).toMatchObject({ author: 'Albert Uderzo, Goscinny' });
});

test('identifiant de notice inattendu : le livre, sans adresse de couverture', async () => {
  reply(read('redRising').replaceAll('ark:/12148/cb45651350v', 'ark:/12148/x&amp;y=1'));
  expect(await lookupBnf(isbn)).toEqual({ status: 'found', title: 'Red rising', author: 'Pierce Brown', genre: null, pages: 601 });
});

test.each([
  ['aucun résultat', read('empty')],
  ['aucun résultat, autre préfixe', '<zs:numberOfRecords>0</zs:numberOfRecords>'],
  ['aucun résultat, sans préfixe', '<numberOfRecords> 0 </numberOfRecords>'],
  ['notice complète sans titre', asterixWith(' ')],
])('introuvable : %s', async (_name, body) => {
  reply(body);
  expect(await lookupBnf(isbn)).toEqual({ status: 'notFound' });
});

const diagnostic = `<srw:diagnostics><sd:diagnostic>
<sd:uri>info:srw/diagnostic/1/10</sd:uri><sd:message>Query syntax error</sd:message>
</sd:diagnostic></srw:diagnostics>`;
test.each([
  ['vide', ''],
  ['page HTML', '<html><body>Maintenance</body></html>'],
  ['réponse coupée', read('redRising').slice(0, 900)],
  ['erreur SRU', `<srw:searchRetrieveResponse>${diagnostic}</srw:searchRetrieveResponse>`],
  ['erreur SRU avec un compte à zéro', read('empty').replace('<srw:records/>', diagnostic)],
])('la BnF n’a pas dit non : %s', async (_name, body) => {
  reply(body);
  expect(await lookupBnf(isbn)).toEqual({ status: 'unavailable' });
});

test('erreur du serveur ou hors ligne', async () => {
  reply('', false);
  expect(await lookupBnf(isbn)).toEqual({ status: 'unavailable' });
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
  expect(await lookupBnf(isbn)).toEqual({ status: 'unavailable' });
});

test('abandonne après 20 secondes, même si la réponse a commencé', async () => {
  jest.useFakeTimers();
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => ({
    ok: true,
    text: () => new Promise((_resolve, reject) =>
      init!.signal!.addEventListener('abort', () => reject(new Error('abort')))),
  }) as Response);
  const result = lookupBnf(isbn);
  const ended = jest.fn();
  void result.then(ended);
  await jest.advanceTimersByTimeAsync(19_999);
  expect(ended).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(await result).toEqual({ status: 'unavailable' });
});

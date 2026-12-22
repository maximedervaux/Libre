import { saveToFolder, writeToCache } from './exportFile';

/** Path to content; a folder has null. */
const mockDisk = new Map<string, string | null>();
const mockPick = jest.fn<Promise<unknown>, []>();
let mockWriteFails = false;
let mockDeleteFails = false;

jest.mock('expo-file-system', () => {
  class Entry {
    uri: string;
    constructor(...parts: (string | Entry)[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
    }
    get name() {
      return this.uri.split('/').at(-1);
    }
    get size() {
      return mockDisk.get(this.uri)?.length ?? 0;
    }
    delete() {
      if (mockDeleteFails) throw new Error('locked');
      for (const uri of mockDisk.keys()) if (uri.startsWith(this.uri)) mockDisk.delete(uri);
    }
  }
  class File extends Entry {
    async write(text: string) {
      if (mockWriteFails) throw new Error('full');
      mockDisk.set(this.uri, text);
    }
  }
  class Directory extends Entry {
    static pickDirectoryAsync = () => mockPick();
    create() {
      mockDisk.set(this.uri, null);
    }
    list() {
      return [...mockDisk.keys()]
        .filter((uri) => uri.startsWith(`${this.uri}/`) && mockDisk.get(uri) === null)
        .map((uri) => new Directory(uri));
    }
    /** Like Android: another name when this one is taken. */
    createFile(name: string) {
      const file = new File(this, mockDisk.has(`${this.uri}/${name}`) ? `(1) ${name}` : name);
      mockDisk.set(file.uri, '');
      return file;
    }
  }
  return { Directory, File, Paths: { cache: 'cache' } };
});

const { Directory } = jest.requireMock<{ Directory: new (uri: string) => object }>('expo-file-system');
const now = new Date('2026-12-17T10:00:00Z');
const name = 'libre-2026-12-17.json';
const files = () => [...mockDisk].filter(([, text]) => text !== null);

beforeEach(() => {
  mockDisk.clear();
  mockWriteFails = false;
  mockDeleteFails = false;
  mockPick.mockReset().mockResolvedValue(new Directory('docs'));
});

test('deux exports du même jour ont le même nom, chacun dans son dossier', async () => {
  const first = await writeToCache('a', name, now);
  const second = await writeToCache('b', name, new Date(now.getTime() + 1));
  expect([first.name, second.name]).toEqual([name, name]);
  expect(files().map(([, text]) => text)).toEqual(['a', 'b']);
});
test('les exports de plus d’un jour sont effacés', async () => {
  await writeToCache('a', name, now);
  await writeToCache('b', name, new Date('2026-12-18T10:00:01Z'));
  expect(files().map(([, text]) => text)).toEqual(['b']);
});
test('un ancien export impossible à effacer n’empêche pas le nouveau', async () => {
  await writeToCache('a', name, now);
  mockDeleteFails = true;
  await writeToCache('b', name, new Date('2026-12-18T10:00:01Z'));
  expect(files().map(([, text]) => text)).toEqual(['a', 'b']);
});

const read = () => Promise.resolve('données');
test('enregistre dans le dossier choisi, sans toucher au fichier du même nom', async () => {
  mockDisk.set(`docs/${name}`, 'ancien');
  expect(await saveToFolder(read, name)).toBe(true);
  expect(files()).toEqual([[`docs/${name}`, 'ancien'], [`docs/(1) ${name}`, 'données']]);
});
test('choix du dossier annulé : rien n’est écrit', async () => {
  mockPick.mockRejectedValue(Object.assign(new Error(), { code: 'ERR_PICKER_CANCELLED' }));
  expect(await saveToFolder(read, name)).toBe(false);
  expect(files()).toEqual([]);
});
test('une autre erreur du sélecteur est signalée', async () => {
  mockPick.mockRejectedValue(new Error('no activity'));
  await expect(saveToFolder(read, name)).rejects.toThrow('no activity');
});
test('écriture en échec : signalée, sans laisser de fichier vide', async () => {
  mockWriteFails = true;
  await expect(saveToFolder(read, name)).rejects.toThrow('full');
  expect(files()).toEqual([]);
});

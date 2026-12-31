/** An in-memory stand-in for the parts of `expo-file-system` that the covers use. */

/** Uri of each file to its content; folders are implied by the files. */
export const disk = new Map<string, string>();
export const folders = new Set<string>();

type Parent = Directory | string;

function join(parent: Parent, name?: string): string {
  const base = typeof parent === 'string' ? parent : parent.uri;
  return name === undefined ? base : `${base}/${name}`;
}

export class Directory {
  uri: string;
  constructor(parent: Parent, name?: string) {
    this.uri = join(parent, name);
  }
  get exists() {
    return folders.has(this.uri);
  }
  create() {
    folders.add(this.uri);
  }
  delete() {
    folders.delete(this.uri);
    for (const uri of [...disk.keys()]) if (uri.startsWith(`${this.uri}/`)) disk.delete(uri);
  }
  list() {
    return [...disk.keys()]
      .filter((uri) => uri.startsWith(`${this.uri}/`) && !uri.slice(this.uri.length + 1).includes('/'))
      .map((uri) => new File(uri));
  }
}

export class File {
  uri: string;
  constructor(parent: Parent, name?: string) {
    this.uri = join(parent, name);
  }
  get name() {
    return this.uri.split('/').at(-1) ?? '';
  }
  get exists() {
    return disk.has(this.uri);
  }
  delete() {
    if (!disk.delete(this.uri)) throw new Error('missing');
  }
  write(text: string, _options?: { encoding?: 'utf8' | 'base64' }) {
    // The stand-in keeps the text as given: a base64 write reads back unchanged with `base64()`.
    disk.set(this.uri, text);
  }
  writeSync(text: string) {
    disk.set(this.uri, text);
  }
  textSync() {
    const content = disk.get(this.uri);
    if (content === undefined) throw new Error('missing');
    return content;
  }
  async base64() {
    const content = disk.get(this.uri);
    if (content === undefined) throw new Error('missing');
    return content;
  }
  async move(destination: File, _options?: { overwrite?: boolean }) {
    const content = disk.get(this.uri);
    if (content === undefined) throw new Error('missing');
    disk.delete(this.uri);
    disk.set(destination.uri, content);
    this.uri = destination.uri;
  }
  static downloadFileAsync = jest.fn(async (_url: string, file: File) => {
    disk.set(file.uri, 'downloaded');
  });
}

export const Paths = { document: new Directory('file:///document'), cache: new Directory('file:///cache') };

export function resetDisk() {
  disk.clear();
  folders.clear();
  File.downloadFileAsync.mockClear();
}

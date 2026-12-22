import { createLoader } from './useQuery';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: jest.fn() }));

function deferred() {
  let resolve: (value: string) => void = () => {};
  const promise = new Promise<string>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** Lets every settled promise be delivered. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

describe('createLoader', () => {
  const deliver = jest.fn();
  beforeEach(() => deliver.mockClear());

  it('delivers the data', async () => {
    createLoader<string>(deliver).start(() => Promise.resolve('a'));
    await settle();
    expect(deliver.mock.calls).toEqual([[{ data: 'a' }]]);
  });

  it('ignores an answer that arrives after a more recent one', async () => {
    const loader = createLoader<string>(deliver);
    const slow = deferred();
    const load = jest.fn(() => Promise.resolve('new')).mockReturnValueOnce(slow.promise);
    loader.start(load);
    loader.reload();
    await settle();
    slow.resolve('old');
    await settle();
    expect(deliver.mock.calls).toEqual([[{ data: 'new' }]]);
  });

  it('delivers nothing once stopped, even after a new start', async () => {
    const loader = createLoader<string>(deliver);
    const slow = deferred();
    loader.start(() => slow.promise);
    loader.stop();
    loader.start(() => new Promise(() => {}));
    slow.resolve('old');
    await settle();
    expect(deliver).not.toHaveBeenCalled();
  });

  it('does not load while stopped', () => {
    const loader = createLoader<string>(deliver);
    const load = jest.fn(() => Promise.resolve('a'));
    loader.reload();
    loader.start(load);
    loader.stop();
    loader.reload();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('delivers a failure instead of rejecting', async () => {
    const error = new Error('disk');
    createLoader<string>(deliver).start(() => Promise.reject(error));
    await settle();
    expect(deliver.mock.calls).toEqual([[{ failure: { error } }]]);
  });

  it('reads what is asked now once a change ends, not what was asked when it began', async () => {
    const loader = createLoader<string>(deliver);
    const write = deferred();
    loader.start(() => Promise.resolve('Roman'));
    const change = loader.change(async () => void (await write.promise));
    loader.stop();
    loader.start(() => Promise.resolve('Essai'));
    write.resolve('');
    await change;
    await settle();
    expect(deliver.mock.calls).toEqual([[{ data: 'Essai' }]]);
  });

  it('ignores a read that a change overtakes, and reads once after the last change', async () => {
    const loader = createLoader<string>(deliver);
    const [slow, first, second] = [deferred(), deferred(), deferred()];
    const load = jest.fn(() => Promise.resolve('new')).mockReturnValueOnce(slow.promise);
    loader.start(load);
    const changes = [first, second].map((write) =>
      loader.change(async () => void (await write.promise)),
    );
    slow.resolve('old');
    first.resolve('');
    await settle();
    expect(deliver).not.toHaveBeenCalled();
    second.resolve('');
    await Promise.all(changes);
    await settle();
    expect(deliver.mock.calls).toEqual([[{ data: 'new' }]]);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('reads again after a change that failed, and lets the caller know', async () => {
    const loader = createLoader<string>(deliver);
    const load = jest.fn(() => Promise.resolve('a'));
    loader.start(load);
    await expect(loader.change(() => Promise.reject(new Error('disk')))).rejects.toThrow('disk');
    expect(load).toHaveBeenCalledTimes(2);
  });
});

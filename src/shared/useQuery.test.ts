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

describe('createLoader', () => {
  const deliver = jest.fn();
  beforeEach(() => deliver.mockClear());

  it('delivers the data', async () => {
    const loader = createLoader<string>(deliver);
    loader.start();
    await loader.run(() => Promise.resolve('a'));
    expect(deliver.mock.calls).toEqual([[{ data: 'a' }]]);
  });

  it('ignores an answer that arrives after a more recent one', async () => {
    const loader = createLoader<string>(deliver);
    const slow = deferred();
    loader.start();
    const first = loader.run(() => slow.promise);
    await loader.run(() => Promise.resolve('new'));
    slow.resolve('old');
    await first;
    expect(deliver.mock.calls).toEqual([[{ data: 'new' }]]);
  });

  it('delivers nothing once stopped, even after a new start', async () => {
    const loader = createLoader<string>(deliver);
    const slow = deferred();
    loader.start();
    const pending = loader.run(() => slow.promise);
    loader.stop();
    loader.start();
    slow.resolve('old');
    await pending;
    expect(deliver).not.toHaveBeenCalled();
  });

  it('does not load while stopped', async () => {
    const loader = createLoader<string>(deliver);
    const load = jest.fn(() => Promise.resolve('a'));
    await loader.run(load);
    expect(load).not.toHaveBeenCalled();
  });

  it('delivers a failure instead of rejecting', async () => {
    const loader = createLoader<string>(deliver);
    const error = new Error('disk');
    loader.start();
    await loader.run(() => Promise.reject(error));
    expect(deliver.mock.calls).toEqual([[{ failure: { error } }]]);
  });
});

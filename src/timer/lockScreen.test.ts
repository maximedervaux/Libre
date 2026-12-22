import type * as LockScreen from './lockScreen';

const session = { title: 'Dune', startedAtMs: 1_000, elapsedMs: 500, running: true };

/** The module is looked up once, on import: each test loads its own copy. */
function load(native?: object): typeof LockScreen {
  jest.resetModules();
  if (native) {
    jest.doMock('expo', () => ({
      requireOptionalNativeModule: (name: string) => (name === 'ReadingNotification' ? native : null),
    }));
  } else {
    jest.dontMock('expo');
  }
  return jest.requireActual<typeof LockScreen>('./lockScreen');
}

test('sans le module natif (Expo Go, iPhone), rien ne se passe et rien ne casse', async () => {
  const lockScreen = load();
  expect(() => {
    lockScreen.showLockScreen(session);
    lockScreen.hideLockScreen();
    lockScreen.onLockScreenAction(() => undefined)();
    lockScreen.showOverLock(true);
    lockScreen.onLockChange(() => undefined)();
  }).not.toThrow();
  expect(lockScreen.takeLockScreenActions()).toEqual([]);
  await expect(lockScreen.requestLockScreenPermission()).resolves.toBe(false);
  await expect(lockScreen.unlockPhone()).resolves.toBe(false);
});

test('avec le module natif, chaque appel lui est transmis', async () => {
  const actions = [{ action: 'pause', at: 2_000 }];
  const remove = jest.fn();
  const native = {
    show: jest.fn(),
    hide: jest.fn(),
    takePendingActions: () => actions,
    requestPermission: async () => true,
    addListener: jest.fn(() => ({ remove })),
  };
  const lockScreen = load(native);

  lockScreen.showLockScreen(session);
  expect(native.show).toHaveBeenCalledWith(session);
  lockScreen.hideLockScreen();
  expect(native.hide).toHaveBeenCalledTimes(1);
  expect(lockScreen.takeLockScreenActions()).toBe(actions);
  await expect(lockScreen.requestLockScreenPermission()).resolves.toBe(true);

  const listener = jest.fn();
  const stop = lockScreen.onLockScreenAction(listener);
  expect(native.addListener).toHaveBeenCalledWith('onAction', listener);
  expect(remove).not.toHaveBeenCalled();
  stop();
  expect(remove).toHaveBeenCalledTimes(1);
});

test('l’écran verrouillé : affichage, déverrouillage et changements passent par le module', async () => {
  let tell: (change: { locked: boolean }) => void = () => undefined;
  const remove = jest.fn();
  const native = {
    showOverLock: jest.fn(),
    unlock: async () => true,
    addListener: jest.fn((_: string, listener: typeof tell) => {
      tell = listener;
      return { remove };
    }),
  };
  const lockScreen = load(native);

  lockScreen.showOverLock(true);
  expect(native.showOverLock).toHaveBeenCalledWith(true);
  await expect(lockScreen.unlockPhone()).resolves.toBe(true);

  const seen: boolean[] = [];
  const stop = lockScreen.onLockChange((locked) => seen.push(locked));
  expect(native.addListener).toHaveBeenCalledWith('onLockChange', expect.any(Function));
  tell({ locked: true });
  tell({ locked: false });
  expect(seen).toEqual([true, false]);
  stop();
  expect(remove).toHaveBeenCalledTimes(1);
});

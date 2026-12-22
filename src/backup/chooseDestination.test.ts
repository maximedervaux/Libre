import { Alert, type AlertButton, type AlertOptions, Platform } from 'react-native';
import { chooseDestination } from './chooseDestination';

const system = Platform.OS;
const setSystem = (os: typeof Platform.OS) => Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

/** Opens the question on Android, and gives what it shows. */
function ask() {
  setSystem('android');
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const answer = chooseDestination();
  const [, , buttons, options] = alert.mock.calls[0] as [string, string, AlertButton[], AlertOptions];
  const press = (label: string) => {
    buttons.find(({ text }) => text === label)!.onPress!();
  };
  return { answer, press, options };
}

afterEach(() => {
  setSystem(system);
  jest.restoreAllMocks();
});

test('sur iPhone, la feuille de partage s’ouvre sans question', async () => {
  setSystem('ios');
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  await expect(chooseDestination()).resolves.toBe('app');
  expect(alert).not.toHaveBeenCalled();
});

test.each([['Téléphone', 'phone'], ['Autre app', 'app'], ['Annuler', null]])(
  'sur Android, « %s » donne %s',
  async (label, expected) => {
    const { answer, press } = ask();
    press(label);
    await expect(answer).resolves.toBe(expected);
  },
);

test('sur Android, fermer la question sans répondre ne bloque pas la suite', async () => {
  const { answer, options } = ask();
  options.onDismiss!();
  await expect(answer).resolves.toBeNull();
});

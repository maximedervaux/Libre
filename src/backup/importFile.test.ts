import { Alert } from 'react-native';
import { pickBackup } from './importFile';

const mockPick = jest.fn<Promise<unknown>, []>();
jest.mock('expo-file-system', () => ({ File: { pickFileAsync: () => mockPick() } }));

const unreadable = [
  'Ce fichier n’a pas pu être lu.',
  'Il est peut-être trop lourd pour ce téléphone. Gardez-le : vos données n’ont pas changé.',
];
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const text = jest.fn<Promise<string>, []>();
const pick = (size: number) => mockPick.mockResolvedValue({ canceled: false, result: { size, text } });

beforeEach(() => {
  alert.mockClear();
  text.mockReset();
});
afterAll(() => jest.restoreAllMocks());

test('un fichier que le téléphone ne peut pas lire n’est pas dit invalide', async () => {
  pick(100);
  text.mockRejectedValue(new Error('out of memory'));
  expect(await pickBackup()).toBeNull();
  expect(alert.mock.calls).toEqual([unreadable]);
});

test('un fichier de plus de 60 Mo non plus, et il n’est pas lu', async () => {
  pick(60_000_001);
  expect(await pickBackup()).toBeNull();
  expect(alert.mock.calls).toEqual([unreadable]);
  expect(text).not.toHaveBeenCalled();
});

test.each(['', 'pas du JSON', '{"app":"autre"}'])('un fichier lu qui n’est pas une sauvegarde (%j) est dit invalide', async (content) => {
  pick(100);
  text.mockResolvedValue(content);
  expect(await pickBackup()).toBeNull();
  expect(alert.mock.calls).toEqual([['Ce fichier n’est pas une sauvegarde Libre valide.']]);
});

test('une sauvegarde de 60 Mo tout juste est lue', async () => {
  pick(60_000_000);
  text.mockResolvedValue('{"app":"libre","version":4,"exportedAt":"2026-12-17T10:00:00.000Z","books":[]}');
  expect(await pickBackup()).toMatchObject({ app: 'libre', books: [] });
  expect(alert).not.toHaveBeenCalled();
});

test('choix annulé : rien n’est dit', async () => {
  mockPick.mockResolvedValue({ canceled: true, result: null });
  expect(await pickBackup()).toBeNull();
  expect(alert).not.toHaveBeenCalled();
});

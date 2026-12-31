import { File, resetDisk } from '../test/memoryFileSystem';
import { readLastError, recordCrashes, saveError } from './lastError';

jest.mock('expo-file-system', () => jest.requireActual<object>('../test/memoryFileSystem'));
jest.mock('../shared/appVersion', () => ({ APP: { version: '1.5.0', os: 'android' } }));

const now = new Date('2026-12-31T10:00:00Z');

beforeEach(resetDisk);
afterEach(() => jest.restoreAllMocks());

test('sans erreur, rien à joindre', () => {
  expect(readLastError()).toBeNull();
});

test('seule la dernière erreur est gardée, avec sa date et sa version', () => {
  saveError('première', now);
  saveError('seconde', now);
  expect(readLastError()).toBe('2026-12-31T10:00:00.000Z, Libre 1.5.0\nseconde');
});

test('disque plein : l’erreur d’origine n’est pas remplacée par une autre', () => {
  jest.spyOn(File.prototype, 'writeSync').mockImplementation(() => {
    throw new Error('disque plein');
  });
  expect(() => saveError('a', now)).not.toThrow();
});

test('un plantage est enregistré, puis suit son cours', () => {
  const original = ErrorUtils.getGlobalHandler();
  const previous = jest.fn();
  ErrorUtils.setGlobalHandler(previous);
  try {
    recordCrashes();
    const error = new Error('plantage');
    ErrorUtils.getGlobalHandler()(error, true);
    expect(readLastError()).toContain('plantage');
    expect(previous).toHaveBeenCalledWith(error, true);
  } finally {
    ErrorUtils.setGlobalHandler(original);
  }
});

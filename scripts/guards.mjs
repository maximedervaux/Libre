// Rules of the project that ESLint does not see. Pure functions: check.mjs runs them on the repo.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Only the ISBN leaves the phone, and only to these hosts (docs/spec.md, « Principes »). */
export const ALLOWED_HOSTS = ['openlibrary.org', 'covers.openlibrary.org', 'catalogue.bnf.fr'];

/** A new dependency is a decision: add it here in the same commit, with the reason in its body. */
export const ALLOWED_DEPENDENCIES = [
  '@expo/vector-icons', '@react-native-community/datetimepicker', 'expo', 'expo-camera',
  'expo-constants', 'expo-dev-client', 'expo-file-system', 'expo-font', 'expo-image-manipulator',
  'expo-linking', 'expo-router', 'expo-sharing', 'expo-sqlite', 'react', 'react-dom', 'react-native',
  'react-native-gesture-handler', 'react-native-reanimated', 'react-native-reorderable-list',
  'react-native-safe-area-context', 'react-native-screens', 'react-native-worklets',
];

/** Tools only: nothing here may be imported by the app. */
export const ALLOWED_DEV_DEPENDENCIES = [
  '@types/jest', '@types/node', '@types/react', 'eslint', 'eslint-config-expo', 'jest', 'jest-expo',
  'typescript', 'typescript-eslint',
];

const SOURCE = /\.(?:[cm]?[jt]sx?|kt|java|swift)$/;
const TRANSACTION_FILE = 'src/shared/transaction.ts';
const isTest = (path) => path.startsWith('src/test/') || /\.test\.[jt]sx?$/.test(path);

const BANNED = [
  { pattern: /eslint-disable/, message: 'eslint-disable interdit : corriger la cause' },
  { pattern: /@ts-(ignore|nocheck)/, message: '@ts-ignore et @ts-nocheck interdits' },
];
const PARTIAL_TEST =
  /\b(?:test|it|describe)(?:\.\w+)*\.(?:only|skip|todo|failing)\b|(?<![.\w])(?:xit|xtest|xdescribe|fit|fdescribe)(?:\.\w+)*\(/;

/** @returns {string[]} one « path:line message » per broken rule */
export function checkFile(path, text) {
  const problems = [];
  text.split('\n').forEach((line, index) => {
    const report = (message) => problems.push(`${path}:${index + 1} ${message}`);
    for (const { pattern, message } of BANNED) if (pattern.test(line)) report(message);
    if (isTest(path)) {
      if (PARTIAL_TEST.test(line)) report('test isolé ou ignoré');
      return;
    }
    if (/^\s*(?:\/\/|\/?\*)/.test(line)) return; // a link in a comment
    for (const [, host] of line.matchAll(/(?:https?|wss?):\/\/([^/\s'"`?#]*)/gi)) {
      if (!ALLOWED_HOSTS.includes(host)) report(`adresse réseau non autorisée : ${host}`);
    }
    if (path !== TRANSACTION_FILE && /\.with(?:Exclusive)?TransactionAsync\s*\(/.test(line)) {
      report('transaction hors de inTransaction');
    }
  });
  return problems;
}

/** @returns {string[]} */
export function checkDependencies(names, allowed = ALLOWED_DEPENDENCIES) {
  return names
    .filter((name) => !allowed.includes(name))
    .map((name) => `package.json dépendance non approuvée : ${name}`);
}

/** Without it, Android copies the database and the photos to the Google account. @returns {string[]} */
export function checkAppConfig(config) {
  return config.expo.android.allowBackup === false
    ? []
    : ['app.json android.allowBackup doit rester false : rien ne quitte le téléphone'];
}

/** @returns {string[]} */
export function checkRepo(root) {
  const files = ['src', 'modules'].flatMap((folder) => {
    try {
      return readdirSync(join(root, folder), { recursive: true, withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT') return []; // `modules` only exists with native code
      throw error;
    }
  });
  const sources = files.filter((file) => file.isFile() && SOURCE.test(file.name));
  if (sources.length === 0) throw new Error('Aucun fichier à vérifier.');
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  return [
    ...sources.flatMap((file) => {
      const full = join(file.parentPath, file.name);
      return checkFile(relative(root, full).split(sep).join('/'), readFileSync(full, 'utf8'));
    }),
    ...checkDependencies(Object.keys({ ...manifest.dependencies, ...manifest.optionalDependencies })),
    ...checkDependencies(Object.keys(manifest.devDependencies), ALLOWED_DEV_DEPENDENCIES),
    ...checkAppConfig(JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'))),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkRepo(join(fileURLToPath(import.meta.url), '../..'));
  for (const problem of problems) console.error(problem);
  process.exitCode = problems.length === 0 ? 0 : 1;
}

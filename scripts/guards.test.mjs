import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkAppConfig, checkDependencies, checkFile } from './guards.mjs';

const count = (path, text) => checkFile(path, text).length;

test('adresse autorisée ou non', () => {
  assert.equal(count('src/a.ts', "get('https://openlibrary.org/api')"), 0);
  assert.equal(count('src/a.ts', "get('https://openlibrary.org.evil.com/api')"), 1);
  assert.equal(count('src/a.ts', 'get(`https://${host}/api`)'), 1);
  assert.equal(count('src/a.ts', "open('wss://example.com')"), 1);
  assert.equal(count('src/a.test.ts', "get('https://example.com')"), 0);
});

test('tests isolés ou ignorés', () => {
  for (const code of ["test.only('x')", "it.skip('x')", "test.only.each([1])", "describe.skip('x')", "xit('x')", "test.todo('x')"]) {
    assert.equal(count('src/a.test.ts', code), 1, code);
  }
  assert.equal(count('src/a.test.ts', "test.each([1])('x')"), 0);
  assert.equal(count('src/a.ts', 'list.skip(1); profit(2); fit(3)'), 0);
});

test('commentaires et code natif', () => {
  assert.equal(count('src/a.ts', '// voir https://docs.expo.dev/x'), 0);
  assert.equal(count('src/a.ts', "get('HTTPS://example.com')"), 1);
  assert.equal(count('modules/a/A.kt', 'URL("https://example.com")'), 1);
});

test('contournements du linter et des types', () => {
  assert.equal(count('src/a.ts', '// eslint-disable-next-line'), 1);
  assert.equal(count('src/a.ts', '// @ts-ignore'), 1);
});

test('transactions', () => {
  assert.equal(count('src/a.ts', 'db.withTransactionAsync(task)'), 1);
  assert.equal(count('src/a.ts', 'db.withExclusiveTransactionAsync(task)'), 1);
  assert.equal(count('src/shared/transaction.ts', 'db.withTransactionAsync(task)'), 0);
});

test('le numéro de ligne est donné', () => {
  assert.match(checkFile('src/a.ts', 'ok\n// @ts-ignore')[0], /^src\/a\.ts:2 /);
});

test('dépendances', () => {
  assert.deepEqual(checkDependencies(['expo', 'react']), []);
  assert.equal(checkDependencies(['expo', 'left-pad']).length, 1);
});

test('sauvegarde Google désactivée', () => {
  assert.deepEqual(checkAppConfig({ expo: { android: { allowBackup: false } } }), []);
  assert.equal(checkAppConfig({ expo: { android: {} } }).length, 1);
});

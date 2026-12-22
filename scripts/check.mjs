// `npm run check`: every check at the same time. One failure fails the whole, after all have run.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(import.meta.url), '../..');
const STEPS = {
  gardes: ['scripts/guards.mjs'],
  'tests des scripts': ['--test', 'scripts/guards.test.mjs', '.claude/hooks/no-bypass.test.mjs'],
  types: ['node_modules/typescript/bin/tsc', '--noEmit'],
  lint: ['node_modules/eslint/bin/eslint.js', '.', '--max-warnings', '0'],
  tests: ['node_modules/jest/bin/jest.js'],
};

function run([name, args]) {
  const start = Date.now();
  return new Promise((resolve) => {
    let output = '';
    const child = spawn(process.execPath, args, { cwd: root });
    const collect = (chunk) => (output += chunk);
    child.stdout.setEncoding('utf8').on('data', collect);
    child.stderr.setEncoding('utf8').on('data', collect);
    child.on('error', (error) => (output += error.message));
    child.on('close', (code) => {
      const passed = code === 0;
      const seconds = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`${passed ? 'OK   ' : 'ÉCHEC'} ${name} (${seconds} s)`);
      if (!passed) console.log(output);
      else if (name === 'tests') console.log(output.trim().split('\n').slice(-5).join('\n'));
      resolve(passed);
    });
  });
}

const results = await Promise.all(Object.entries(STEPS).map(run));
process.exitCode = results.every(Boolean) ? 0 : 1;

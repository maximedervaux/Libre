import assert from 'node:assert/strict';
import { test } from 'node:test';
import { refusal } from './no-bypass.mjs';

test('contournements refusés', () => {
  for (const command of [
    'git commit --no-verify -m "x"', 'git commit -nm "x"', 'npm test && git commit -n',
    'git commit -m "x" \\\n  --no-verify', 'git commit -m "x" `\n  --no-verify',
    'git commit "--no-verify"', 'git -c "core.hooksPath=/dev/null" commit',
    'git -c core.hooksPath=/dev/null commit', 'git config core.hooksPath x', 'cd a; git.exe commit -an',
    'git push --force', 'git push -f origin a', 'git push --force-with-lease', 'git push origin +a',
    'git push origin main', 'git push origin HEAD:main', 'git push origin HEAD:refs/heads/main',
    'gh pr merge 3 --merge', 'gh api -X PUT repos/a/b/pulls/3/merge',
  ]) assert.notEqual(refusal(command), null, command);
});

test('commandes normales acceptées', () => {
  for (const command of [
    'git commit -m "docs: --no-verify interdit"', 'git push -u origin v1.1', 'git commit -am x',
    'git add -A && git commit -m x', 'git commit -m "une option -n"', 'gh pr create --base main --fill',
    'grep -n foo a.ts', 'git log -n 3', 'git log --grep commit -n 3', 'git diff main',
    'git fetch origin main', 'grep -rn "no-verify" docs', 'git push origin feat/main-menu',
    "git commit -F - <<'EOF'\nl'app\ngit push --force\nEOF",
    "git commit -m @'\nl'app\ngit push --force\n'@",
  ]) assert.equal(refusal(command), null, command);
});

test('la suite d’un heredoc reste vérifiée', () => {
  assert.notEqual(refusal("cat <<'EOF'\nx\nEOF\ngit push --force"), null);
});

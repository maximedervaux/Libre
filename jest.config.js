// Midnight and daylight saving cases are written for Europe/Paris.
// Set here rather than as `TZ=… jest` in the npm script, which cmd.exe cannot run. On Windows TZ
// stays unset: the C runtime does not understand « Europe/Paris », and SQLite's 'localtime' would
// fall back to UTC in the workers. The system's own time zone must be Paris there.
if (process.platform !== 'win32') {
  process.env.TZ = 'Europe/Paris';
} else if (Intl.DateTimeFormat().resolvedOptions().timeZone !== 'Europe/Paris') {
  throw new Error('Tests: set Windows to the Paris time zone (UTC+01:00), or run them under WSL.');
}

module.exports = {
  preset: 'jest-expo',
  // The .mjs tests of scripts/ and .claude/ run with `node --test` (scripts/check.mjs).
  testPathIgnorePatterns: ['/node_modules/', '\\.mjs$', '<rootDir>/.worktrees/'],
  modulePathIgnorePatterns: ['<rootDir>/.worktrees/'],
};

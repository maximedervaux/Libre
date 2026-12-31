const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
const tseslint = require('typescript-eslint');

module.exports = defineConfig([
  { ignores: ['dist/**', '.expo/**', '.worktrees/**', 'site/js/*.min.js'] },
  expo,
  // No comment may turn a rule off: fix the cause.
  { linterOptions: { noInlineConfig: true } },
  // GSAP, loaded by its own file before this one.
  { files: ['site/js/livre.js'], languageOptions: { globals: { gsap: 'readonly', ScrollTrigger: 'readonly' } } },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/no-non-null-assertion': 'error',
      'max-lines': ['warn', 150],
    },
  },
  {
    files: ['src/test/**', '**/*.test.ts'],
    rules: {
      '@typescript-eslint/consistent-type-assertions': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/require-await': 'off',
      'max-lines': 'off',
    },
  },
]);

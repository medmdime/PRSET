// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ios/*', 'android/*', 'design/*', 'src/db/migrations/*', '.expo/*', 'Better-OpenCodeMCP/*'],
  },
  {
    rules: {
      // Tokens live in src/theme/tokens.ts. Hard-coded colours are a design-system violation.
      'no-restricted-syntax': [
        'warn',
        {
          selector: "Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
          message: 'Use a token from src/theme/tokens.ts instead of a hex colour (see docs/DESIGN.md).',
        },
      ],
    },
  },
  {
    files: ['src/theme/**', 'src/catalog/**', 'scripts/**'],
    rules: { 'no-restricted-syntax': 'off' },
  },
]);

// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ios/*', 'android/*', 'design/*', 'src/db/migrations/*', '.expo/*', 'Better-OpenCodeMCP/*', '.agents/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      // RevenueCat is quarantined to src/monetisation/support/** (T-091).
      'no-restricted-imports': [
        'warn',
        { paths: [{ name: 'react-native-purchases', message: 'Import RevenueCat only from src/monetisation/support/** (T-091).' }] },
      ],
    },
  },
  {
    files: ['src/monetisation/support/**'],
    rules: { 'no-restricted-imports': 'off' },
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
        {
          // Test ids live in src/testing/ids.ts so screens and end-to-end flows share one registry.
          selector:
            "JSXAttribute[name.name='testID'] > Literal, JSXAttribute[name.name='testID'] > JSXExpressionContainer > Literal, JSXAttribute[name.name='testID'] > JSXExpressionContainer > TemplateLiteral",
          message: 'Take the testID from src/testing/ids.ts instead of a string literal (see docs/TESTING.md).',
        },
        {
          // A lazy import of the whole package evaluates every one of its exports, including modules
          // that are not in the app binary (push notifications): a fatal error on device (M-026).
          selector: "ImportExpression[source.value='react-native']",
          message: "Never `import('react-native')`: import what you need statically, in a file that tests do not load.",
        },
      ],
    },
  },
  {
    // Build metadata, not UI: app.config.ts is evaluated by the Expo CLI (no
    // token import possible) and its shell blacks mirror DARK.bg (see comment
    // in that file). The rule still warns on every hex literal in src/** UI.
    files: ['src/theme/**', 'src/catalog/**', 'scripts/**', 'app.config.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
]);

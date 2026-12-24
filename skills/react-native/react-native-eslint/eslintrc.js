module.exports = {
  root: true,
  extends: ['airbnb', 'airbnb/hooks', '@react-native', 'plugin:@typescript-eslint/recommended'],
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaFeatures: { jsx: true }, ecmaVersion: 2018, sourceType: 'module', project: './tsconfig.json' },
  plugins: ['@typescript-eslint', 'react', 'jest', 'import', '@cspell'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'JSXExpressionContainer CallExpression',
        message: 'Avoid function calls directly inside JSX. Calculate the value before return.',
      },
    ],
    '@cspell/spellchecker': [
      'error',
      {
        checkIdentifiers: true,
        checkStrings: true,
        checkComments: true,
        checkJSXText: true,
        autoFix: false,
      },
    ],
    'id-length': [
      'error',
      {
        min: 3,
        exceptions: ['i', 'j', 'k', 'x', 'y', 'z', '_'],
      },
    ],
    indent: ['error', 2],
    'padding-line-between-statements': [
      'error',
      {
        blankLine: 'always',
        prev: '*',
        next: 'function',
      },
      {
        blankLine: 'always',
        prev: '*',
        next: 'block-like',
      },
      {
        blankLine: 'always',
        prev: '*',
        next: 'return',
      },
    ],
    // Airbnb overrides for TypeScript + React Native
    'react/jsx-filename-extension': [1, { extensions: ['.ts', '.tsx'] }],
    'import/extensions': ['error', 'never'],
    'object-curly-newline': 'off',
    'import/no-unresolved': 'off',
    'max-len': ['error', { code: 300, ignoreUrls: true }],
    'max-lines': ['error', { max: 150, skipBlankLines: true, skipComments: true }],
    'react/no-unused-prop-types': 1,
    'react/no-multi-comp': ['error', { ignoreStateless: false }],
    'react/function-component-definition': [
      'error',
      {
        namedComponents: 'function-declaration',
        unnamedComponents: 'function-expression',
      },
    ],
    // Inline styles are errors; move styles to StyleSheet or theme helpers.
    'react-native/no-inline-styles': ['error'],
    '@typescript-eslint/consistent-type-imports': [
      'error',
      { prefer: 'type-imports', disallowTypeAnnotations: false, fixStyle: 'inline-type-imports' },
    ],
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index'], 'type'],
        pathGroups: [
          { pattern: 'react', group: 'builtin', position: 'before' },
          { pattern: 'react-native', group: 'external', position: 'before' },
          { pattern: '@src/**', group: 'internal' },
        ],
        pathGroupsExcludedImportTypes: ['react', 'react-native'],
        'newlines-between': 'never',
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
  },
};

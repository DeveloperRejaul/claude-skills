module.exports = {
  root: true,
  extends: ['airbnb', 'airbnb/hooks', 'expo', 'plugin:@typescript-eslint/recommended'],
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaFeatures: { jsx: true }, ecmaVersion: 2018, sourceType: 'module', project: './tsconfig.json' },
  plugins: ['@typescript-eslint', 'react', 'react-native', 'jest', 'import', '@cspell'],
  rules: {
    'react/no-multi-comp': ['error', { ignoreStateless: false }],
    'react/function-component-definition': [
      'error',
      {
        namedComponents: 'function-declaration',
        unnamedComponents: 'function-expression',
      },
    ],
    'no-multiple-empty-lines': [
      'error',
      {
        max: 1,
        maxEOF: 0,
        maxBOF: 0,
      },
    ],
    'import/newline-after-import': 'error',
    'react/no-unstable-nested-components': [
      'error',
      { allowAsProps: false },
    ],
    'max-lines-per-function': [
      'error',
      {
        max: 60,
        skipBlankLines: true,
        skipComments: true,
      },
    ],
    'no-else-return': 'error',
    'no-lonely-if': 'error',
    'no-unneeded-ternary': 'error',
    'no-useless-return': 'error',
    complexity: ['error', 10],
    'max-depth': ['error', 3],
    'max-nested-callbacks': ['error', 3],
    'no-nested-ternary': 'error',
    'no-restricted-syntax': [
      'error',
      {
        selector: 'JSXExpressionContainer CallExpression',
        message: 'Avoid function calls directly inside JSX. Calculate the value before return.',
      },
      {
        selector: 'Program > FunctionDeclaration:not([id.name=/^[A-Z]/])',
        message: 'Utility functions must be moved to a separate utils/*.ts file.',
      },
      {
        selector: 'Program > VariableDeclaration > VariableDeclarator[init.type="ArrowFunctionExpression"]:not([id.name=/^[A-Z]/])',
        message: 'Module-level utility functions must be moved to a separate utils/*.ts file.',
      },
      {
        selector: 'Program > VariableDeclaration > VariableDeclarator[init.type="FunctionExpression"]:not([id.name=/^[A-Z]/])',
        message: 'Module-level utility functions must be moved to a separate utils/*.ts file.',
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
      {
        blankLine: 'never',
        prev: 'const',
        next: 'const',
      },
      {
        blankLine: 'always',
        prev: '*',
        next: ['if', 'switch', 'for', 'while', 'try'],
      },
      {
        blankLine: 'never',
        prev: 'let',
        next: 'let',
      },
      {
        blankLine: 'never',
        prev: 'const',
        next: 'let',
      },
      {
        blankLine: 'never',
        prev: 'let',
        next: 'const',
      },
    ],
    // Airbnb overrides for TypeScript + Expo
    'react/jsx-filename-extension': [1, { extensions: ['.ts', '.tsx'] }],
    'import/extensions': ['error', 'never'],
    'object-curly-newline': 'off',
    'import/no-unresolved': 'off',
    'max-len': ['error', { code: 300, ignoreUrls: true }],
    'max-lines': ['error', { max: 150, skipBlankLines: true, skipComments: true }],
    'react/no-unused-prop-types': 1,
    // New JSX transform: React does not need to be in scope.
    'react/react-in-jsx-scope': 'off',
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
          { pattern: '@/**', group: 'internal' },
        ],
        pathGroupsExcludedImportTypes: ['react', 'react-native'],
        'newlines-between': 'never',
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
  },
};

const noCallsOrUtils = [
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
];

// Constant data (NAMES_IN_CAPITALS, or a plain text, number, list or object) has its own file.
// Expo Router reads these names from the route file itself.
const frameworkNames = ':not([id.name=/^(unstable_settings)$/])';
const topLevelConst = `:matches(Program, ExportNamedDeclaration) > VariableDeclaration[kind="const"] > VariableDeclarator${frameworkNames}`;
const plainData = ':matches(Literal, TemplateLiteral, UnaryExpression, ArrayExpression, ObjectExpression):not(:has(:function))';
const constantsMessage = 'Constant data must be moved to a separate constants/*.ts file.';
const noConstants = [
  { selector: `${topLevelConst}[id.name=/^[A-Z][A-Z0-9_]*$/]`, message: constantsMessage },
  { selector: `${topLevelConst}:not([id.name=/^[A-Z][A-Z0-9_]*$/]) > ${plainData}.init`, message: constantsMessage },
  { selector: `${topLevelConst}:not([id.name=/^[A-Z][A-Z0-9_]*$/]) > TSAsExpression.init > ${plainData}.expression`, message: constantsMessage },
];

// Every type and interface of a module is in its type-[module].ts file.
const noTypes = [
  {
    selector: ':matches(TSTypeAliasDeclaration, TSInterfaceDeclaration)',
    message: 'Types and interfaces must be moved to the type-[module].ts file of the module.',
  },
];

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
    'no-restricted-syntax': ['error', ...noCallsOrUtils, ...noConstants, ...noTypes],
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
  overrides: [
    {
      // The homes of constant data.
      files: ['**/constants/**', '**/theme/theme.ts'],
      rules: { 'no-restricted-syntax': ['error', ...noCallsOrUtils, ...noTypes] },
    },
    {
      // The homes of types.
      files: ['**/type-*.ts', '**/*.d.ts'],
      rules: { 'no-restricted-syntax': ['error', ...noCallsOrUtils, ...noConstants] },
    },
    {
      // React Native codegen reads the Spec interface from this file.
      files: ['**/Native*.ts'],
      rules: { 'no-restricted-syntax': ['error', ...noCallsOrUtils, ...noConstants] },
    },
    {
      files: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
      rules: { 'no-restricted-syntax': ['error', ...noCallsOrUtils] },
    },
  ],
};

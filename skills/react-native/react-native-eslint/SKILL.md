---
name: react-native-eslint
description: >
  Set up or fix ESLint for a bare React Native (TypeScript) project:
  @react-native config + @typescript-eslint, jest and import plugins,
  Airbnb style (airbnb + airbnb/hooks), 2-space indent, inline type imports,
  and an enforced import order.
  Use when `npm run lint` reports "no ESLint configuration", when lint
  scans ios/android, or when adding the lint step to a new RN project.
  Check package.json first and never add a second linter.
---

# React Native ESLint setup

## 1. Dependencies (devDependencies)
```
"@react-native/eslint-config": "0.82.1",   // match the project's react-native version
"@typescript-eslint/eslint-plugin": "^8.54.0",
"@typescript-eslint/parser": "^8.54.0",
"eslint": "^8.19.0",                        // stay on 8: legacy .eslintrc format
"eslint-plugin-import": "^2.32.0",
"eslint-plugin-jest": "^29.12.1",
"eslint-config-airbnb": "^19.0.4",
"eslint-plugin-jsx-a11y": "*",
"eslint-plugin-react": "*"
```
Install airbnb with `npm i -D --legacy-peer-deps eslint-config-airbnb@^19 eslint-plugin-jsx-a11y eslint-plugin-react`: airbnb 19 peers on `eslint-plugin-react-hooks@^4`, while `@react-native/eslint-config` brings a newer one, so a plain install fails with ERESOLVE. Do not install react-hooks separately.
Plus `prettier` and a `"lint": "eslint ."` script. Install only what is missing. If an ESLint config already exists, extend it instead of creating a second one.

## 2. `.eslintrc.js` (project root)
```js
module.exports = {
  root: true,
  extends: ['airbnb', 'airbnb/hooks', '@react-native', 'plugin:@typescript-eslint/recommended'],
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaFeatures: { jsx: true }, ecmaVersion: 2018, sourceType: 'module', project: './tsconfig.json' },
  plugins: ['@typescript-eslint', 'react', 'jest', 'import'],
  rules: {
    indent: ['error', 2],
    // Airbnb overrides for TypeScript + React Native
    'import/no-unresolved': 0,
    'react/jsx-filename-extension': [1, { extensions: ['.ts', '.tsx'] }],
    'no-use-before-define': 'off',
    'import/extensions': ['error', 'never'],
    'react/prop-types': 0,
    'no-shadow': 'off',
    'max-len': 'off',
    'react/react-in-jsx-scope': 'off',
    'object-curly-newline': 'off',
    'react/no-unused-prop-types': 1,
    // Optional: TS types props, and named exports are common in shared components
    'react/require-default-props': 'off',
    'import/prefer-default-export': 'off',
    'react/jsx-props-no-spreading': 'off',
    '@typescript-eslint/no-explicit-any': 0,
    '@typescript-eslint/ban-ts-comment': 0,
    '@typescript-eslint/consistent-type-imports': [
      'error',
      { prefer: 'type-imports', disallowTypeAnnotations: false, fixStyle: 'inline-type-imports' },
    ],
    'import/order': [
      'error',
      {
        groups: [
          'builtin',                       // Node builtins
          'external',                      // 3rd-party packages
          'internal',                      // aliases like @src/
          ['parent', 'sibling', 'index'],  // relative imports
          'type',                          // type imports last
        ],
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
```
Change the `@src/**` pattern if the project uses another alias. Add `'react-native/no-inline-styles': 'off'` only if styles are theme-driven at runtime.

## 3. `.eslintignore`
```
node_modules/
android/
ios/
dist/
build/
.eslintrc.js
react-native.config.js
metro.config.js
babel.config.js
jest.config.js
index.js
```
`parserOptions.project` only works for files in tsconfig `include`; ignore plain `.js` config files or lint fails with "Parsing error ... tsconfig does not include this file".
Add `vendor/`, `.claude/`, `coverage/` when they exist.

## 4. Verify and fix
```
npx eslint . --fix     # auto-fixes indent, import order, type imports
npm run lint           # must end with 0 errors, 0 warnings
npx tsc --noEmit
```

## Rules to follow when writing code
- Import types inline: `import { useState, type ReactNode } from 'react'`.
- Order: `react`, `react-native`, other packages, `@src/*`, relative, then type-only imports; alphabetized, no blank lines between.
- `any` and `@ts-ignore` are allowed but should be rare.

## Common fixes
- **Unused import / var**: remove it; do not silence with a disable comment.
- **`react/no-unstable-nested-components`**: move inline render props to a module-level function.
- **`react/require-default-props` flood**: airbnb wants defaultProps on optional props; turn it off for TS.
- **ERESOLVE installing airbnb**: use `--legacy-peer-deps` (see Dependencies).
- **Lint scans native folders**: fix `.eslintignore`, not the rules.
- **`indent` fights Prettier or multi-line JSX/ternaries**: run `--fix` once; if it still conflicts, prefer the ESLint result.
- **Parsing error on `.ts`/`.tsx`**: confirm `typescript` and `@typescript-eslint/parser` are installed.

---
name: nextjs-eslint
description: >
  Set up or fix ESLint for a Next.js (App Router, TypeScript) project:
  next/core-web-vitals + @typescript-eslint, jest and import plugins,
  Airbnb style (airbnb + airbnb/hooks), 2-space indent, inline type imports,
  an enforced import order, one component per file and function-size limits.
  Use when `npm run lint` reports "no ESLint configuration", when lint
  scans build output, or when adding the lint step to a new project.
  Check package.json first and never add a second linter.
---

# Next.js ESLint setup

## 1. Dependencies (devDependencies)
```
"eslint-config-next": "*",                  // same version as next
"@typescript-eslint/eslint-plugin": "^8.54.0",
"@typescript-eslint/parser": "^8.54.0",
"eslint": "^8.57.0",                        // stay on 8: legacy .eslintrc format
"eslint-plugin-import": "^2.32.0",
"eslint-plugin-jest": "^29.12.1",
"eslint-config-airbnb": "^19.0.4",
"eslint-plugin-jsx-a11y": "*",
"eslint-plugin-react": "*",
"@cspell/eslint-plugin": "^10.7.0"
```
Install with `npm i -D --legacy-peer-deps eslint-config-airbnb@^19 eslint-plugin-jsx-a11y eslint-plugin-react @cspell/eslint-plugin`: airbnb 19 peers on `eslint-plugin-react-hooks@^4`, while `eslint-config-next` brings a newer one, so a plain install fails with ERESOLVE. Do not install react-hooks separately.
Add a `"lint": "eslint ."` script (Next 15+ removed `next lint`; use eslint directly). Install only what is missing. If an ESLint config already exists, extend it instead of creating a second one.

## 2. `.eslintrc.js` (project root)
```js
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
// Next.js reads these names from the page, layout or route file itself.
const frameworkNames = ':not([id.name=/^(metadata|viewport|config|dynamic|dynamicParams|revalidate|fetchCache|runtime|preferredRegion|maxDuration|GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/])';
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
  extends: ['airbnb', 'airbnb/hooks', 'next/core-web-vitals', 'plugin:@typescript-eslint/recommended'],
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaFeatures: { jsx: true }, ecmaVersion: 2018, sourceType: 'module', project: './tsconfig.json' },
  plugins: ['@typescript-eslint', 'react', 'jest', 'import', '@cspell'],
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
    // Airbnb overrides for TypeScript + Next.js
    'react/jsx-filename-extension': [1, { extensions: ['.ts', '.tsx'] }],
    'import/extensions': ['error', 'never'],
    'object-curly-newline': 'off',
    'import/no-unresolved': 'off',
    'max-len': ['error', { code: 300, ignoreUrls: true }],
    'max-lines': ['error', { max: 150, skipBlankLines: true, skipComments: true }],
    'react/no-unused-prop-types': 1,
    // New JSX transform: React does not need to be in scope.
    'react/react-in-jsx-scope': 'off',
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
          { pattern: '@/**', group: 'internal' },
        ],
        pathGroupsExcludedImportTypes: ['react'],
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
      files: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
      rules: { 'no-restricted-syntax': ['error', ...noCallsOrUtils] },
    },
  ],
};
```
The same file ships next to this skill as `eslintrc.js`; copy it to the project root as `.eslintrc.js`.
Change the `@/**` pattern if the project uses another alias. `import/no-unresolved` is off because TS handles alias resolution.

### Spell check (`cspell.json`, project root)
`@cspell/spellchecker` runs in legacy `.eslintrc` form here (the plugin's flat-config example is translated to `plugins: ['@cspell']`). Proper nouns and domain words are flagged, so list them instead of disabling the rule:
```json
{
  "version": "0.2",
  "language": "en",
  "words": ["projectword"],
  "ignorePaths": ["node_modules", ".next", "out", "vendor", ".claude", "package-lock.json"]
}
```
Fix real typos in code; add a word only when it is a legitimate name (brand, place, language).

## 3. `.eslintignore`
```
node_modules/
.next/
out/
dist/
build/
coverage/
.eslintrc.js
next.config.js
next.config.mjs
postcss.config.js
postcss.config.mjs
tailwind.config.js
jest.config.js
next-env.d.ts
```
`parserOptions.project` only works for files in tsconfig `include`; ignore plain `.js`/`.mjs` config files or lint fails with "Parsing error ... tsconfig does not include this file".
Add `vendor/` and `.claude/` when they exist.

## 4. Verify and fix
```
npx eslint . --fix     # auto-fixes indent, import order, type imports
npm run lint           # must end with 0 errors, 0 warnings
npx tsc --noEmit
```

## Rules to follow when writing code
- Import types inline: `import { useState, type ReactNode } from 'react'`.
- Order: `react`, other packages, `@/*`, relative, then type-only imports; alphabetized, no blank lines between.
- `any` and `@ts-ignore` are allowed but should be rare.
- Name identifiers with at least 3 characters (see `id-length`).
- Put a blank line before every `function`, block (`if`/`for`/`try`/…) and `return` statement (`padding-line-between-statements`); `eslint --fix` inserts them.
- Do not call functions inside JSX expressions; compute values above the `return`.
- Declare only one React component per file (`react/no-multi-comp`, stateless components included); each component, including small helpers like chips or rows, gets its own kebab-case file.
- Define components as function declarations (`function Card() {}`), not arrow functions assigned to a const (`react/function-component-definition`); `eslint --fix` converts them.
- Keep every function at 60 code lines or fewer (`max-lines-per-function`), cyclomatic complexity at 10 or less (`complexity`), blocks nested at most 3 deep (`max-depth`) and callbacks nested at most 3 deep (`max-nested-callbacks`).
- No nested ternaries, no `else` after `return`, no lonely `if` inside `else`, no useless ternary or `return` (`no-nested-ternary`, `no-else-return`, `no-lonely-if`, `no-unneeded-ternary`, `no-useless-return`).
- Do not declare non-exported utility functions at module level (`no-restricted-syntax`); put them in a `utils/*.ts` file and import them. Helpers declared inside a component or hook are fine.
- Always write constant data in a separate `constants/<name>.ts` file of the module and import it (`no-restricted-syntax`): every module-level `const` with a CAPITALS name, and every plain text, number, list or object, whatever its name. Functions, stores, contexts and `StyleSheet.create` styles are not constant data. Next.js exports (`metadata`, `dynamic`, `revalidate`, `GET`, …) stay in their page or route file.
- Always write `type` and `interface` in the module's own `type-<module>.ts` file, e.g. `features/shop/type-shop.ts`, and import them inline (`import { type ShopTab } from './type-shop'`). Name component props after the component (`PawnProps`, not `Props`), as one file holds them all.
- Blank lines: at most one in a row, none at the start or end of a file, one after the import block (`no-multiple-empty-lines`, `import/newline-after-import`); `let` declarations and a `let`/`const` pair have no blank line between them, while `if`/`switch`/`for`/`while`/`try` statements get one before them (`padding-line-between-statements`).

## Common fixes
- **Unused import / var**: remove it; do not silence with a disable comment.
- **`react/no-unstable-nested-components`**: move inline render props to a module-level function.
- **`max-lines` / `max-len` errors**: files over 150 code lines (blank lines and comments excluded) or lines over 300 chars; split the file into smaller components/hooks instead of disabling the rule.
- **`react/no-multi-comp`**: move each extra component into its own file named after it (`FilterChip` → `filter-chip.tsx`, `export function`), then fix imports. Props types used by one component move with it; helpers, types or `styles` shared by several go to `<name>-shared.ts` or `<name>-styles.ts`. Do not create import cycles. A component declared inside a function (a `TabIcon` returned by a render helper) counts too, so move it to its own file.
- **`max-lines-per-function` / `complexity` / `max-depth`**: split the function. Move state and handlers into a `use-*.ts` hook, move each JSX section into its own component file (one component per file), and hoist conditionals above `return` as `const x = cond ? <A /> : null;` (a `{cond ? ... : null}` in JSX also counts toward complexity). Move validation or formatting branches into small pure helpers in `utils/*.ts`.
- **`no-nested-ternary`**: use early returns, a lookup table (`LIMITS.find(([max]) => value < max)?.[1]`), or compute the pieces in separate `const` lines.
- **`no-restricted-syntax` (module-level utility functions)**: move the function into `utils/<name>.ts` and export it. Functions that read module state (listeners, caches) can instead be exported from their own module.
- **`no-restricted-syntax` (constant data)**: move the `const` into `constants/<name>.ts`, named after the file it came from, and export it (`const EMPTY = { name: '' }` in `use-login.ts` → `constants/use-login.ts`). Build a list in one expression (`flatMap`, `Array.from`), not with a loop next to it.
- **`no-restricted-syntax` (types and interfaces)**: move it into `type-<module>.ts` and export it. Rename those that clash there (`Props` → `CardProps`, `Reply` → `WalletReply`). For `ReturnType<typeof useLogin>`, import the hook as a type (`import { type useLogin }`), so there is no runtime import cycle.
- **An override with its own `no-restricted-syntax`** replaces the whole list, so spread the parts to keep (`...noCallsOrUtils, ...noTypes`).
- **`no-restricted-syntax` (call inside JSX)**: compute the value before `return` (`const label = format(x);` then `{label}`), including `.map(...)` calls. This rule replaces Airbnb's own `no-restricted-syntax` list, so Airbnb's bans on `for...of` and `for...in` no longer apply.
- **`Unknown word` errors**: fix the typo, or add the legitimate word to `cspell.json` `words`.
- **`id-length` errors**: identifiers (variables, params, object keys) must be 3+ chars; only `i j k x y z _` are exempt. Rename: `c`→`colors`, `bg`→`background`, `fg`→`foreground`, `e`→`event`, `t`→`tone`, `vb`→`viewBox`, `d`→`path`, `sm`/`md`/`lg`→`small`/`medium`/`large`. The rule also checks object keys, so renaming a token key means updating every usage.
- **Many errors after enabling Airbnb** (`react/require-default-props`, `import/prefer-default-export`, `react/jsx-props-no-spreading`, `no-use-before-define`, `no-shadow`, `react/react-in-jsx-scope`): this config does not disable them; fix the code or add a targeted override.
- **ERESOLVE installing airbnb**: use `--legacy-peer-deps` (see Dependencies).
- **Lint scans build output**: fix `.eslintignore` (`.next/`, `out/`), not the rules.
- **Next.js special files** (`page.tsx`, `layout.tsx`, `route.ts`) need `export default` / named exports with fixed names; keep them as the one component per file and move everything else out.
- **`indent` fights Prettier or multi-line JSX/ternaries**: run `--fix` once; if it still conflicts, prefer the ESLint result.
- **Parsing error on `.ts`/`.tsx`**: confirm `typescript` and `@typescript-eslint/parser` are installed.

---
name: react-native-vscode-settings
description: >
  Create or update .vscode/settings.json for a React Native / TypeScript
  project: Prettier as default formatter, format on save, ESLint fix-all on
  save, ESLint validation for JS/TS, and auto-save on focus change. Use when
  setting up the editor for a new project, when format/lint on save is not
  working in VS Code, or when onboarding a teammate. Pairs with the
  react-native-eslint skill.
---

# React Native VS Code settings

## 1. Check first
- Read `.vscode/settings.json` if it exists and merge into it; never overwrite the user's other keys.
- Recommended extensions: `esbenp.prettier-vscode`, `dbaeumer.vscode-eslint`. Optionally `streetsidesoftware.code-spell-checker` (for `cSpell.words`).
- ESLint and Prettier must already be set up in the project (see `react-native-eslint`); this file only wires the editor to them.

## 2. `.vscode/settings.json`
```json
{
  "files.autoSave": "onFocusChange",
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "[javascript]": { "editor.formatOnSave": true },
  "[javascriptreact]": { "editor.formatOnSave": true },
  "editor.codeActionsOnSave": {
    "source.fixAll": "explicit"
  },
  "eslint.validate": [
    "javascript",
    "javascriptreact",
    "typescript",
    "typescriptreact"
  ],
  "cSpell.words": []
}
```

What each key does:
- `files.autoSave: onFocusChange`: saves when the editor loses focus, so format/fix-on-save runs without pressing Cmd/Ctrl+S.
- `editor.defaultFormatter` + `formatOnSave`: Prettier formats every file on save.
- `editor.codeActionsOnSave: source.fixAll` (`explicit`): runs ESLint auto-fix (import order, inline type imports, indent) on save.
- `eslint.validate`: makes ESLint check TS/TSX as well as JS/JSX.
- `cSpell.words`: add project words (names, abbreviations) that the spell checker flags; leave empty otherwise. Do not add typos as words.

## 3. Notes
- Both Prettier and ESLint's `indent` rule touch whitespace. If they fight, the ESLint `source.fixAll` result wins on save; align `.prettierrc.js` with 2-space indent.
- `.vscode/` is often in `.gitignore` (personal settings). To share these settings with the team, remove it from `.gitignore` or un-ignore just this file: `!.vscode/settings.json`.
- After editing, run "Developer: Reload Window" if ESLint does not pick up the config.

## 4. Verify
Edit a file with a wrong import order, save, and confirm imports are reordered and formatting is applied. If not, open the ESLint output panel (View, Output, ESLint) for errors.

<h1 align="center">ai-skills</h1>

<p align="center"><strong>Battle-tested <a href="https://docs.claude.com/en/docs/claude-code/skills">Claude Code Skills</a> for Next.js, React Native, and Expo — grounded in real, shipped codebases instead of generic best-practice advice.</strong></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT"></a>
  <a href="#available-skills"><img src="https://img.shields.io/badge/skills-16-blue" alt="Skills"></a>
</p>

<p align="center">
  <img src="assets/banner.svg" alt="ai-skills — Claude Code Skills for Next.js, React Native & Expo" width="100%">
</p>

---

## What is this?

Every skill in this repository was written by reading an actual production
codebase (or a library's official documentation) and extracting the
conventions that codebase already follows — folder layout, naming, the exact
API surface of the libraries in use, and the trade-offs between competing
choices (Redux Toolkit vs. `zustic`, `react-hook-form` vs. `zustic/hook-form`,
and so on). Point Claude Code at a project that has one of these skills
installed, and it adds features the way the project already does things,
instead of improvising a plausible-but-inconsistent pattern.

Each `SKILL.md` opens with a **Project architecture** section — a folder tree
and a request/data-flow diagram — before any step-by-step instructions, so
the shape of the system is established before the mechanics.

## Table of contents

- [Repository structure](#repository-structure)
- [Available skills](#available-skills)
- [Design principle: documenting a choice, not picking a side](#design-principle-documenting-a-choice-not-picking-a-side)
- [Installation](#installation)
- [Usage](#usage)
- [Contributing](#contributing)
- [License](#license)

## Repository structure

```
skills/
  nextjs/
    app-router-crud-feature/          GENERAL-PURPOSE — vanilla App Router, Prisma, Zod
    new-nextjs-nestapi-project/       bootstrap a project on the nextjs-nestapi architecture
    nextjs-nestapi-feature/           add a feature to an existing nextjs-nestapi project
    nextjs-eslint/                    set up strict ESLint (Airbnb + next/core-web-vitals)

  react-native/
    react-navigation-basics/          GENERAL-PURPOSE — standard React Navigation
    new-react-native-project/         bootstrap a brand-new bare RN app
    react-native-rtk-screen/          add a screen — RTK Query + imperative nav
    react-native-static-nav-screen/   add a screen — static nav (+ optional Skia)
    react-native-eslint/              set up ESLint (@react-native config) for a bare RN app
    react-native-vscode-settings/     .vscode/settings.json: Prettier + ESLint fix on save
    react-native-turbo-module/        add a native method to a TurboModule library

  expo/
    expo-router-basics/               GENERAL-PURPOSE — vanilla Expo Router
    expo-router-zustic-screen/        add a screen — zustic + zustic/query
    expo-router-rtk-screen/           add a screen — RTK Query instead
    expo-eslint/                      set up strict ESLint (Airbnb + eslint-config-expo)

  mobile/                          React Native + Expo (not Next.js)
    app-branding-setup/               typography, fonts, icons, images, app name,
                                       .env, package.json scripts, EAS

  shared/                          Cross-stack — Next.js, React Native, and Expo alike
    state-management/                 client-only state: Redux Toolkit vs. Zustand vs. zustic
    server-state-query/               backend data: RTK Query vs. TanStack Query vs. zustic/query
    form-management/                  forms: react-hook-form vs. zustic/hook-form
    i18n/                             translations: i18next vs. zustic/i18n
```

Skills marked **GENERAL-PURPOSE** above use only mainstream, widely-adopted
libraries and make no assumption about a private framework or internal
convention — reach for these first in any new or unfamiliar project. The
others are grounded in specific architectures (a `nextjs-nestapi` backend, a
`zustic`-based mobile stack) — use them when the target project actually
follows that architecture.

## Available skills

| Skill | Stack | Grounded in |
|---|---|---|
| [`nextjs/app-router-crud-feature`](skills/nextjs/app-router-crud-feature/SKILL.md) | 🌐 Vanilla Next.js App Router, Route Handlers, Server Actions, Prisma, Zod | mainstream Next.js conventions |
| [`nextjs/new-nextjs-nestapi-project`](skills/nextjs/new-nextjs-nestapi-project/SKILL.md) | Next.js + `nextjs-nestapi`, Mongoose, JWT, Tailwind v4 — from-scratch bootstrap | official `nextjs-nestapi` docs |
| [`nextjs/nextjs-nestapi-feature`](skills/nextjs/nextjs-nestapi-feature/SKILL.md) | Same stack — add one feature to an existing project | a production `nextjs-nestapi` app, cross-checked against the official docs |
| [`nextjs/nextjs-eslint`](skills/nextjs/nextjs-eslint/SKILL.md) | Next.js App Router, Airbnb + `next/core-web-vitals` (ESLint 8), strict size/structure rules | the `react-native-eslint` rule set |
| [`react-native/react-navigation-basics`](skills/react-native/react-navigation-basics/SKILL.md) | 🌐 Standard hooks-based React Navigation (native-stack + bottom-tabs) | mainstream React Navigation conventions |
| [`react-native/new-react-native-project`](skills/react-native/new-react-native-project/SKILL.md) | Bare React Native — from-scratch bootstrap, either nav flavor | two production bare-RN apps |
| [`react-native/react-native-rtk-screen`](skills/react-native/react-native-rtk-screen/SKILL.md) | Bare RN, Redux Toolkit Query + `zustic` (client state), imperative `@react-navigation` | a production app, cross-checked against the official `zustic` docs |
| [`react-native/react-native-static-nav-screen`](skills/react-native/react-native-static-nav-screen/SKILL.md) | Bare RN, `@react-navigation` static API, theme tokens, optional Skia canvas | a production photo-editing app |
| [`react-native/react-native-eslint`](skills/react-native/react-native-eslint/SKILL.md) | Bare RN, `@react-native/eslint-config` (ESLint 8) + ignore file + common fixes | a production bare-RN app |
| [`react-native/react-native-vscode-settings`](skills/react-native/react-native-vscode-settings/SKILL.md) | VS Code settings for RN/TS: Prettier, ESLint fix-all on save, auto-save | a production bare-RN app |
| [`react-native/react-native-turbo-module`](skills/react-native/react-native-turbo-module/SKILL.md) | React Native TurboModule library (Codegen + native Android/iOS) | a published TurboModule package |
| [`expo/expo-router-basics`](skills/expo/expo-router-basics/SKILL.md) | 🌐 Vanilla Expo Router — file-based routes, layouts, typed routes | mainstream Expo Router conventions |
| [`expo/expo-router-zustic-screen`](skills/expo/expo-router-zustic-screen/SKILL.md) | Expo Router (file-based), `zustic` + `zustic/query` | two production Expo apps, cross-checked against the official `zustic` docs |
| [`expo/expo-router-rtk-screen`](skills/expo/expo-router-rtk-screen/SKILL.md) | Expo Router (file-based), Redux Toolkit Query instead | adapted from the RTK Query flavor above + the same routing split |
| [`expo/expo-eslint`](skills/expo/expo-eslint/SKILL.md) | Expo, Airbnb + `eslint-config-expo` (ESLint 8), strict size/structure rules | the `react-native-eslint` rule set |
| [`mobile/app-branding-setup`](skills/mobile/app-branding-setup/SKILL.md) | React Native + Expo — typography, fonts, icons, images, app name, `.env`, scripts, EAS | three production apps (bare RN and Expo) |
| [`shared/state-management`](skills/shared/state-management/SKILL.md) | 🌐 Any of the three stacks — client-only state (Redux Toolkit / Zustand / zustic) | official `zustic` and Zustand docs + a production app |
| [`shared/server-state-query`](skills/shared/server-state-query/SKILL.md) | 🌐 Any of the three stacks — backend data fetching (RTK Query / TanStack Query / zustic/query) | official `zustic` and TanStack docs + production RN/Expo apps |
| [`shared/form-management`](skills/shared/form-management/SKILL.md) | 🌐 Any of the three stacks — forms (react-hook-form / zustic/hook-form) | official `zustic` docs; `react-hook-form` is the incumbent everywhere it's checked |
| [`shared/i18n`](skills/shared/i18n/SKILL.md) | RN/Expo client i18n + Next.js server-side locale | official `zustic` docs + production apps on both patterns |

🌐 = general-purpose, mainstream-library skills — safe to use in any project,
including ones with no connection to the source codebases above.

Each `SKILL.md` carries a `metadata` block noting the source project(s) or
library docs it was derived from — treat that project's own
`AGENTS.md`/`CLAUDE.md` as the deeper reference where one exists.

## Design principle: documenting a choice, not picking a side

Some of the source projects standardized on the **zustic** family of
libraries (`zustic` core, `zustic/query`, `zustic/hook-form`, `zustic/i18n`)
as lightweight alternatives to the more common Redux Toolkit / TanStack
Query / `react-hook-form` / `i18next` / Zustand stack — and some mix
libraries, by *kind* of state (RTK Query for server data, plain `zustic` for
a client-only cart store, in the same app). Which library a given concern
uses is a **per-project decision, not a per-stack one**: a Next.js client
component, a bare RN screen, and an Expo screen all face the same choice the
same way.

The `shared/` skills document every side of a choice once — a comparison
table covering the mainstream option(s) *and* `zustic`'s, plus a
`package.json` check to see which side a given project already took. The
per-stack skills under `nextjs/`, `react-native/`, and `expo/` cover where
the resulting files go and how routing/screens are wired, and link back to
`shared/` for the data/state/form/i18n mechanics themselves.

**Rule of thumb:** always check the target project's `package.json` before
picking a side of any of these — never introduce a second library for the
same concern into a project that already committed to one.

## Installation

Claude Code auto-loads any `SKILL.md` it finds under a `.claude/skills/`
directory — either **per-project** or **for your user account globally**. A
skill nested a couple of levels deeper than `skills/<name>/` (as everything
here is, under `skills/<category>/<name>/`) works the same way — Claude Code
reads the `SKILL.md`'s own `name` field, not the parent folder names.

### Option A — install everywhere (recommended)

Symlink every skill into your global Claude Code skills directory, so every
project you open picks them up automatically:

```sh
git clone https://github.com/DeveloperRejaul/ai-skills.git ~/ai-skills
mkdir -p ~/.claude/skills
for d in ~/ai-skills/skills/*/*/; do
  ln -s "$d" "$HOME/.claude/skills/$(basename "$d")"
done
```

A later `git pull` inside `~/ai-skills` updates every symlinked skill
automatically — no reinstall step.

### Option B — install into a single project

```sh
cd /path/to/your-project
mkdir -p .claude/skills
ln -s ~/ai-skills/skills/react-native/react-native-rtk-screen .claude/skills/react-native-rtk-screen
ln -s ~/ai-skills/skills/shared/server-state-query .claude/skills/server-state-query
```

Repeat per skill the project should have. Use `cp -r` instead of `ln -s` if
you'd rather vendor an independent copy — for example, before handing the
repository to someone else.

## Usage

Once installed, skills activate automatically — Claude Code matches your
request against each skill's `description` and loads the matching one before
acting. No special syntax is required:

```
> add a new screen for viewing order history
```

If the project has `react-native-rtk-screen` installed, Claude Code follows
that project's exact screen-registration, data-fetching, and styling
conventions rather than inventing new ones.

## Contributing

Pull requests that add a new skill or improve an existing one are welcome.

1. `mkdir -p skills/<category>/<skill-name>` — `<category>` is a stack
   (`nextjs`, `react-native`, `expo`), `mobile` for a React-Native-and-Expo
   (but not Next.js) concern, or `shared` for a concern spanning all three.
2. Add a `SKILL.md` with YAML frontmatter:
   ```yaml
   ---
   name: <skill-name>
   description: >
     One paragraph: what it does and when Claude should reach for it — this
     is what Claude matches against, so be concrete about the triggers.
   metadata:
     source-project: <project this was learned from>
     stack: <key libraries/frameworks>
   ---
   ```
3. Open with a **Project architecture** section (folder tree + data/request
   flow) before any step-by-step instructions.
4. Ground every claim in an actual project's real files and conventions —
   not generic best-practice advice. That specificity is what makes a skill
   faster than Claude re-deriving the pattern from scratch. If two libraries
   solve the same concern across projects, document the choice explicitly (a
   comparison table plus a `package.json` check) instead of silently picking
   one.
5. Add a row to the [Available skills](#available-skills) table.

## License

Released under the [MIT License](LICENSE).

# ai-skills

Reusable [Claude Code Skills](https://docs.claude.com/en/docs/claude-code/skills)
distilled from real projects, so new work in the same stack follows the same
conventions automatically instead of being re-derived (or re-explained) every
time. Every `SKILL.md` opens with a **Project architecture** section — the
folder layout and request/data flow for that stack — before the step-by-step
instructions.

## Layout

```
skills/
  nextjs/
    new-nextjs-nestapi-project/   bootstrap a brand-new project on this architecture
    nextjs-nestapi-feature/        add a feature to an existing one
  react-native/
    new-react-native-project/      bootstrap a brand-new bare RN app
    react-native-rtk-screen/        add a screen — RTK Query + imperative nav flavor
    react-native-static-nav-screen/ add a screen — static nav (+ optional Skia) flavor
    react-native-turbo-module/      add a native method to a TurboModule library
  expo/
    expo-router-zustic-screen/      add a screen — zustic + zustic/query data layer
    expo-router-rtk-screen/         add a screen — RTK Query data layer instead
  mobile/                           React Native + Expo, not Next.js
    app-branding-setup/              typography/colors/fonts/icons/images/app name/.env/scripts/EAS
  shared/                           cross-stack concerns — Next.js, React Native, and Expo alike
    state-management/               client-only state: Redux Toolkit vs zustic (core)
    server-state-query/             backend data: RTK Query vs zustic/query
    form-management/                forms: react-hook-form vs zustic/hook-form
    i18n/                           translations: i18next vs zustic/i18n (+ Next.js server-side)
```

## Why some concerns are "shared"

Several projects in this family standardized on the **zustic** family of
libraries (`zustic` core, `zustic/query`, `zustic/hook-form`, `zustic/i18n`)
as lightweight alternatives to the more common Redux Toolkit /
react-hook-form / i18next stack — and some projects mix both, by *kind* of
state (e.g. RTK Query for server data, plain `zustic` for a client-only cart
store in the same app). Which library a given concern uses is a
**per-project choice, not a per-stack one** — a Next.js client component, a
bare RN screen, and an Expo screen all reach for the same two options the
same way. The `shared/` skills document both sides of each choice once;
the per-stack skills under `nextjs/`, `react-native/`, and `expo/` cover
where the resulting files go and how routing/screens are wired, and link
back to `shared/` for the data/state/form/i18n mechanics themselves.

Always check the target project's `package.json` before picking a side of
any of these — never introduce a second library for the same concern into a
project that already committed to one.

## Skills in this repo

| Skill | Stack | Derived from |
|---|---|---|
| [`nextjs/new-nextjs-nestapi-project`](skills/nextjs/new-nextjs-nestapi-project/SKILL.md) | Next.js + `nextjs-nestapi`, Mongoose, JWT, Tailwind v4 — from-scratch bootstrap | official `nextjs-nestapi` docs (`nextjsnestapi.github.io`) + `doctorguardian` |
| [`nextjs/nextjs-nestapi-feature`](skills/nextjs/nextjs-nestapi-feature/SKILL.md) | same stack — add one feature to an existing project | `doctorguardian`, cross-checked against the official docs |
| [`react-native/new-react-native-project`](skills/react-native/new-react-native-project/SKILL.md) | Bare React Native — from-scratch bootstrap, either nav flavor | `drchashi_app_2.1`, `photo-frame-app` |
| [`react-native/react-native-rtk-screen`](skills/react-native/react-native-rtk-screen/SKILL.md) | Bare RN, Redux Toolkit Query + `zustic` (client state), imperative `@react-navigation` | `drchashi_app_2.1`, cross-checked against official `zustic` docs |
| [`react-native/react-native-static-nav-screen`](skills/react-native/react-native-static-nav-screen/SKILL.md) | Bare RN, `@react-navigation` static API, theme tokens, optional Skia canvas | `photo-frame-app` |
| [`react-native/react-native-turbo-module`](skills/react-native/react-native-turbo-module/SKILL.md) | React Native TurboModule library (Codegen + native Android/iOS) | `react-native-usb-serial` |
| [`expo/expo-router-zustic-screen`](skills/expo/expo-router-zustic-screen/SKILL.md) | Expo Router (file-based), `zustic` + `zustic/query` | `drchashi_dealer_app_2.1`, `drchashi_delivery_app_2.1`, official `zustic` docs (`zustic.github.io`) |
| [`expo/expo-router-rtk-screen`](skills/expo/expo-router-rtk-screen/SKILL.md) | Expo Router (file-based), Redux Toolkit Query instead of zustic | adapted from `react-native-rtk-screen` + the Expo Router routing split above |
| [`mobile/app-branding-setup`](skills/mobile/app-branding-setup/SKILL.md) | React Native + Expo — typography, fonts, icons, images, app name, .env, scripts, EAS | `drchashi_app_2.1`, `photo-frame-app`, `drchashi_dealer_app_2.1` |
| [`shared/state-management`](skills/shared/state-management/SKILL.md) | Any of the three stacks — client-only state | official `zustic` docs + `drchashi_app_2.1` |
| [`shared/server-state-query`](skills/shared/server-state-query/SKILL.md) | Any of the three stacks — backend data fetching | official `zustic` docs + `drchashi_app_2.1`/Expo apps |
| [`shared/form-management`](skills/shared/form-management/SKILL.md) | Any of the three stacks — forms | official `zustic` docs; `react-hook-form` used in every current project |
| [`shared/i18n`](skills/shared/i18n/SKILL.md) | React Native/Expo client i18n + Next.js server-side locale | official `zustic` docs + `drchashi_app_2.1` + `doctorguardian` |

Each `SKILL.md` has a `metadata.source-project(s)`/`library-docs` field
noting where the pattern came from — treat that project's
`AGENTS.md`/`CLAUDE.md` as the deeper reference if one exists.

## Install

Claude Code auto-loads any `SKILL.md` it finds under a `.claude/skills/`
folder — either **per-project** or **for your user account globally**. A
skill nested a couple of levels deeper than `skills/<name>/` (like
everything here, under `skills/<category>/<name>/`) still works the same way
— Claude Code reads the `SKILL.md`'s own `name`, not the parent folders.

### Option A — use everywhere (recommended for your own stack)

Symlink every leaf skill folder into your global Claude Code skills
directory, so every project you open picks these up:

```sh
mkdir -p ~/.claude/skills
for d in ~/Desktop/dev/ai-skills/skills/*/*/; do
  name=$(basename "$d")
  ln -s "$d" "$HOME/.claude/skills/$name"
done
```

Pulling a later update to this repo (`git pull`) updates every symlinked
skill automatically — no reinstall step.

### Option B — install into one project only

```sh
cd /path/to/your-project
mkdir -p .claude/skills
ln -s ~/Desktop/dev/ai-skills/skills/react-native/react-native-rtk-screen .claude/skills/react-native-rtk-screen
ln -s ~/Desktop/dev/ai-skills/skills/shared/server-state-query .claude/skills/server-state-query
```

Repeat per skill you want that project to have. Use a plain `cp -r` instead
of `ln -s` if you'd rather vendor a copy the project can drift from
independently (e.g. before handing the repo to someone else).

### Option C — clone directly from GitHub

Once pushed:
```sh
git clone https://github.com/<your-username>/ai-skills.git ~/ai-skills
mkdir -p ~/.claude/skills
for d in ~/ai-skills/skills/*/*/; do ln -s "$d" "$HOME/.claude/skills/$(basename "$d")"; done
```

## Adding a new skill

1. `mkdir -p skills/<category>/<skill-name>` (`<category>` is a stack —
   `nextjs`/`react-native`/`expo` — `mobile` for React-Native-and-Expo-but-not-
   Next.js concerns, or `shared` for a concern spanning all three)
   and add a `SKILL.md` with YAML frontmatter:
   ```yaml
   ---
   name: <skill-name>
   description: >
     One paragraph: what it does and when Claude should reach for it —
     this is what Claude matches against, so be concrete about triggers.
   metadata:
     source-project: <project this was learned from>
     stack: <key libraries/frameworks>
   ---
   ```
2. Open with a **Project architecture** section (folder tree + data/request
   flow) before any step-by-step instructions.
3. Ground it in an actual project's real files/conventions, not generic
   best-practice advice — that's what makes it faster than Claude re-deriving
   the pattern from scratch. If two libraries solve the same concern across
   projects, document the choice explicitly (a comparison table + a
   `package.json` check) rather than picking one silently.
4. Add a row to the table above.

## Publishing to GitHub

```sh
cd ~/Desktop/dev/ai-skills
git init
git add -A
git commit -m "Initial skills: nextjs-nestapi, React Native (RTK/static-nav/turbo-module), Expo+zustic, shared state/query/forms/i18n"
git branch -M main
git remote add origin https://github.com/<your-username>/ai-skills.git
git push -u origin main
```

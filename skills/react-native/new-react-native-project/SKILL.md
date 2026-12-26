---
name: new-react-native-project
description: >
  Bootstrap a brand-new bare React Native project with the core/ + features/
  structure, path alias, theme tokens, and navigation used across these
  projects. Use when starting a new RN app from scratch, before any feature
  exists. Once the skeleton is up, use `react-native-rtk-screen` or
  `react-native-static-nav-screen` to add each screen.
metadata:
  source-projects: drchashi_app_2.1, photo-frame-app
  stack: React Native (bare, New Architecture), TypeScript, @react-navigation
---

# New bare React Native project

## Project architecture

Every app in this family splits into two top-level trees, regardless of
which nav/data flavor is picked:

```
src/
  core/          cross-feature, shared — the only place with app-wide state
    navigation/    route registry + types + imperative router
    theme/         (or constance/) design tokens — colors, spacing, radius
    components/    shared UI primitives
    utils/         Size wrapper, format helpers, etc.
    rtk/           shared api/store — RTK Query flavor only
  features/      one folder per screen/flow-step, owns its own UI + data
    <name>/
      <name>-screen.tsx
      api.ts        (optional) this feature's own backend calls
      components/, hooks/   (optional) feature-local pieces
```
A feature never reaches into another feature's folder — shared code that two
features need moves up into `core/`. Navigation config in `core/navigation/`
is the single source of truth for what screens exist and what params they
take; a screen never receives data any other way than route params (or a
query hook it owns).

Two navigation/data flavors have been used across these apps — pick one up
front, don't mix them in one project:

| | **RTK Query + imperative nav** | **Static nav (+ optional Skia)** |
|---|---|---|
| Good for | apps with many screens, a real backend, deep-linking edge cases | a short fixed flow (wizard-like), heavier on canvas/animation than networking |
| Nav API | `useNavigation()` inside components, a `router` class outside them | `createNativeStackNavigator({ screens: {...} })` static config |
| Data | Redux Toolkit Query, one shared `api.ts` | whatever the feature needs locally — no forced data layer |
| Add screens with | `react-native-rtk-screen` skill | `react-native-static-nav-screen` skill |

## 1. Init

```sh
npx @react-native-community/cli@latest init MyApp --skip-install
cd MyApp
yarn install
```
Confirm New Architecture is on (`newArchEnabled=true` in `android/gradle.properties`,
`RCT_NEW_ARCH_ENABLED=1` for iOS) — both source projects build on it.

## 2. Path alias — `@src/*`

```sh
yarn add -D babel-plugin-module-resolver
```
`babel.config.js`:
```js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // react-native-reanimated/worklets plugin MUST come before module-resolver, if used
    ['module-resolver', { root: ['.'], alias: { '@src': './src' } }],
  ],
};
```
`tsconfig.json`:
```json
{
  "extends": "@react-native/typescript-config",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@src/*": ["src/*"] }
  }
}
```

## 3. Folder skeleton

```
src/
  core/
    components/     # shared UI primitives (button, inputs, loading wrapper, icons)
    navigation/      # screens.ts, navigation.ts, router.ts, type-navigation.ts
    theme/           # theme.ts — colors, spacing, radius, typography (or constance/ if following drchashi naming)
    utils/           # size.ts (react-native-size-matters wrapper), format helpers
    rtk/             # api.ts, store.ts, query.ts — only if using the RTK Query flavor
  features/
    splash/
      splash-screen.tsx
```
**Filenames are kebab-case** for every `.ts`/`.tsx`, screens included
(`home-screen.tsx`, not `HomeScreen.tsx`) — match this from the first file,
it's much harder to enforce retroactively.

## 4. Navigation — pick the flavor from the table above

**Imperative** (`RootStackParamsList` + `ScreenType<T>` in `type-navigation.ts`, a
`screens` array/list in `screens.ts`, `NavigationContainer` +
`createNativeStackNavigator` rendered in `Navigation.tsx`, plus a `router`
class in `router.ts` wrapping `navigationRef` for use outside components) —
see the `react-native-rtk-screen` skill for the exact shape.

**Static** (`createNativeStackNavigator({ screenOptions, screens: {...} })`
passed straight to `createStaticNavigation`, plus the same `router` helper
for imperative calls) — see the `react-native-static-nav-screen` skill.

Either way, mount the result from `App.tsx` inside
`GestureHandlerRootView` + `SafeAreaProvider` if gestures/safe-area are used.

## 5. Theme tokens

One `theme.ts` (or `constance/` — match whichever naming the rest of the
project settles on) exporting `colors`, `spacing`, `radius`, `typography` as
`as const` objects. Every screen imports from here — no hardcoded hex values
or raw pixel numbers from the first screen onward. Wrap device-scaled numbers
through a `Size` helper (`react-native-size-matters`) rather than raw numbers.

## 6. Data layer (only for the RTK Query flavor)

```sh
yarn add @reduxjs/toolkit react-redux
```
```ts
// src/core/rtk/api.ts
import { createApi } from '@reduxjs/toolkit/query/react';
import query from './query';
import { BASE_URL } from '../constance/secret'; // or wherever secrets live

export const api = createApi({
  reducerPath: 'api',
  baseQuery: query.baseQuery({ baseUrl: BASE_URL }),
  tagTypes: [],
  endpoints: () => ({}),
});
```
Every feature then does `api.injectEndpoints({...})` rather than creating a
second `createApi` — see `react-native-rtk-screen`.

## 7. Lint / test baseline

```sh
yarn add -D @react-native/eslint-config @typescript-eslint/eslint-plugin @typescript-eslint/parser jest @react-native/jest-preset
```
Add a one-file smoke test (`__tests__/App.test.tsx`, renders `<App />`) before
the first real feature — it's the cheapest possible guard against a totally
broken bundle.

## 8. First screen, end to end

Use `react-native-rtk-screen` or `react-native-static-nav-screen` to add the
first real screen and confirm the whole chain (path alias, theme import,
navigation registration, and — if applicable — a data hook) compiles and
runs before building further.

## Before finishing

```sh
npx tsc --noEmit
yarn lint
yarn test
yarn android   # or yarn ios — first native build is slow, subsequent JS edits hot-reload
```

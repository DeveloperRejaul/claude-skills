---
name: react-native-static-nav-screen
description: >
  Add a new screen/step to a bare React Native app that uses React
  Navigation's static API, strict theme tokens, kebab-case filenames, and
  (optionally) Skia for canvas/image compositing. Use when adding a screen, a
  feature under src/features/, or a reusable component in src/core/components/
  in a project built this way.
metadata:
  source-project: photo-frame-app
  stack: React Native (bare, New Arch), @react-navigation static API, react-native-reanimated + gesture-handler, optional @shopify/react-native-skia
---

# React Native feature screen (static navigation)

## Project architecture

```
src/core/
  navigation/
    type-navigation.ts RootStackParamsList, ScreenType<T>
    screens.ts         re-exports every screen component (single import point)
    navigation.ts       createNativeStackNavigator({ screenOptions, screens:{...} })
                          passed to createStaticNavigation — a config object,
                          not <Stack.Screen> JSX
    router.ts           navigationRef + imperative router class, for calls
                          made outside components (handlers, hooks)
  theme/theme.ts       colors, spacing, radius, typography — no raw values
                        in screens
  components/          shared primitives: button.tsx, icons.tsx, canvas/export
                        helpers if the app composites images (Skia)

src/features/<name>/
  <name>-screen.tsx     the flow step; reads route.params via ScreenType<'x'>
  components/, hooks/   feature-local pieces (e.g. gesture hooks)
```
The app is usually a **fixed linear flow** (splash → step → step → …), not a
sprawling screen graph — the static `screens` map in `navigation.ts` doubles
as documentation of the whole flow. There's no forced data layer; a feature
fetches/derives whatever it needs locally, passing results to the next step
via route params (never callback props).

Read the target project's `AGENTS.md`/`CLAUDE.md` first — this pattern is
usually documented there in detail; this skill operationalizes the "add a
screen" / "add a component" parts.

## Layout for a feature `<name>`

```
src/features/<name>/
  <name>-screen.tsx      # default export, screen entry — kebab-case filename
  components/             # feature-local components
  hooks/                  # feature-local hooks
  type-<feature>.ts       # this feature's TS types — see below
```
**Filenames are kebab-case, no exceptions** (`select-frame-screen.tsx`, not
`SelectFrameScreen.tsx`) in projects following this pattern.

**Declare types in the feature's `type-<feature>.ts`, not inline.** A screen's route
params type, a hook's return shape, a component's props — put them in
`type-<feature>.ts` and import, rather than an inline `interface`/`type` next to the
function. Types shared across features (`RootStackParamsList`,
`FrameTransform`) belong in `src/core/navigation/type-navigation.ts` instead of being
redeclared per feature.

## 1. Register the route — static navigator, 3 files

1. **`src/core/navigation/type-navigation.ts`** — add the route to `RootStackParamsList`:
   ```ts
   myStep: { photoUri: string };   // or `undefined` if it takes no params
   ```
2. **`src/core/navigation/screens.ts`** — re-export the screen component from
   here (the single place other files import screens from).
3. **`src/core/navigation/navigation.ts`** — add it to the `screens` object
   passed to `createNativeStackNavigator({...})`. This is the **static API**
   — a config object, not `<Stack.Screen>` JSX:
   ```ts
   screens: {
     ...
     myStep: MyStepScreen,          // or { screen: MyStepScreen, options: {...} } for per-route options
   },
   ```
   Route keys are typically camelCase (matching flow step names), independent
   of the kebab-case filename convention.

Screen components read typed params via `ScreenType<'routeName'>`:
```tsx
export default function MyStepScreen({ route }: ScreenType<'myStep'>) {
  const { photoUri } = route.params;
  ...
}
```

## 2. Navigate to it

- Inside components: `useNavigation()`.
- Outside components (hooks, handlers): the imperative `router` class in
  `src/core/navigation/router.ts` — `router.push`, `reset`, `pop`, `back`.
- Pass data via route params, never callback props threaded across screens.

## 3. Styling — theme tokens only

- `StyleSheet.create` at the bottom of the file.
- Colors, spacing, radius come from `src/core/theme/theme.ts` — **never
  hardcode a hex value or raw pixel number** in a screen/component. If a
  token doesn't exist yet, add it to `theme.ts` rather than inlining it.
- Numeric values that must scale with device size go through a `Size` helper
  (typically wrapping `react-native-size-matters`), not raw numbers.
- Reuse the shared `button.tsx` component (check its `variant`/`size` props)
  instead of a bespoke pressable.
- Icons: add a plain-`View`-geometry icon to the shared `icons.tsx` rather
  than pulling in an icon font/SVG asset for a one-off.

## 4. Image/canvas work (Skia)

If the feature composites or exports imagery, follow the existing
canvas-screen pattern in the project: render through a shared
Skia-`<Canvas>`-wrapping component, drive pan/zoom via
`react-native-reanimated` + `react-native-gesture-handler` worklets, and
export via a shared export helper rather than re-deriving canvas/export logic
per screen.

## Boundaries (typical for this pattern — confirm before crossing)

- No new runtime dependency without confirming — installs likely need a full
  native rebuild and the environment may be offline.
- Don't touch `android/` gradle/NDK versions, `babel.config.js`, or
  `metro.config.js` unless the task is specifically about the build.
- Don't lower `minSdkVersion` without confirming.

## Before finishing

```sh
npx tsc --noEmit     # must be clean
yarn lint            # must be clean
yarn test            # jest smoke test
```
JS-only edits hot-reload — don't rebuild for a `.ts`/`.tsx`-only change. For
UI work, verify on-device and screenshot before calling it done.

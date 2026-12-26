---
name: react-native-rtk-screen
description: >
  Add a new screen/feature to a bare React Native app that uses Redux Toolkit
  Query for data, an imperative navigation registry, and a remote-config-driven
  i18n dictionary. Use when adding a screen, route, or API-backed feature under
  src/features/ in a project built this way.
metadata:
  source-project: drchashi_app_2.1
  library-docs: zustic.github.io (for the client-state slice of this stack)
  stack: React Native (bare, New Arch), @reduxjs/toolkit RTK Query + zustic (client state), @react-navigation/native-stack (imperative)
---

# React Native feature screen (RTK Query + imperative navigation)

## Project architecture

```
src/core/                                  shared, cross-feature
  navigation/
    type-navigation.ts  RootStackParamsList, ScreenType<T>       ← params contract
    screens.ts       flat list/array of {name, component}     ← route registry
    Navigation.tsx    NavigationContainer + createNativeStackNavigator,
                       reads the screens registry
    router.ts         navigationRef + imperative router class (push/pop/reset)
                       for navigating outside components
  rtk/
    api.ts            single createApi instance, empty endpoints — features
                       inject into it, nobody else calls createApi
    query.ts          baseQuery: headers (auth token, language) per request
    store.ts           configureStore, mounted once in the app root
  theme / constance/  colors, spacing — no raw values in screens
  components/         shared primitives (loading wrapper, grid item, inputs)

src/features/<name>/
  <name>-screen.tsx    reads route.params via ScreenType<'route-name'>,
                        calls this feature's own hooks from api.ts
  api.ts                api.injectEndpoints({...}) — feature-local queries/
                         mutations, exported as hooks
```
Data flow: screen → `useXQuery()` hook (from the feature's `api.ts`) →
shared `api` instance → `baseQuery` (attaches auth/language headers) →
backend. Display copy often comes from a **remote config dictionary**
(`useGetConfigurationQuery()`) rather than static i18next resources — see
step 4.

## Layout for a feature `<name>`

```
src/features/<name>/
  <name>-screen.tsx     # default export, screen component
  api.ts                 # RTK Query endpoints (optional — only if it hits the backend)
  type-<feature>.ts       # this feature's TS types — see below
  components/            # feature-local components (optional)
```
**Declare types in the feature's own `type-<feature>.ts`, not inline.** A screen's
props, an `api.ts` query/response shape, a component's prop type — all go in
`type-<feature>.ts` and get imported, rather than an inline `interface`/`type` sitting
next to the function that uses it. Types shared across multiple features
(route params, a config-dictionary shape) belong in the root `type-navigation.ts`
(`RootStackParamsList`, `ScreenType<T>`) instead of being redeclared per
feature.

Prefer `kebab-case` filenames (`crop-screen.tsx`) to match the newer files in
the project; check the specific feature you're touching first — some older
features may use `PascalCase` and you should match the existing sibling files
rather than mixing conventions within one feature.

## 1. Register the route (two files)

1. **Root `type-navigation.ts`** — add the route name and its params to
   `RootStackParamsList`:
   ```ts
   "my-feature": { id: number } | undefined,
   ```
2. **`src/core/navigation/screens.ts`** — import the screen and add it to the
   screens array/list this project renders the stack from:
   `{ name: "my-feature", component: MyFeatureScreen }`.

Screen components read typed params via a `ScreenType<'route-name'>` helper
(a `NativeStackScreenProps` alias defined next to `RootStackParamsList`):
```ts
import { type ScreenType } from 'types';

export default function MyFeatureScreen({ route }: ScreenType<'my-feature'>) {
  const { id } = route.params;
  ...
}
```

## 2. Navigate to it

- Inside a component that's part of the nav tree: `useNavigation()`.
- Anywhere else (handlers, services, effects) — the project's imperative
  `router` class (`src/core/navigation/router.ts`): `router.push('my-feature',
  { id })`, plus `pop`, `back`, `reset`, `current`. Prefer this over threading
  navigation through props.
- Don't pass data screen-to-screen via callback props — use route params.

## 3. Data fetching — RTK Query, feature-local `api.ts`

(Full RTK Query vs `zustic/query` API comparison: `shared/server-state-query`.)

Inject endpoints onto the single shared `api` instance (don't call
`createApi` again per feature):
```ts
import { api } from "@src/core/rtk/api";

const myFeatureApi = api.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getMyFeatureData: build.query<MyDataShape, { id: number }>({
      query: ({ id }) => ({ url: "/my-feature", method: "GET", params: { id } }),
    }),
  }),
});

export const { useGetMyFeatureDataQuery } = myFeatureApi;
```
When a screen needs to combine multiple backend calls or post-process the
response, use `queryFn` with the injected `baseQuery` instead of a plain
`query`, checking `.error` on each intermediate result before continuing —
don't do the fan-out/merge logic ad hoc inside the component.

If the endpoint needs a new cache invalidation tag, add it to `tagTypes` on
the shared `api` first.

## 4. Client-only state — `zustic` core (not RTK Query)

(Full `zustic` core vs Redux Toolkit comparison: `shared/state-management`.)

Not everything belongs in RTK Query. For state with no server round-trip —
a cart draft, a multi-step form's in-progress values, a UI toggle shared
across a few components — this app uses the tiny `zustic` state library
directly instead of RTK slices or Context:
```ts
// src/features/agro-shop/store/cart-store.ts
import { create } from "zustic";

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  add: (item) => set((state) => ({ items: [...state.items, item] })),
  remove: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
}));
```
Use it like any hook: `const { items, add } = useCartStore();`. If it needs
to survive an app restart, wrap it with the project's `persist` middleware
(`src/core/middlewares/persist.ts`) instead of writing ad hoc storage calls
inside the store:
```ts
import { persist } from "@src/core/middlewares/persist";

export const useCartStore = create<CartState>(
  (set, get) => ({ ...initialState }),
  [persist("cart_v1")],
);
```
Rule of thumb: if the data comes from (or is sent to) the backend, it's an
RTK Query endpoint in the feature's `api.ts`; if it's purely client-side UI/
draft state, it's a `zustic` store. Don't model client-only state as a fake
RTK Query endpoint just to get a hook out of it.

## 5. Text / i18n

(Comparison with `zustic/i18n` and the Next.js server-side pattern: `shared/i18n`.)

If the project pulls copy from a **remote config dictionary** rather than
static i18next resource files (e.g. a `useGetConfigurationQuery()` hook that
returns nested backend-authored copy, with local JSON as an offline
fallback), pull labels from that response instead of hardcoding strings in
the component:
```ts
const { data } = useGetConfigurationQuery();
<Text>{data?.my_feature?.some_label}</Text>
```
Don't introduce a second i18n mechanism (e.g. static `t('key')` calls) into a
project that already has this pattern — extend the config schema instead.

## 6. UI conventions

- `StyleSheet.create` at the bottom of the file.
- Reuse existing shared primitives before writing new ones (container/layout
  wrapper, a loading-state wrapper for query results, list/grid item,
  search input — check `src/core/components/` for what already exists).
- Pull spacing/padding constants from the shared constants file rather than
  hardcoding numbers.
- Wrap query-dependent content in the shared loading wrapper component
  (e.g. `<ScreenLoadingContainer isLoading={isLoading}>...</...>`) rather
  than an inline spinner branch, if the project has one.

## Before finishing

```sh
npx tsc --noEmit
yarn lint
```
JS-only changes hot-reload in Metro — no native rebuild needed unless a
native dependency was added.

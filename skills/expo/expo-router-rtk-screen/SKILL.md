---
name: expo-router-rtk-screen
description: >
  Add a new route/screen to an Expo Router app that pairs a thin app/ route
  file with a real feature/ implementation, using Redux Toolkit Query for
  server state instead of zustic/query. Use when the target Expo project's
  data layer is RTK Query rather than zustic — check package.json for
  @reduxjs/toolkit before picking this over `expo-router-zustic-screen`.
metadata:
  source: react-native-rtk-screen's RTK Query pattern (drchashi_app_2.1),
    adapted to the Expo Router app/+features split (drchashi_dealer_app_2.1 / drchashi_delivery_app_2.1)
  stack: Expo Router (file-based), @reduxjs/toolkit RTK Query
---

# Expo Router feature screen (RTK Query)

Same `app/` + `features/` split as `expo-router-zustic-screen` — this skill
only differs in the **data layer**. Check the project's `package.json`
first: if it has `@reduxjs/toolkit` and `react-redux`, use this skill; if it
has `zustic`, use `expo-router-zustic-screen` instead. Don't introduce a
second data-fetching library into a project that already picked one.

## Project architecture

```
src/app/                          ROUTING ONLY — file path = URL path
  (stack)/<name>/index.tsx          each file is a 1–2 line re-export:
                                     import Screen from "@/src/features/<name>/..."
                                     export default () => <Screen/>
  _layout.tsx                       root stack layout, wraps the tree in <Provider store={store}>

src/features/<name>/              ALL real UI + logic lives here
  <name>-screen.tsx                 the actual screen component
  api.ts                            api.injectEndpoints({...}) — this
                                     feature's endpoints on the shared store
  type-<feature>.ts                 this feature's TS types — see below

src/core/
  rtk/
    store.ts                        configureStore({ reducer: { [api.reducerPath]: api.reducer, ... }, middleware: (gDM) => gDM().concat(api.middleware) })
    api.ts                          single createApi instance, empty endpoints,
                                     tagTypes declared here
    query.ts                        baseQuery: headers (auth token, language) per request
  components/, constance/            shared UI + design tokens
```
Data flow: screen → `useXQuery()`/`useXMutation()` hook (from the feature's
`api.ts`) → shared `api` instance → `baseQuery` (attaches headers) →
backend. Unlike the `zustic/query` variant, RTK Query needs a real Redux
`<Provider>` mounted once at the root (`_layout.tsx`) — it isn't a
drop-in-anywhere hook factory.

## 1. The app/ + features/ split

Identical to the zustic-flavored skill: `src/app/` is routing only, each
route file re-exports a screen from `src/features/`:
```tsx
// src/app/(stack)/my-feature/index.tsx
import MyFeatureScreen from "@/src/features/my-feature/my-feature-screen";

// eslint-disable-next-line react/display-name
export default () => <MyFeatureScreen/>
```
Navigate with `expo-router`'s `router.push('/my-feature')` /
`<Link href="/my-feature">` — no separate route-registry file.

**Declare types in the feature's `type-<feature>.ts`, not inline.** Screen props, an
`api.ts` query/response shape — all go in `type-<feature>.ts` and get imported, not
defined inline next to the function that uses them.

## 2. One-time setup (skip if the store already exists)

```ts
// src/core/rtk/api.ts
import { createApi } from '@reduxjs/toolkit/query/react';
import query from './query';
import { BASE_URL } from '../constance/secret';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: query.baseQuery({ baseUrl: BASE_URL }),
  tagTypes: [],
  endpoints: () => ({}),
});
```
```ts
// src/core/rtk/store.ts
import { configureStore } from '@reduxjs/toolkit';
import { api } from './api';

export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
});
```
```tsx
// src/app/_layout.tsx
import { Provider } from 'react-redux';
import { store } from '@/src/core/rtk/store';

export default function RootLayout() {
  return (
    <Provider store={store}>
      {/* existing Stack/layout */}
    </Provider>
  );
}
```

## 3. Data fetching — feature-local `api.ts`

(Full comparison with `zustic/query`: `shared/server-state-query`.)

Inject endpoints onto the single shared `api` (never call `createApi` again
per feature):
```ts
import { api } from "@src/core/rtk/api";

const myFeatureApi = api.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getMyFeatureData: build.query<MyDataShape, { id: number }>({
      query: ({ id }) => ({ url: "/my-feature", method: "GET", params: { id } }),
    }),
    myAction: build.mutation<{ message: string }, { id: string }>({
      query: (data) => ({ url: "/my-feature/action", method: "POST", body: data }),
    }),
  }),
});

export const { useGetMyFeatureDataQuery, useMyActionMutation } = myFeatureApi;
```
- Query hooks: `{ data, isLoading, isFetching, isError, error, refetch }`.
- Mutation hooks: `[trigger, { data, isLoading, isError, error }]`.
- When a screen needs to combine multiple backend calls or post-process the
  response, use `queryFn` with the injected `baseQuery` instead of a plain
  `query`, checking `.error` on each intermediate result before continuing.
- If the endpoint needs cache invalidation, add a tag to `tagTypes` on the
  shared `api` first, then `providesTags`/`invalidatesTags` on the relevant
  endpoints — don't hand-roll a refetch-after-mutation pattern when the
  built-in tag system covers it.
- Show success/error feedback from the component after awaiting the mutation
  (RTK Query mutations don't have a built-in `onSuccess`/`onError` endpoint
  hook the way `zustic/query` does) — call the shared toast helper there.

## 4. Client-only state

If the project needs state with no server round-trip (a cart draft, wizard
state), add a plain Redux slice (`createSlice` + a reducer in the same
`store.ts`) rather than mixing in `zustic` — pick one state-management
library per project. (Full comparison: `shared/state-management`.)

## 5. Forms / UI conventions

Same as `expo-router-zustic-screen`: `react-hook-form` for input screens
(comparison with `zustic/hook-form`: `shared/form-management`), reuse shared
primitives from `src/core/components/`, pull tokens from
`src/core/constance/`, use the shared toast/alert helpers instead of bespoke
ones.

## Before finishing

```sh
npx tsc --noEmit
npx expo lint
```
`expo start -c` to clear the Metro cache if route changes aren't picked up.

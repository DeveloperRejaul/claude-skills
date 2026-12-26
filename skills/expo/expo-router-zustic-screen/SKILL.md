---
name: expo-router-zustic-screen
description: >
  Add a new route/screen to an Expo Router app that pairs a thin app/ route
  file with a real feature/ implementation, using zustic/query for server
  state and zustic core for client-only state, plus a shared toast helper for
  feedback. Use when adding a screen, tab, or API-backed feature in a project
  built this way.
metadata:
  source-project: drchashi_dealer_app_2.1 (also drchashi_delivery_app_2.1)
  library-docs: zustic.github.io (official zustic docs)
  stack: Expo Router (file-based), zustic + zustic/query, react-hook-form, i18next (optional per project)
---

# Expo Router feature screen (zustic/query)

Check the project's `package.json` first: if it has `zustic`, use this
skill; if it has `@reduxjs/toolkit` + `react-redux` instead, use
`expo-router-rtk-screen`. Both share the same `app/`-is-routing-only,
`features/`-has-the-real-code split — they only differ in the data layer.

## Project architecture

```
src/app/                          ROUTING ONLY — file path = URL path
  (stack)/<name>/index.tsx          each file is a 1–2 line re-export:
                                     import Screen from "@/src/features/<name>/..."
                                     export default () => <Screen/>
  _layout.tsx                       root stack layout

src/features/<name>/              ALL real UI + logic lives here
  <name>-screen.tsx                 the actual screen component
  api.ts                            createApi({...}) from zustic/query —
                                     this feature's SERVER-state endpoints
  <name>-store.ts                   (optional) create() from zustic core —
                                     this feature's CLIENT-only state
  type-<feature>.ts                 this feature's TS types — see below
  pages/                            sub-views/tabs rendered inside one screen
  components/                        feature-local components

src/core/
  utils/query.ts                    shared baseQuery — auth token, language,
                                     and other headers attached centrally
  utils/toast.ts                    showToast() — endpoint onSuccess/onError
                                     call this instead of ad hoc alerts
  middlewares/persist.ts             zustic core middleware — persists a
                                     store's state to AsyncStorage on every set()
  components/, constance/            shared UI + design tokens
```
Two different halves of `zustic` cover two different kinds of state — don't
reach for the wrong one:

| | `zustic` (core) | `zustic/query` |
|---|---|---|
| For | client-only state: a cart draft, a multi-step form, UI toggles | server state: anything fetched from/sent to the backend |
| API | `create<T>((set, get) => ({...}))` | `createApi({ baseQuery, endpoints })` |
| Used via | the hook it returns directly, e.g. `useCartStore()` | auto-generated `use<Name>Query` / `use<Name>Mutation` hooks |
| Persistence | opt-in, via a `Middleware` (see step 4) | built-in time-based cache (`cacheTimeout`), not persisted to disk |

Data flow for server state: screen → a hook from the feature's `api.ts` →
`zustic/query` `createApi` → shared `query.baseQuery` (attaches headers) →
backend; success/error feedback fires from the endpoint's own
`onSuccess`/`onError`, not from the component after the call resolves. The
`app/` tree's only job is mapping a URL to a feature screen — real logic that
lands in `app/` is misplaced.

## 1. The app/ + features/ split

`src/app/` holds **only routing** — each route file is a 1–2 line re-export
of the real screen from `src/features/`:
```tsx
// src/app/(stack)/my-feature/index.tsx
import MyFeatureScreen from "@/src/features/my-feature/my-feature-screen";

// eslint-disable-next-line react/display-name
export default () => <MyFeatureScreen/>
```
Never put real logic directly in `src/app/` — a route file that isn't a thin
re-export like the one above is a sign the code landed in the wrong place.

1. Create `src/app/(stack)/<name>/index.tsx` as the thin re-export shown
   above. Use a nested folder + `_layout.tsx` only if the route needs its own
   stack/tab layout (see `product/_layout.tsx` for a sub-navigator inside one
   feature).
2. Create `src/features/<name>/<name>-screen.tsx` with the actual screen.
3. Navigate with `expo-router`'s `router.push('/my-feature')` /
   `<Link href="/my-feature">` — paths mirror the `app/` folder structure
   directly, there is no separate route-registry file to update.

**Declare types in the feature's `type-<feature>.ts`, not inline.** Screen props, an
`api.ts` query/response shape, a store's state type — all go in `type-<feature>.ts`
and get imported, not defined inline next to the function that uses them.

## 2. Server state — `zustic/query`

(Full comparison with RTK Query: `shared/server-state-query`.)

Each feature that talks to the backend gets its own `api.ts` calling
`createApi` (not RTK Query — a different, much smaller library with a
similar shape):
```ts
import query from "@/src/core/utils/query";
import { showToast } from "@/src/core/utils/toast";
import { createApi } from "zustic/query";

const api = createApi({
  baseQuery: query.baseQuery,
  cacheTimeout: 60 * 1000,        // default 30s if omitted
  endpoints: (builder) => ({
    myAction: builder.mutation<{ data: { message: string } }, { id: string }>({
      query: (data) => ({ url: "/my-feature/action", method: "POST", body: { ...data } }),
      onError(err) { console.log(err); },
      async onSuccess(data) {
        showToast({ title: "Success", message: data?.data?.message || "Action performed successfully", type: "success" });
      },
    }),
    getMyFeature: builder.query<MyData, { id: string }>({
      query: ({ id }) => ({ url: `/my-feature/${id}` }),
    }),
  }),
});

export const { useMyActionMutation, useGetMyFeatureQuery, useLazyGetMyFeatureQuery } = api;
```
- **Queries** (`use<Name>Query(arg, options?)`) fetch on mount and return
  `{ data, isLoading, isError, isSuccess, error, reFetch }` — note it's
  `reFetch`, not `refetch`. Pass `{ skip: !someCondition }` to hold off until
  a prerequisite (like a route param) is available.
- **Lazy queries** (`useLazy<Name>Query()`) never auto-fetch — use them for
  on-demand lookups (search-as-you-type, a button-triggered fetch) instead of
  `skip`-gating a normal query that logically should never run on mount.
  Returns `[trigger, state]`; `trigger(arg)` resolves to `{ data }` or
  `{ error }`.
- **Mutations** (`use<Name>Mutation()`) return `[execute, state]`, same
  shape as the RTK Query flavor. Use `onError`/`onSuccess` on the endpoint
  itself for toast feedback rather than handling it ad hoc in the component
  after calling the hook.
- Every hook — query, lazy query, or mutation — also exposes a static
  `.initiate(arg)` for firing it outside a component (prefetch on hover,
  logout cleanup, one endpoint calling another): `api.useGetUserQuery.initiate({ id })`.
- Cache invalidation utilities live on `api.utils`: `invalidateTags(tags)`
  (clears cache for endpoints whose `providesTags` match — confirm the exact
  `providesTags`/`invalidatesTags` field shape against the installed
  version's types before relying on it, it isn't fully spelled out in the
  public docs), `resetApiState()` (full cache clear — call on logout),
  `refetchQuery`, `updateQueryData` (optimistic updates), `getApiDraftData`
  (read cached data without triggering a fetch).
- Auth/locale headers are centralized in `src/core/utils/query.ts`
  (`x-access-token`, `Authorization: Bearer`, `language`) — don't set them
  per-endpoint.

## 3. Client-only state — `zustic` core

(Full comparison with Redux Toolkit: `shared/state-management`.)

For state that never touches the backend directly — a cart draft, a
multi-step form's in-progress values, a UI toggle shared across a few
components — use plain `zustic`, not a Context or prop drilling:
```ts
// src/features/agro-shop/store/cart-store.ts
import { create } from "zustic";

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  add: (item) => set((state) => ({ items: [...state.items, item] })),
  remove: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
}));
```
Use it like any hook: `const { items, add } = useCartStore();`. If the store
needs to survive an app restart, wrap it with the project's `persist`
middleware (`src/core/middlewares/persist.ts`) rather than writing ad hoc
`AsyncStorage` calls in the store itself:
```ts
import { persist } from "@src/core/middlewares/persist";

export const useCartStore = create<CartState>(
  (set, get) => ({ ...initialState }),
  [persist("cart_v1")],
);
```
Don't reach for `zustic/query` (or a mutation hook) to hold state that has no
server round-trip — that's what the core `create()` is for.

## 4. Forms

`react-hook-form` is the standard for input screens — reuse existing shared
input/select components from `src/core/components/` rather than raw
`TextInput`, so validation/error display stays consistent. (Comparison with
`zustic/hook-form`, for new projects: `shared/form-management`.)

## 5. i18n (only if the project has `i18next`/`react-i18next`)

Not every project on this stack has it wired up (e.g. the delivery variant of
this app drops `i18next` entirely) — check the target project's
`package.json` before assuming it's available. Where present, add new keys to
the project's translation resources and use `useTranslation()` rather than
hardcoding Bangla/English strings. (Comparison with `zustic/i18n`: `shared/i18n`.)

## 6. UI conventions

- Reuse shared primitives in `src/core/components/` (button, container,
  header, loading provider, flash list wrapper, etc.) before writing new
  ones.
- Pull colors/spacing/typography from `src/core/constance/` (that folder name
  is intentional in this codebase — don't "fix" the spelling).
- Feedback via the shared `showToast` helper, not a bespoke alert, for
  success/error messaging; use the shared native-alert helper for
  confirmations.

## Before finishing

```sh
npx tsc --noEmit
npx expo lint
```
`expo start -c` to clear the Metro cache if route changes aren't picked up.

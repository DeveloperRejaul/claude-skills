---
name: server-state-query
description: >
  Fetch/mutate backend data using either Redux Toolkit Query (RTK Query) or
  zustic/query — the two server-state options available across these
  Next.js/React Native/Expo projects. Use when adding any screen or component
  that reads from or writes to an API. For state with no backend origin, use
  the `state-management` skill instead.
metadata:
  library-docs: zustic.github.io/docs/tutorial-extras/query-* (official zustic docs)
  stack: Next.js / React Native / Expo — @reduxjs/toolkit/query or zustic/query
---

# Server state / data fetching — RTK Query vs zustic/query

## Which one does this project use?

```sh
grep -E '"@reduxjs/toolkit"|"zustic"' package.json
```
Don't introduce the second into a project that already picked one — see the
per-stack skills for the concrete file layout each expects:
`react-native-rtk-screen`, `expo-router-rtk-screen` (RTK Query),
`expo-router-zustic-screen` (zustic/query). This skill covers the API
surface itself; those cover where the files go.

| | RTK Query | `zustic/query` |
|---|---|---|
| Bundle size | large (part of `@reduxjs/toolkit`) | tiny |
| Needs a `<Provider>` | yes | no |
| Setup | `createApi` + `configureStore` + middleware | `createApi` alone |
| Query hook return | `{ data, isLoading, isFetching, isError, error, refetch }` | `{ data, isLoading, isError, isSuccess, error, reFetch }` — note the capital F |
| Mutation hook return | `[trigger, state]` | `[trigger, state]` — same shape |
| Endpoint success/error hook | none built-in — handle in the component after `await` | `onSuccess`/`onError` **on the endpoint itself** |
| Lazy queries | `useLazyXQuery()` | `useLazyXQuery()` — same name |
| Imperative call outside components | `store.dispatch(api.endpoints.x.initiate(arg))` | `api.useXQuery.initiate(arg)` — no store/dispatch needed |
| Cache invalidation | `tagTypes` + `providesTags`/`invalidatesTags` | `api.utils.invalidateTags([...])` — same tag-matching idea; confirm the exact `providesTags` field shape against the installed version's types, it isn't fully spelled out in the public docs |
| Cache duration | no built-in TTL (tag-driven instead) | `cacheTimeout` (default 30s), time-based |
| Full cache reset | `api.util.resetApiState()` | `api.utils.resetApiState()` |
| Already used here | `drchashi_app_2.1` | Expo dealer/delivery apps |

## RTK Query

```ts
export const api = createApi({
  reducerPath: 'api',
  baseQuery: query.baseQuery({ baseUrl: BASE_URL }),
  tagTypes: ['USER'],
  endpoints: () => ({}),
});
```
Each feature injects into the shared instance:
```ts
const featureApi = api.injectEndpoints({
  overrideExisting: true,
  endpoints: (build) => ({
    getUser: build.query<User, { id: string }>({
      query: ({ id }) => ({ url: `/users/${id}` }),
      providesTags: (_r, _e, { id }) => [{ type: 'USER', id }],
    }),
    updateUser: build.mutation<User, Partial<User> & { id: string }>({
      query: ({ id, ...patch }) => ({ url: `/users/${id}`, method: 'PATCH', body: patch }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'USER', id }],
    }),
  }),
});
```
Needs `configureStore({ reducer: { [api.reducerPath]: api.reducer }, middleware: (gDM) => gDM().concat(api.middleware) })`
and a `<Provider store={store}>` mounted once at the app root — RTK Query
hooks don't work without it. No per-endpoint `onSuccess`/`onError`; show
feedback in the component after `await trigger(arg)` resolves.

## `zustic/query`

```ts
import { createApi } from 'zustic/query';

const api = createApi({
  baseQuery: query.baseQuery,
  cacheTimeout: 60 * 1000,          // default 30s
  endpoints: (builder) => ({
    getUser: builder.query<User, { id: string }>({
      query: ({ id }) => ({ url: `/users/${id}` }),
    }),
    updateUser: builder.mutation<User, Partial<User> & { id: string }>({
      query: ({ id, ...patch }) => ({ url: `/users/${id}`, method: 'PATCH', body: patch }),
      onError(err) { console.log(err); },
      async onSuccess(data) { showToast({ type: 'success', message: 'Saved' }); },
    }),
  }),
});

export const { useGetUserQuery, useLazyGetUserQuery, useUpdateUserMutation } = api;
```
No provider, no store wiring — `createApi`'s output is used directly.
- **Queries** fetch on mount; pass `{ skip: true }` to hold off until a
  precondition is met. Returns `{ data, isLoading, isError, isSuccess, error, reFetch }`.
- **Lazy queries** (`useLazyXQuery()`) never auto-fetch; call `trigger(arg)`
  on demand (search-as-you-type, a button). Prefer this over `skip` when the
  query should *never* run on mount, not just wait for a condition.
- **Mutations** return `[execute, state]`; put feedback in `onSuccess`/
  `onError` on the endpoint definition, not after the `await` in the
  component.
- `.initiate(arg)` on every generated hook fires the same logic (caching,
  middleware, plugins included) outside a component — prefetch-on-hover,
  logout cleanup, one endpoint calling another.
- `transformResponse`/`transformError` on an endpoint normalize the raw
  response/error shape before it reaches the hook.
- Cache utilities live on `api.utils`: `invalidateTags(tags)`,
  `resetApiState()`, `refetchQuery`, `updateQueryData` (optimistic updates),
  `getApiDraftData` (peek at cached data without fetching).

## Shared conventions regardless of library

- One `createApi` instance per app; features inject/extend endpoints into it
  rather than creating a second instance.
- Centralize auth/locale headers in one `baseQuery` (`src/core/utils/query.ts`
  or `src/core/rtk/query.ts`) — never set them per-endpoint.
- Never hold server-fetched data in a separate `state-management` store
  "for convenience" — that duplicates the caching/loading-state machinery
  either library already gives the hook for free.

## Before finishing

Confirm the endpoint's loading/error states are actually rendered (a
`ScreenLoadingContainer`-style wrapper or equivalent) rather than assuming
the first render already has `data` — both libraries resolve asynchronously
even when the response is served from cache.

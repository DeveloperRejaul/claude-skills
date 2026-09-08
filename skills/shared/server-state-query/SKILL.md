---
name: server-state-query
description: >
  Fetch/mutate backend data using RTK Query, zustic/query, or TanStack Query
  — the server-state options seen across Next.js/React Native/Expo projects.
  Use when adding any screen or component that reads from or writes to an
  API. For state with no backend origin, use the `state-management` skill
  instead.
metadata:
  library-docs: zustic.github.io/docs/tutorial-extras/query-* (official zustic docs); tanstack.com/query (official TanStack docs)
  stack: Next.js / React Native / Expo — @reduxjs/toolkit/query, zustic/query, or @tanstack/react-query
---

# Server state / data fetching — RTK Query vs zustic/query vs TanStack Query

## Which one does this project use?

```sh
grep -E '"@reduxjs/toolkit"|"zustic"|"@tanstack/react-query"' package.json
```
Don't introduce a second one into a project that already picked one — see
the per-stack skills for the concrete file layout each expects:
`react-native-rtk-screen`, `expo-router-rtk-screen` (RTK Query),
`expo-router-zustic-screen` (zustic/query). This skill covers the API
surface itself; those cover where the files go. TanStack Query has no
dedicated per-stack skill here — it's not tied to a particular routing
convention, wire it into whichever screen-scaffolding skill the project uses.

For a project with **no existing choice**: TanStack Query is the most widely
adopted option industry-wide today (framework-agnostic, largest ecosystem,
first-class Next.js Server Component support via prefetch + hydration) —
default to it unless there's a specific reason to prefer one of the other
two (e.g. the project is already all-in on Redux for other state, or wants
`zustic`'s near-zero bundle size across the board).

| | RTK Query | `zustic/query` | TanStack Query |
|---|---|---|---|
| Bundle size | large (part of `@reduxjs/toolkit`) | tiny (~1–2KB) | medium |
| Needs a `<Provider>` | yes (Redux) | no | yes (`QueryClientProvider`) |
| Setup | `createApi` + `configureStore` + middleware | `createApi` alone | `new QueryClient()` + provider |
| Query hook | `useXQuery()` per generated endpoint | `useXQuery()` per generated endpoint | `useQuery({ queryKey, queryFn })` — no codegen, called directly per component |
| Query hook return | `{ data, isLoading, isFetching, isError, error, refetch }` | `{ data, isLoading, isError, isSuccess, error, reFetch }` — note the capital F | `{ data, isPending, isFetching, isError, error, refetch }` |
| Mutation | `useXMutation()` → `[trigger, state]` | `useXMutation()` → `[trigger, state]` | `useMutation({ mutationFn })` → `{ mutate, mutateAsync, isPending, ... }` |
| Endpoint success/error hook | none built-in — handle after `await` | `onSuccess`/`onError` **on the endpoint** | `onSuccess`/`onError`/`onSettled` on the `useMutation` call itself |
| Lazy/on-demand query | `useLazyXQuery()` | `useLazyXQuery()` | `useQuery({ enabled: false })` + call `refetch()`, or `useQueryClient().fetchQuery(...)` imperatively |
| Cache invalidation | `tagTypes` + `providesTags`/`invalidatesTags` | `api.utils.invalidateTags([...])` | `queryClient.invalidateQueries({ queryKey })` — keys are plain arrays, no tag system |
| Cache duration | no built-in TTL (tag-driven) | `cacheTimeout` (default 30s) | `staleTime` (default 0 — refetches on every mount unless set) |
| Requires codegen'd endpoints | yes (`createApi` + `injectEndpoints`) | yes (`createApi` + `injectEndpoints`) | no — any component can call `useQuery` inline with its own key |
| Already seen in | `drchashi_app_2.1` | Expo dealer/delivery apps | — (the general public default) |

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

## TanStack Query

No `createApi`/codegen step — install a client once, call `useQuery`/
`useMutation` directly wherever a component needs data:
```tsx
// app/providers.tsx (Next.js) or App.tsx (RN/Expo)
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60 * 1000 } },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```
```ts
// features/users/api.ts — plain async functions, not a generated hook factory
export async function fetchUser(id: string): Promise<User> {
  const res = await fetch(`/api/users/${id}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function updateUser(id: string, patch: Partial<User>): Promise<User> {
  const res = await fetch(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
```
```tsx
// in a component
const { data, isPending, isError, error } = useQuery({
  queryKey: ['user', userId],
  queryFn: () => fetchUser(userId),
  enabled: !!userId,   // the on-demand/"skip" equivalent
});

const { mutate, isPending: isSaving } = useMutation({
  mutationFn: (patch: Partial<User>) => updateUser(userId, patch),
  onSuccess: (updated) => {
    queryClient.setQueryData(['user', userId], updated);   // update cache directly
    queryClient.invalidateQueries({ queryKey: ['users'] }); // or just refetch related lists
  },
});
```
- **Query keys are plain arrays** (`['user', userId]`), not a tag system —
  invalidate anything matching a key prefix with
  `queryClient.invalidateQueries({ queryKey: ['user'] })`. This is more
  flexible than tags but relies on consistent key naming across the app; a
  typo'd key silently creates a separate, never-invalidated cache entry.
- No generated hooks — every `useQuery` call site owns its own `queryKey`
  and `queryFn`, so wrap common ones in a small custom hook
  (`useUserQuery(id)` calling `useQuery({...})` internally) rather than
  repeating the key/fn pair at every call site.
- **Next.js App Router**: prefetch on the server and hydrate on the client
  for the fastest first paint —
  ```tsx
  // Server Component
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({ queryKey: ['user', id], queryFn: () => fetchUser(id) });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <UserProfile id={id} />   {/* a Client Component calling useQuery with the same key */}
    </HydrationBoundary>
  );
  ```
  This is TanStack Query's strongest advantage over the other two options in
  a Next.js project specifically — neither RTK Query nor `zustic/query` has
  an equivalent server-prefetch/hydration story.
- DevTools (`@tanstack/react-query-devtools`) are worth installing in
  development for any project using this library — there's no Redux
  DevTools equivalent otherwise visible into the cache.

## Shared conventions regardless of library

- One `createApi` instance (RTK Query/`zustic/query`) or one `QueryClient`
  (TanStack Query) per app; features inject/extend into it rather than
  creating a second instance.
- Centralize auth/locale headers in one place (a shared `baseQuery`, or a
  shared `fetch` wrapper every TanStack `queryFn` calls through) — never set
  them per-endpoint or per-call-site.
- Never hold server-fetched data in a separate `state-management` store
  "for convenience" — that duplicates the caching/loading-state machinery
  either library already gives the hook for free.

## Before finishing

Confirm the endpoint's loading/error states are actually rendered (a
`ScreenLoadingContainer`-style wrapper or equivalent) rather than assuming
the first render already has `data` — both libraries resolve asynchronously
even when the response is served from cache.

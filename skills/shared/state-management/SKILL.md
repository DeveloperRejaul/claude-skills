---
name: state-management
description: >
  Add or extend client-only (non-server) state using either Redux Toolkit or
  zustic core — the two state-management options available across these
  Next.js/React Native/Expo projects. Use when a feature needs state shared
  across components with no server round-trip (a cart draft, a wizard's
  in-progress values, a UI toggle, a theme/session flag). For data that comes
  from a backend, use the `server-state-query` skill instead.
metadata:
  library-docs: zustic.github.io (official zustic docs, core API)
  stack: Next.js / React Native / Expo — Redux Toolkit or zustic
---

# State management — Redux Toolkit vs zustic (core)

## Which one does this project use?

```sh
grep -E '"@reduxjs/toolkit"|"zustic"' package.json
```
Don't add the second library to a project that already committed to one —
`drchashi_app_2.1` mixes them (RTK **Query** for server state, plain
`zustic` for a couple of client-only stores like the cart draft) but that's
a deliberate split by *kind of state* (see `server-state-query`), not two
competing ways to hold the same state. If a project has neither yet, `zustic`
is the lighter default for anything short of app-wide, many-slice state.

| | Redux Toolkit (`createSlice`) | `zustic` (core) |
|---|---|---|
| Bundle size | ~6KB (+ react-redux) | ~500B, zero dependencies |
| Setup | `configureStore`, a `<Provider>` at the root, one slice file per domain | `create()` call per store, no provider, no root wiring |
| API | `state`, `dispatch(action)`, reducers + action creators | `set(partial)` / `set(state => partial)`, `get()` inside actions |
| Access outside components | `store.dispatch` / `store.getState()` | `get()` inside the store's own actions; the hook itself is only for components |
| Middleware | thunk/saga/RTK-Query middleware chain | a `Middleware<T>[]` array — logger/persist/validate, same shape as the query lib's `baseQuery` wrapping |
| DevTools | Redux DevTools, mature | none built-in |
| Already used here | `drchashi_app_2.1` (alongside RTK Query) | `drchashi_app_2.1` (cart store), Expo dealer/delivery apps |

## `zustic` (core)

```ts
import { create } from 'zustic';

interface CartState {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (id: string) => void;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  add: (item) => set((state) => ({ items: [...state.items, item] })),
  remove: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
}));
```
- `create<T>(initializer, middlewares?)` — the initializer receives `set` and
  `get`, returns the store's initial state + actions. Called once at module
  scope, exported as a hook.
- `set(partial)` (object) or `set(state => partial)` (functional, when the
  update depends on prior state) — synchronous, no manual immutability
  helper needed beyond normal spread syntax.
- `get()` reads current state from inside an action — use it to avoid stale
  closures in async actions (`fetchData: async () => { await x(); const s = get(); ... }`).
- Use it in a component exactly like any hook: `const { items, add } = useCartStore();`
  or subscribe to one field: `const items = useCartStore(s => s.items)`.
- **Keep state flat.** Deeply nested state (`user.profile.personal.name`)
  fights `set`'s shallow-merge model — prefer several flat stores or a flat
  shape within one store over nesting.

### Middleware — logging, persistence, validation

```ts
const logger = (set, get) => (next) => async (partial) => {
  console.log('before:', get());
  await next(partial);
  console.log('after:', get());
};

export const useCartStore = create<CartState>(
  (set, get) => ({ ...initialState }),
  [logger, persist('cart_v1')],   // array — composed in order
);
```
This project's own persistence middleware lives at
`src/core/middlewares/persist.ts` (writes the store to `AsyncStorage`/local
storage on every `set`) — reuse it rather than writing ad hoc storage calls
inside a store's actions:
```ts
export const persist = <T extends object>(key: StorageKey): Middleware<T> =>
  (_set, get) => (next) => (partial) => {
    next(partial);
    storage.setItem(key, JSON.stringify(get()));
  };
```

## Redux Toolkit (`createSlice` + `configureStore`)

Standard usage — nothing project-specific to relearn:
```ts
// core/rtk/cartSlice.ts
import { createSlice } from '@reduxjs/toolkit';

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] as CartItem[] },
  reducers: {
    add: (state, action) => { state.items.push(action.payload); },   // Immer under the hood
    remove: (state, action) => { state.items = state.items.filter(i => i.id !== action.payload); },
  },
});

export const { add, remove } = cartSlice.actions;
export default cartSlice.reducer;
```
Register the slice's reducer in `configureStore({ reducer: { cart: cartReducer, [api.reducerPath]: api.reducer } })`
alongside any RTK Query `api` reducer (see `server-state-query`), and read/
dispatch with `useSelector`/`useDispatch` inside components. Needs a
`<Provider store={store}>` mounted once at the app root — unlike `zustic`,
which needs no provider at all.

## Before finishing

Whichever library: don't model server-fetched data as a manually-managed
store (a `createSlice` you `dispatch` into after a `fetch`, or a `zustic`
store you `set()` from a `useEffect`) — that duplicates what the
`server-state-query` skill's caching/loading-state machinery already gives
you for free. Reach for this skill only for state with no backend origin.

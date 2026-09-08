---
name: expo-router-basics
description: >
  Set up or extend routing in an Expo project using standard, vanilla Expo
  Router — file-based routes, layouts, typed routes, no custom app/+features
  split and no particular data-fetching library assumed. Use this for any
  general-purpose Expo project; use `expo-router-zustic-screen` or
  `expo-router-rtk-screen` instead only if the project already follows one of
  those specific patterns.
metadata:
  stack: Expo, expo-router
  audience: general-purpose — not tied to any specific project
---

# Expo Router basics (vanilla file-based routing)

In stock Expo Router, the file **is** the screen — there's no separate
`app/` (routing) + `features/` (implementation) split unless a project has
deliberately added one. Start simple; introduce a `features/` split later
only once screens grow large enough to need feature-local sub-components,
hooks, and API calls organized outside the route file itself.

## Project architecture

```
app/
  _layout.tsx            Root layout — wraps every screen (theme, providers, Stack/Tabs)
  index.tsx               Route "/" 
  (tabs)/                 A route GROUP — the parens are stripped from the URL,
    _layout.tsx             this group's own layout (a Tabs navigator)
    home.tsx                 Route "/home" inside the tab bar
    profile.tsx               Route "/profile" inside the tab bar
  posts/
    index.tsx               Route "/posts" — a list
    [id].tsx                 Route "/posts/:id" — a dynamic segment
    _layout.tsx               (optional) a Stack scoped to just this segment
  +not-found.tsx           404 fallback
```
Every file under `app/` that default-exports a component becomes a route
automatically — there's no route-registry file to keep in sync, unlike a
`@react-navigation` project with a hand-written navigator.

## 1. Install

```sh
npx create-expo-app@latest my-app   # already includes expo-router
```
Adding it to an existing bare Expo project instead: `npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar`,
then set `"main": "expo-router/entry"` in `package.json` and add the
`expo-router` plugin to `app.json`'s `"plugins"`.

## 2. Root layout

```tsx
// app/_layout.tsx
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="posts/[id]" options={{ title: 'Post' }} />
    </Stack>
  );
}
```
A `_layout.tsx` is how you attach a navigator (`Stack`, `Tabs`, `Drawer`) to
everything inside that folder — a folder with no `_layout.tsx` just falls
through to its parent's layout.

## 3. A route group with its own tab bar

```tsx
// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
```
`(tabs)` (parens) groups routes for layout purposes without adding a `/tabs`
segment to the actual URL — `app/(tabs)/home.tsx` is reachable at `/home`,
not `/tabs/home`.

## 4. Dynamic routes and params

```tsx
// app/posts/[id].tsx
import { useLocalSearchParams } from 'expo-router';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Text>Post {id}</Text>;
}
```
Enable typed routes in `app.json` so `useLocalSearchParams`/`<Link href>`
are checked against the actual file structure at build time:
```json
{ "expo": { "experiments": { "typedRoutes": true } } }
```

## 5. Navigating

```tsx
import { Link, router } from 'expo-router';

// Declarative — renders an <a>-like element, preferred inside JSX
<Link href="/posts/42">View post</Link>
<Link href={{ pathname: '/posts/[id]', params: { id: '42' } }}>View post</Link>

// Imperative — inside a handler
router.push('/posts/42');
router.back();
router.replace('/login');   // no back-stack entry, e.g. after auth
```
Prefer `<Link>` for anything rendered as part of the UI (it's accessible and
supports long-press-to-preview on the web build); reach for `router.push`
inside event handlers where a `<Link>` doesn't fit naturally (after an async
action completes, for instance).

## 6. Protecting routes / auth redirect

```tsx
// app/_layout.tsx
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../hooks/useAuth';

export default function RootLayout() {
  const { isSignedIn, isLoading } = useAuth();
  if (isLoading) return null;               // or a splash screen
  if (!isSignedIn) return <Redirect href="/login" />;
  return <Stack />;
}
```
For a partially-public app, scope the check to a route group instead of the
whole root layout — put protected routes under `app/(app)/_layout.tsx` with
the redirect, and public ones (login, marketing) under a sibling
`app/(public)/` group with no such check.

## 7. Where to put data fetching and shared state

Vanilla Expo Router has no opinion here — pick a data layer per the
`shared/server-state-query` skill (TanStack Query, RTK Query, or
`zustic/query`) and a state layer per `shared/state-management`, and colocate
each route's fetching logic in a plain hook/module next to the screen (or
under a `features/` folder once that's warranted) rather than inline in the
route file for anything beyond a trivial screen.

## Before finishing

```sh
npx tsc --noEmit
npx expo lint
```
`npx expo start -c` to clear the Metro cache if a new route isn't picked up
— Expo Router's file-based resolution is generated at bundle time.

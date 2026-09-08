---
name: react-navigation-basics
description: >
  Set up or extend navigation in a bare React Native project using the
  standard React Navigation hooks-based API (native-stack + bottom-tabs) — no
  custom imperative router class, no static-API navigator. Use this for any
  general-purpose bare RN project; use `react-native-rtk-screen` or
  `react-native-static-nav-screen` instead only if the project already
  follows one of those specific patterns.
metadata:
  stack: React Native (bare), @react-navigation/native, @react-navigation/native-stack, @react-navigation/bottom-tabs
  audience: general-purpose — not tied to any specific project
---

# React Navigation basics (standard hooks-based API)

This is the pattern React Navigation's own docs lead with — the right
default for a new project with no existing convention to match. If the
project already has an imperative `router` class or the static-API
navigator, follow that instead of introducing a third style.

## Project architecture

```
App.tsx                     NavigationContainer at the root, wraps everything

src/
  navigation/
    RootNavigator.tsx          createNativeStackNavigator — top-level stack
    MainTabs.tsx                 createBottomTabNavigator — nested inside the stack
    types.ts                     RootStackParamList, MainTabParamList — the
                                  single source of truth for every route + its params
  screens/
    HomeScreen.tsx
    DetailsScreen.tsx
```
Data flow for navigation itself: a screen calls `useNavigation()` to get the
navigator prop, or reads `useRoute()`/its own `route` prop for params passed
in — there's no separate imperative class or global ref needed for the
common case (only add a `navigationRef` if something outside a component,
like a push-notification handler, needs to navigate).

## 1. Install

```sh
npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context
```
iOS: `cd ios && pod install`. `react-native-screens` needs
`enableScreens()` called once (import `react-native-screens` at the top of
`App.tsx` — recent versions auto-enable it, but check the installed
version's own setup notes if screens don't render natively).

## 2. Type every route up front

```ts
// src/navigation/types.ts
export type RootStackParamList = {
  Main: undefined;
  Details: { itemId: string; title?: string };
};

export type MainTabParamList = {
  Home: undefined;
  Profile: undefined;
};
```
Declare a param list **before** writing the screens that use it — retrofitting
types onto an already-large navigator is far more tedious than starting with
them.

## 3. Stack navigator

```tsx
// src/navigation/RootNavigator.tsx
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import MainTabs from './MainTabs';
import DetailsScreen from '../screens/DetailsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="Details" component={DetailsScreen} />
    </Stack.Navigator>
  );
}
```
```tsx
// App.tsx
import { NavigationContainer } from '@react-navigation/native';
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
  return (
    <NavigationContainer>
      <RootNavigator />
    </NavigationContainer>
  );
}
```

## 4. Bottom tabs nested inside the stack

```tsx
// src/navigation/MainTabs.tsx
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { MainTabParamList } from './types';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
```

## 5. Reading and writing params in a screen

```tsx
// src/screens/HomeScreen.tsx
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();

  return (
    <Button
      title="View details"
      onPress={() => navigation.navigate('Details', { itemId: '42' })}
    />
  );
}
```
```tsx
// src/screens/DetailsScreen.tsx — typed props instead of the useNavigation() generic
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Details'>;

export default function DetailsScreen({ route, navigation }: Props) {
  const { itemId, title } = route.params;
  return <Text>{title ?? itemId}</Text>;
}
```
Prefer the typed-props form (`NativeStackScreenProps<..., 'RouteName'>`) for
a screen registered directly in a navigator — it types `route.params`
without a generic on every `useRoute()` call. Reach for
`useNavigation<Nav>()`'s generic only in a component that isn't itself a
registered screen (e.g. a shared header button).

## 6. Navigating from outside a component (optional)

Only needed for something with no React tree of its own — a push-notification
tap handler, a deep-link listener set up before the app mounts:
```tsx
// src/navigation/navigationRef.ts
import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigate<RouteName extends keyof RootStackParamList>(
  name: RouteName,
  params?: RootStackParamList[RouteName],
) {
  if (navigationRef.isReady()) navigationRef.navigate(name as any, params as any);
}
```
```tsx
<NavigationContainer ref={navigationRef}>...</NavigationContainer>
```
Don't reach for this pattern by default inside components — it exists
specifically for call sites that have no `navigation` prop or `useNavigation()`
available, not as a general substitute for them.

## Before finishing

```sh
npx tsc --noEmit
```
Confirm deep-linking (if the app has any) still resolves after adding a
route — a new screen needs a matching entry in `NavigationContainer`'s
`linking` config to be reachable from a URL, registering it in the navigator
alone isn't enough.

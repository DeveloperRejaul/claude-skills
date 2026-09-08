---
name: react-native-turbo-module
description: >
  Add a new native method to a React Native TurboModule library (Codegen spec
  + native implementation + JS wrapper). Use when extending a native module
  package like a hardware/serial/bluetooth/sensor bridge with a new function
  or event.
metadata:
  source-project: react-native-usb-serial
  stack: react-native-builder-bob, TurboModules (Codegen), Kotlin (Android) / Swift-ObjC (iOS)
---

# React Native TurboModule — add a native method

## Project architecture

```
Consuming RN app
      │  import { myMethod } from '@scope/package'
      ▼
src/index.tsx              public JS surface — thin, typed wrapper functions
      │  forwards to the native module object
      ▼
src/Native<Module>.ts       Codegen Spec interface — the typed contract;
      │                      TurboModuleRegistry.getEnforcing('ModuleName')
      │                      generates the JS↔native bridge from this file
      ▼
android/.../XxxModule.kt    native implementation — Promise-based methods,
ios/ (if supported)          ReadableMap/WritableMap conversions, optional
                              event emission back to JS
```
Three files change together for every new capability (spec → wrapper →
native); the package's own `example/` app is the integration test, since
Codegen mismatches often only surface at runtime, not at compile time.

## The three places a new method touches

```
src/NativeUsbSerial.ts   # Codegen spec — the contract
src/index.tsx            # public JS wrapper — what consumers import
android/.../XxxModule.kt # native implementation (and ios/ equivalent if supported)
```

## 1. Codegen spec (`src/Native<Module>.ts`)

Add the method to the `Spec extends TurboModule` interface, with a JSDoc
comment above it (every method has one — this is also the module's only real
API doc):
```ts
export interface Spec extends TurboModule {
  /**
   * One-line description of what this does and when to use it.
   */
  myNewMethod(arg: string, options?: MyOptions): Promise<MyResult>;
}
```
- Async operations return `Promise<T>` (bridged to a native `Promise`
  callback) — don't invent a callback-pair signature.
- Plain data in/out uses plain TS types (`number`, `string`, arrays, flat
  object types) — Codegen can't marshal arbitrary classes.
- If the platform doesn't support this feature (e.g. Android-only hardware
  access), keep the method in the shared `Spec` but have the JS wrapper (or
  `getModule()`) branch on `Platform.OS` rather than throwing at import time.

## 2. Public JS wrapper (`src/index.tsx`)

One small function per native method, re-exporting the type and forwarding
straight to the native module — no logic lives here beyond that:
```ts
/**
 * Same one-line description as the spec — keep them in sync.
 */
export function myNewMethod(arg: string, options?: MyOptions): Promise<MyResult> {
  return NativeModule.myNewMethod(arg, options);
}
```
This file is the package's actual public surface — types re-exported from the
spec file should be re-exported here too so consumers only ever import from
the package root.

## 3. Native implementation

Android (Kotlin), matching the existing module's shape:
```kotlin
override fun myNewMethod(arg: String, options: ReadableMap?, promise: Promise) {
  try {
    // ... do the work ...
    promise.resolve(result)
  } catch (e: Exception) {
    promise.reject("ERR_MY_NEW_METHOD", e.message, e)
  }
}
```
- Every Codegen `Promise<T>` return becomes a trailing `Promise` param that
  you `resolve`/`reject` — never let an exception escape uncaught.
- `ReadableMap`/`WritableMap`/`WritableArray` conversions for object/array
  params — reuse the module's existing `readableMapToX` / `xToMap` helper
  functions rather than writing new inline conversion code.
- If the module fires events back to JS (e.g. streaming reads), reuse the
  existing `sendEvent(eventName, data)` helper and document the event name +
  payload shape in the JS wrapper's JSDoc, since Codegen doesn't type events.
- Implement (or explicitly no-op with a clear error) the iOS side too if the
  package claims iOS support — check the existing module for whether iOS is
  actually implemented or intentionally Android-only.

## 4. Wire it into the example app

Add a call site under `example/src/examples/` (or the relevant existing
example screen) so the new method is exercised end-to-end, matching the style
of the existing examples (`DeviceManagementExample.tsx`,
`SerialCommunicationExample.tsx`, etc.).

## Before finishing

```sh
yarn typecheck   # tsc
yarn lint
yarn test
yarn prepare     # bob build — regenerates lib/ from src/
```
Then run the example app on-device to confirm the new native path actually
executes (a TurboModule method with a typo in the spec often still compiles
but fails at runtime with a codegen/registration error, not a type error).

## Boundaries

- Don't add a new native dependency (Gradle/CocoaPods) without confirming —
  it changes the consuming app's install footprint.
- Don't change the module name registered in `TurboModuleRegistry.getEnforcing('X')`
  — it's wired to generated Codegen bindings and native package registration
  in lockstep.

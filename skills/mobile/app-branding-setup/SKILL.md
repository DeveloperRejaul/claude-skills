---
name: app-branding-setup
description: >
  Fast-track the branding/config layer of a new (or rebranding) React Native
  or Expo app — typography, colors, sizes, fonts, icons, images/logo, app
  name, .env setup, package.json scripts, and EAS config. Use right after
  `new-react-native-project` (or an Expo equivalent) when the app needs to
  look and build like a real product, not a template.
metadata:
  source-projects: drchashi_app_2.1, photo-frame-app (bare RN), drchashi_dealer_app_2.1 (Expo)
  stack: React Native (bare) and Expo — covers where the two setups differ
---

# App branding & config setup (React Native + Expo)

Bare RN and Expo diverge on several of these — each section says which.
Check `package.json` for `"expo"` as a dependency to know which path applies.

## 1. Design tokens — typography, color, size

One file, `as const` objects, everything else imports from it — never
hardcode a hex value or raw pixel number in a screen. Two real shapes seen
across these projects (pick one, don't mix):
```ts
// src/core/theme/theme.ts  (photo-frame-app)
export const colors = { primary: '#0B6B31', textPrimary: '#1C1D1F', ... } as const;
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24 } as const;
export const typography = {
  fontFamily: { regular: 'Poppins-Regular', bold: 'Poppins-Bold', ... },
} as const;
```
```
// src/core/constance/{colors,size,typography,styles}.ts  (drchashi apps — split by concern)
```
Wrap any dimension that must scale with device size through
`react-native-size-matters` (`Size.s`/`Size.vs`/`Size.ms`) rather than a raw
number — see the per-stack screen skills for the full convention.

## 2. Fonts

**Bare RN** — link a font file natively, then reference it by family name in
`StyleSheet`:
```js
// react-native.config.js
module.exports = { assets: ['./src/core/assets/fonts'] };
```
```sh
npx react-native-asset   # copies into android/app/src/main/assets/fonts/ and the iOS bundle
```
Android also needs the files physically present under
`android/app/src/main/assets/fonts/` for a plain `yarn android` to pick them
up without re-running the asset link step. Reference by exact PostScript
name (`'Poppins-SemiBold'`, not `'Poppins'`) in `fontFamily` — get the exact
name from the font file's metadata if text doesn't render in the right
weight. **Any font add/remove needs a native rebuild**, not just a JS reload.

**Expo** — load at runtime, no native rebuild:
```sh
npx expo install expo-font @expo-google-fonts/poppins
```
```tsx
import { useFonts, Poppins_400Regular, Poppins_600SemiBold } from '@expo-google-fonts/poppins';

export default function App() {
  const [loaded] = useFonts({ Poppins_400Regular, Poppins_600SemiBold });
  if (!loaded) return <SplashScreen />;
  return <RootNavigation />;
}
```
For a non-Google custom font file, use `useFonts({ MyFont: require('./assets/fonts/MyFont.ttf') })`
instead of a Google Fonts package.

## 3. Icons

Two real patterns, pick based on volume:

- **Custom hand-authored icon components** (`drchashi_app_2.1`) — each icon
  is its own `.tsx` (SVG converted to a `react-native-svg` component), all
  living in `src/core/assets/icons/`, with a generated barrel file:
  ```js
  // script/icon.js — regenerates src/core/assets/icons/index.ts from the
  // files in that folder (PascalCase export per file, skips index/types)
  ```
  ```sh
  node script/icon.js   # run after adding/removing an icon file
  ```
  Good when the design has a bespoke, limited icon set and you want every
  icon tree-shaken and typed individually.
- **A vector icon library** (`@expo/vector-icons` on Expo, or
  `react-native-vector-icons` on bare RN) — faster for a large, generic icon
  set (Material/Ionicons/Feather etc.) at the cost of bundling icons you
  don't use and a less precise design match. Bare RN needs native linking
  for the font files; Expo bundles `@expo/vector-icons` with no extra setup.

Either way, wrap icons behind a single import point (an `icons.tsx` barrel or
the generated index) so screens never import an icon library directly.

## 4. Images / logo

Convention: `src/core/assets/images/` for shared imagery (logo, splash art,
placeholders), feature-local images live beside the feature that uses them.
Reference via the bundler's static `require('./logo.png')` /
`import logo from './logo.png'` — don't fetch static brand assets from a URL
at runtime. For Expo, the app icon/adaptive icon/splash image paths are
declared once in `app.json` (see step 6) and must be square PNGs at the
sizes Expo's docs specify — resize before committing, don't rely on Expo to
scale a wrong-aspect-ratio source correctly.

## 5. App name

**Bare RN** — renaming after `react-native init` touches multiple files;
`app.json`'s `name`/`displayName` alone does **not** propagate to native
projects on its own:
```
android/app/src/main/res/values/strings.xml   → <string name="app_name">Display Name</string>
ios/<Project>/Info.plist                       → CFBundleDisplayName, CFBundleName
app.json                                       → "name" (package/module name), "displayName"
```
Changing the Android/iOS **package identifier** (not just the display name)
is a bigger, riskier operation (touches Java/Kotlin package paths, Xcode
project settings, Firebase config if present) — treat that as its own task,
not a quick rename.

**Expo** — one place, applied on the next `expo prebuild`/build:
```json
// app.json
{ "expo": { "name": "Dr. Chashi seller", "slug": "drchashiretailer",
  "ios": { "bundleIdentifier": "com.medina.drchashiretailer" },
  "android": { "package": "com.medina.drchashiretailer" } } }
```
`slug` is the Expo project identifier (used in EAS URLs) and is much harder
to change later than `name` — pick it deliberately even for a prototype.

## 6. Expo app.json — icons, splash, permissions in one file

```json
{
  "expo": {
    "icon": "./src/core/assets/images/icon.png",
    "scheme": "myapp",
    "ios": {
      "bundleIdentifier": "com.company.myapp",
      "infoPlist": { "NSCameraUsageDescription": "This app needs camera access" }
    },
    "android": {
      "package": "com.company.myapp",
      "adaptiveIcon": {
        "backgroundColor": "#E6F4FE",
        "foregroundImage": "./src/core/assets/images/adaptive-icon.png"
      }
    },
    "plugins": [
      "expo-router",
      ["expo-splash-screen", { "image": "./src/core/assets/images/splash-icon.png", "resizeMode": "contain", "backgroundColor": "#ffffff" }]
    ]
  }
}
```
Every native permission string (camera, photo library, location, ...) is
declared here, in `infoPlist`/`android`, not edited directly in
`ios/`/`android/` — Expo (re)generates those on prebuild, so a hand-edit to
the native project gets silently overwritten.

## 7. `.env` setup

**Bare RN** — `react-native-dotenv`, a babel plugin exposing vars as a
virtual `@env` module:
```js
// babel.config.js
plugins: [
  ['module:react-native-dotenv', { moduleName: '@env', path: '.env', safe: false, allowUndefined: true }],
]
```
```ts
// src/core/constance/secret.ts — wrap the raw @env import, don't import '@env' all over the app
import { BASE_URL as B } from '@env';
export const BASE_URL = B;
```
Changing `.env` needs a Metro cache reset (`yarn start --reset-cache`) to
take effect — a plain reload isn't enough, since the babel plugin runs at
bundle time. Commit a `.env.example` with the same keys and empty/placeholder
values; gitignore the real `.env`.

**Expo** — prefer the built-in `EXPO_PUBLIC_` prefix (SDK 49+), no extra
package:
```
# .env
EXPO_PUBLIC_BASE_URL=https://api.example.com
```
```ts
export const BASE_URL = process.env.EXPO_PUBLIC_BASE_URL!;
```
Only `EXPO_PUBLIC_*` vars are inlined into the client bundle — anything else
in `.env` stays server/build-side only (e.g. for `app.config.js` logic or
EAS Build secrets), which is the correct place for values that shouldn't
ship in the app binary. Note: the Expo apps in this project family
currently hardcode the API base URL directly in `secret.ts` instead of using
either mechanism — treat adopting `EXPO_PUBLIC_*` as an improvement to
propose, not an existing convention to match.

## 8. package.json — scripts worth having from day one

Consolidated from real projects on this stack — add what applies:
```json
{
  "scripts": {
    "start": "react-native start --reset-cache",
    "android": "react-native run-android",
    "ios": "react-native run-ios",
    "lint": "eslint .",
    "test": "jest",

    "android-bundle": "npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res/",
    "android-build-apk": "npm run android-bundle && cd android && ./gradlew assembleRelease && cd ..",
    "android-build-abb": "npm run android-bundle && cd android && ./gradlew bundleRelease && cd ..",

    "icon-generate": "node script/icon.js",

    "build-android-preview": "eas build --platform android --profile preview",
    "build-android-release": "eas build --platform android --profile release",
    "build-ios": "eas build --platform ios",
    "expo-account": "npx expo whoami"
  }
}
```
Expo-specific additions instead of the bare-RN block above:
```json
{
  "scripts": {
    "start": "expo start -c",
    "android": "expo run:android",
    "ios": "expo run:ios",
    "web": "expo start --web",
    "lint": "expo lint",
    "crate-esa": "eas build:configure",
    "reset-project": "node ./scripts/reset-project.js"
  }
}
```
`-c`/`--reset-cache` on `start` is worth keeping as the default in this
family — stale Metro cache is a common source of "my change isn't showing
up" reports.

## 9. EAS setup (Expo — also works for a bare RN project once `eas.json` exists)

```sh
npm install -g eas-cli
eas login
eas build:configure   # writes eas.json, links extra.eas.projectId in app.json
```
Standard profile shape (`eas.json`):
```json
{
  "cli": { "version": ">= 16.28.0", "appVersionSource": "remote" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal", "android": { "buildType": "apk" }, "ios": { "simulator": true } },
    "preview": { "distribution": "internal", "android": { "buildType": "apk" }, "ios": { "simulator": true } },
    "production": { "autoIncrement": true },
    "release": { "android": { "buildType": "app-bundle" }, "ios": { "simulator": false } }
  },
  "submit": { "production": {} }
}
```
- `development`/`preview` build **installable APKs / simulator builds** for
  internal testing — fast iteration, no store submission.
- `release`/`production` build an **AAB** (Android App Bundle) and a
  real-device IPA — what actually goes to the Play Store / App Store.
  `autoIncrement: true` bumps the build number automatically so you don't
  hand-edit it before every submission.
- `credentialsSource: "local"` uses keys/certs already on disk instead of
  EAS-managed credentials — set this per-profile only if the project already
  has its own signing setup to reuse.

## Before finishing

- App name, icon, and splash actually show correctly on a real build (not
  just in the simulator) — icon/adaptive-icon rendering differs on real
  Android launchers.
- `.env`/`@env` or `EXPO_PUBLIC_*` values resolve correctly after a full
  cache reset, not just a hot reload.
- Fonts render at the intended weight (a missing/misnamed font family
  silently falls back to the system font — it won't error).

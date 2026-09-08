---
name: i18n
description: >
  Add or extend translations using either i18next/react-i18next or
  zustic/i18n — the two client-side i18n options available across these
  React Native/Expo/Next.js-client projects — or the server-side
  Accept-Language pattern used in the nextjs-nestapi backend. Use when a
  feature needs translated copy. Check the target project's existing setup
  first; don't introduce a second i18n mechanism into a project that already
  has one.
metadata:
  library-docs: zustic.github.io/docs/tutorial-extras/i18n-* (official zustic docs)
  stack: React Native / Expo (client i18n) — i18next or zustic/i18n; Next.js — server-side Accept-Language, separately
---

# i18n — i18next vs zustic/i18n (client), Accept-Language (server)

Three real patterns exist across this project family — pick the one that
matches what the target project already does, don't mix two in one project:

| Project | Mechanism |
|---|---|
| `drchashi_app_2.1` (bare RN) | `i18next` + `react-i18next`, resource fetched from a backend `configuration` endpoint via `i18next-http-backend`, local `bn`/`en` JSON as the offline fallback |
| `drchashi_dealer_app_2.1` (Expo) | `i18next` + `react-i18next`, static local resource files (no backend fetch) |
| `drchashi_delivery_app_2.1` (Expo) | no i18n at all — single-language |
| `doctorguardian` (Next.js) | **server-side**, not a client library: `resolveLocale(request)` reads `Accept-Language`, `getLocalized*` helpers pick the right field off each Mongoose document before it's returned from an API route |

```sh
grep -E '"i18next"|"react-i18next"|"zustic"' package.json
```

## `i18next` / `react-i18next` (used in every current client app that has i18n)

Standard setup — nothing project-specific to relearn for the library itself:
```ts
i18nNext
  .use(HttpBackend)          // only if fetching from a backend, like drchashi_app_2.1
  .use(initReactI18next)
  .init({
    fallbackLng: 'bn',
    backend: {
      loadPath: `${BASE_URL}/configuration/configuration-data`,
      request: async (_options, url, _payload, callback) => {
        // fall back to a bundled bn.json/en.json when offline — see
        // src/core/i18n/i18.ts in drchashi_app_2.1 for the full pattern
      },
    },
  });
```
Use `useTranslation()` → `t('key.path')` in components; switch language with
`i18nNext.changeLanguage('en')`. This is the default for any project that
already has it — don't add `zustic/i18n` alongside it.

## `zustic/i18n` (available for new work, not yet used in any current app)

Smaller (~2KB) and simpler than `i18next`, at the cost of no interpolation
(`{{name}}` placeholders) or pluralization support — a plain dot-notation
key lookup:

```ts
// i18n.ts
import { createI18n } from 'zustic/i18n';
import { en, bn } from './translations';

type Language = 'en' | 'bn';

export const useTranslation = createI18n<typeof en, Language>({
  initialLan: 'bn',
  resource: (lan) => Promise.resolve({ en, bn }[lan]),
});
```
```tsx
const { t, lan, updateTranslation, isInitialLoading, isUpdating } = useTranslation();

if (isInitialLoading) return <Loading />;
return <Text>{t('common.welcome')}</Text>;
```
- `createI18n<T, L>({ initialLan, resource })` — `resource(lan)` can be sync
  or async, so it maps directly onto the "fetch from backend, fall back to
  bundled JSON" pattern `drchashi_app_2.1` already hand-rolls with
  `i18next-http-backend` — just move the same try/catch into `resource`:
  ```ts
  resource: async (lan) => {
    try {
      const res = await fetch(`${BASE_URL}/configuration/configuration-data`);
      return res.json();
    } catch {
      return { en, bn }[lan]; // bundled fallback
    }
  },
  ```
- `t(key)` returns the key itself (not a thrown error or empty string) when
  the key is missing — safe to render directly, but silent about typos; rely
  on `TranslationKey<T>`'s dot-notation type-checking to catch bad keys at
  compile time instead.
- `isInitialLoading` (first load) vs `isUpdating` (switching language) are
  separate flags — show a full-screen loader only for the former, a smaller
  inline indicator for the latter.
- `updateTranslation(lang)` switches and reloads via `resource` again — no
  separate "reload" step needed.
- No interpolation: if a project's copy needs `"Hello, {{name}}"`-style
  placeholders or plural rules, that's a reason to pick `i18next` over
  `zustic/i18n` outright, not something to work around.

## Server-side (Next.js / nextjs-nestapi) — not a client library at all

`doctorguardian`'s pattern doesn't use either client library — it localizes
API responses server-side, once, before they ever reach a client:
```ts
const locale = resolveLocale(ctx.request);   // reads Accept-Language
return { ...result, data: localizedList(result.data, locale) };
```
where `getLocalized*` helpers (`src/core/utils/i18n.ts`) pick the Bangla or
English field off a document that stores both
(`nameEn`/`nameBn`-style pairs, or an embedded translations map) — see the
`nextjs-nestapi-feature` skill. Don't introduce `i18next`/`zustic/i18n` into
the Next.js **backend** for this; they're client-rendering libraries, this
is a data-shaping concern in the service/controller layer. A Next.js
project's own **client components** (forms, dashboards) would use one of
the two libraries above like any other React app if they need in-browser
language switching — `doctorguardian` currently doesn't.

## Before finishing

Whichever mechanism: verify the fallback path (offline / failed fetch / user
mid-language-switch) actually renders something sensible rather than a blank
screen — every real setup here bundles a local resource specifically for
that case.

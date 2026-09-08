---
name: form-management
description: >
  Build a form using either react-hook-form or zustic/hook-form — the two
  form-management options available across these React/React Native/Expo
  projects. Use when adding a new form screen, and to decide which library a
  given project should use. Check the target project's package.json first;
  don't introduce the second library into a project that already picked one.
metadata:
  library-docs: zustic.github.io/docs/tutorial-extras/hook-form-* (official zustic docs)
  stack: React / React Native / Expo (any React renderer) — react-hook-form or zustic/hook-form
---

# Form management — react-hook-form vs zustic/hook-form

## Which one does this project use?

```sh
grep -E '"react-hook-form"|"zustic"' package.json
```
Every current project in this family (`drchashi_app_2.1`,
`drchashi_dealer_app_2.1`, `drchashi_delivery_app_2.1`) uses
**`react-hook-form`** already — default to it when the project has it, even
if it also depends on `zustic` for state/query, rather than mixing both form
libraries in one codebase. Reach for `zustic/hook-form` only in a **new**
project (or a project that has no form library yet), where its smaller size
and simpler validation model are a better fit than pulling in
`react-hook-form` + `@hookform/resolvers` + `zod`/`yup` separately.

| | `react-hook-form` | `zustic/hook-form` |
|---|---|---|
| Bundle size | ~9KB | ~3KB |
| API shape | `useForm()` + `register`/`Controller` | `createForm()` (module-level) + `Controller` |
| Built-in validation | none — needs a resolver (Zod/Yup/Joi/...) for anything beyond `register`'s own rules | `required`/`pattern`/`min`/`max` built in, **plus** Zod/Yup via `zodResolver`/`yupResolver` |
| Ecosystem | huge — most React UI libraries ship official bindings | small, only what the library provides |
| Already used here | yes, in every current project | not yet — available for new work |

## `zustic/hook-form`

### 1. Define the form outside the component

```ts
// forms/login.ts
import { createForm } from 'zustic/hook-form';

export const loginForm = createForm<{ email: string; password: string }>({
  defaultValues: {
    email: {
      value: '',
      required: { value: true, message: 'Email is required' },
      pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email format' },
    },
    password: {
      value: '',
      required: { value: true, message: 'Password is required' },
      min: { value: 8, message: 'Password must be at least 8 characters' },
    },
  },
});
```
`createForm<T, P>` is called **once at module scope**, not inside the
component — it's a factory that returns the form hook, analogous to
`createApi`/`createSlice` living outside components too.

### 2. Use it in the component

```tsx
export function LoginScreen() {
  const { handleSubmit, Controller, getErrors } = loginForm();

  const onSubmit = async (data: { email: string; password: string }) => {
    await login(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Controller
        field="email"
        render={({ value, error, onChange }) => (
          <>
            <input value={value} onChange={(e) => onChange(e.target.value)} />
            {error && <span>{error}</span>}
          </>
        )}
      />
      <button type="submit">Login</button>
    </form>
  );
}
```
In React Native/Expo, swap the JSX inside `render` for `TextInput`/`Switch`/
etc. — `Controller`'s `{ value, error, onChange }` render props are UI-agnostic,
the same shape `react-hook-form`'s own `Controller` already uses in these
apps, so porting a field between the two libraries is mostly a
find-and-replace of the wrapper.

### 3. Validation — built-in rules or Zod/Yup

Built-in, no extra dependency:
```ts
age: { value: 0, min: { value: 18, message: 'Must be 18+' }, max: { value: 120, message: 'Invalid age' } }
```
Or a schema resolver, same idea as `react-hook-form`'s `zodResolver`:
```ts
import { z } from 'zod';
import { createForm, zodResolver } from 'zustic/hook-form';

const schema = z.object({ email: z.string().email(), password: z.string().min(8) });

const form = createForm({
  defaultValues: { email: '', password: '' },
  resolver: zodResolver(schema),   // yupResolver(schema) also available
});
```

### 4. Form hook return value — what's available

```ts
const {
  Controller, handleSubmit, watch, setValue, setFieldValue,
  getErrors, setError, clearFieldError, clearAllErrors,
  isDirty, isTouched, setTouched, getValues, reset,
} = form();
```
| Method | Use it for |
|---|---|
| `handleSubmit(cb)` | validates every field, then calls `cb(data)` |
| `watch(field)` | read a field's current value, subscribed (re-renders on change) |
| `setValue(field, value)` / `setFieldValue(field, value)` | programmatic update; `setFieldValue` also coerces type (e.g. string → number) |
| `getErrors(field?)` | one field's error string, or the whole error map |
| `setError(field, msg)` | inject a server-side error after a failed API call |
| `isDirty(field?)` / `isTouched(field)` | track modification/focus state |
| `getValues(field?)` | read current values without subscribing |
| `reset()` | clear back to `defaultValues` — call after a successful submit |

### 5. Pre-filling an edit form (props-based defaults)

For a form whose initial values come from already-loaded data (a record
being edited), make `defaultValues` a function of props instead of calling
`setValue` in a `useEffect`:
```ts
const profileForm = createForm<ProfileData, { currentUser: ProfileData }>({
  defaultValues: ({ currentUser }) => ({
    username: { value: currentUser.username, required: true },
    email: { value: currentUser.email, required: true },
  }),
});
// in the component:
const { handleSubmit, Controller } = profileForm({ currentUser });
```
Use this when the data is already available at mount (parent already
fetched it); keep `setValue` for one-off patches after the form has already
mounted with its own defaults.

### 6. Array / list fields

`defaultValues` can hold arrays; target an item with a bracket-index path
(`field={\`contacts[${i}].name\` as any}` — cast needed, `Controller`'s
`field` prop is typed as `keyof T` and doesn't cover computed paths). A new
index auto-registers and **copies its validation rules from index `[0]`** —
define the rules you want every row to have on the first array item. There's
no built-in "remove" utility: shrinking the rendered row count just stops
rendering that row's `Controller`s; re-collect `getValues()` filtered to the
rows you kept before submitting if rows were removed. See the official
Advanced Guide's "Array & List Fields" section for the full growable-list
pattern.

## `react-hook-form` (already used in every current project)

Standard usage — nothing project-specific to relearn:
```tsx
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const { control, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema),
  defaultValues: { email: '', password: '' },
});

<Controller
  control={control}
  name="email"
  render={({ field }) => <TextInput value={field.value} onChangeText={field.onChange} />}
/>
```
Reuse the project's existing shared input/select components (check
`src/core/components/`) rather than wiring a raw `TextInput` per field —
these apps already have `Controller`-wrapping input components for this.

## Before finishing

Run the project's normal typecheck/lint; there's no separate build step for
either form library. If validation errors don't clear on a valid resubmit,
check that `reset()` (zustic/hook-form) or `formState` isn't being read from
a stale closure — both libraries re-render on their own subscriptions, so a
form that doesn't update in either is almost always a missing/misplaced
`Controller` rather than a library bug.

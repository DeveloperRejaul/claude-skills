---
name: app-router-crud-feature
description: >
  Add a standard CRUD feature to a vanilla Next.js App Router project — Route
  Handlers, Server Actions, Prisma, and Zod validation, no custom framework.
  Use this for any general-purpose Next.js project; use
  `nextjs-nestapi-feature` instead only if the project has `nextjs-nestapi`
  installed.
metadata:
  stack: Next.js (App Router), Prisma, Zod
  audience: general-purpose — not tied to any specific project
---

# Next.js App Router CRUD feature (vanilla)

## Project architecture

```
app/
  api/<resource>/
    route.ts             GET (list), POST (create) — for external/mobile clients
    [id]/route.ts         GET (one), PATCH (update), DELETE — same audience
  <resource>/
    page.tsx               Server Component — reads data directly, no fetch()
    [id]/page.tsx            Server Component — one record
    actions.ts               "use server" — mutations triggered from this app's own forms

lib/
  db.ts                     Prisma client singleton
  validations/<resource>.ts  Zod schemas — the single source of truth for shape,
                              reused by both the Route Handler and the Server Action

types/<resource>.ts          types this feature exposes to components —
                              inferred from the Zod schema, not hand-duplicated
```
Two ways into the same data, **pick based on the caller**, not by habit:
- **Route Handler** (`app/api/.../route.ts`) — for a mobile app, a third
  party, or any client that isn't this Next.js app's own React tree. Returns
  JSON, has its own auth check, no implicit CSRF protection beyond what you
  add.
- **Server Action** (`"use server"` function) — for a form/mutation
  triggered by this app's own client components. Gets CSRF protection and
  progressive enhancement for free, integrates with `useFormState`/`useActionState`
  and `revalidatePath`/`revalidateTag`.

A Server Component **page** reads data by calling the database/service layer
directly (`await db.post.findMany()`) — never `fetch('/api/...')` from a
Server Component to talk to your own Route Handler, that's an unnecessary
network hop to yourself.

## 1. Prisma client — one instance, not one per request

```ts
// lib/db.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
```
The `globalThis` cache is required in development — Next.js's hot-reload
re-executes modules on every edit, and without it each edit opens a new DB
connection until the pool is exhausted. Any other ORM (Drizzle, Kysely) needs
the same singleton treatment for the same reason.

## 2. Validation schema — define once, reuse for both entry points

```ts
// lib/validations/post.ts
import { z } from 'zod';

export const createPostSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
```

## 3. Route Handler (external/mobile-facing)

```ts
// app/api/posts/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createPostSchema } from '@/lib/validations/post';

export async function GET() {
  const posts = await db.post.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json(posts);
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = createPostSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const post = await db.post.create({ data: parsed.data });
  return NextResponse.json(post, { status: 201 });
}
```
```ts
// app/api/posts/[id]/route.ts
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;   // params is a Promise as of Next.js 15
  const post = await db.post.findUnique({ where: { id } });
  if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(post);
}
```
Check the installed Next.js major version before assuming `params` is a
`Promise` — that changed between Next.js 14 (plain object) and 15 (`Promise`,
must be `await`ed).

## 4. Server Action (this app's own forms)

```ts
// app/posts/actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { createPostSchema } from '@/lib/validations/post';

export async function createPost(formData: FormData) {
  const parsed = createPostSchema.safeParse({
    title: formData.get('title'),
    body: formData.get('body'),
  });

  if (!parsed.success) {
    return { success: false, errors: parsed.error.flatten().fieldErrors };
  }

  await db.post.create({ data: parsed.data });
  revalidatePath('/posts');   // re-render the list page's cached data
  return { success: true };
}
```
```tsx
// app/posts/new/page.tsx
'use client';
import { useActionState } from 'react';
import { createPost } from '../actions';

export default function NewPostPage() {
  const [state, formAction, isPending] = useActionState(
    async (_prev: unknown, formData: FormData) => createPost(formData),
    { success: false },
  );

  return (
    <form action={formAction}>
      <input name="title" />
      <textarea name="body" />
      <button disabled={isPending}>Create</button>
      {state && 'errors' in state && <p>{JSON.stringify(state.errors)}</p>}
    </form>
  );
}
```
`useActionState` is the React 19 / Next.js 15 hook name; it was called
`useFormState` (from `react-dom`) in the Next.js 14 / React 18 generation —
match whichever the project's installed React version actually exports.

## 5. Server Component page — read data directly, no client fetch

```tsx
// app/posts/page.tsx
import { db } from '@/lib/db';

export default async function PostsPage() {
  const posts = await db.post.findMany({ orderBy: { createdAt: 'desc' } });
  return (
    <ul>
      {posts.map((post) => <li key={post.id}>{post.title}</li>)}
    </ul>
  );
}
```
Add `export const revalidate = 60;` (ISR) or `export const dynamic = 'force-dynamic';`
depending on whether the list can tolerate a stale cache — decide this
explicitly per page rather than accepting whatever Next.js defaults to for
the installed version, which has changed across major versions.

## 6. Types — a dedicated file, not inline

```ts
// types/post.ts
import type { CreatePostInput } from '@/lib/validations/post';
export type Post = { id: string; title: string; body: string; createdAt: Date };
export type { CreatePostInput };
```
Component props, action return shapes, and Route Handler response bodies
import from here rather than declaring an inline `type`/`interface` next to
the function that uses them — consistent with every other skill in this
collection.

## Before finishing

```sh
npx tsc --noEmit
npm run lint
npx prisma generate   # after any schema.prisma change
```
Confirm both entry points (Route Handler and Server Action) actually share
the same Zod schema rather than two hand-written, silently-diverging
validation rules for the same field.

---
name: new-nextjs-nestapi-project
description: >
  Bootstrap a brand-new Next.js project on the nextjs-nestapi architecture
  (decorator controllers, DTO validation, a built-in auth guard, optional
  Swagger docs) using the library's own CLI, then wire up a DB layer and
  auth. Use when starting a new backend/full-stack project that should follow
  this pattern from day one, before any feature exists. Once the skeleton is
  up, use `nextjs-nestapi-feature` to add each feature.
metadata:
  source: official nextjs-nestapi docs (nextjsnestapi.github.io) + doctorguardian as a real example
  stack: Next.js (App Router only), nextjs-nestapi, class-validator, class-transformer
---

# New Next.js + nextjs-nestapi project

## Project architecture

```
                     ┌─────────────────────────────────────┐
  Any client    ───▶ │ src/app/api/[[...route]]/route.ts    │  the ONE real API route file
                     │   every verb → app.handle(request)   │
                     └──────────────┬────────────────────────┘
                                    ▼
                     src/app.ts → createApplication({ controllers: [...], basePath })
                                    │  nextjs-nestapi's own router — declaration-order
                                    │  matching, no static-vs-dynamic priority
                                    ▼
              features/<name>/controller.ts   @Controller("/x"), @Get/@Post/…,
                                                @Use(mw) / @AuthGuard(roles?),
                                                @Body(Dto), @CurrentUser(), RouteContext
                                    │
                                    ▼
              (your own domain code — this library has no opinion here)
              service layer → ORM/DB client → database
```
The library itself is deliberately thin: **App Router only, no DI container,
no modules/pipes/interceptors, one auth guard (not a guard system), routes
match in declaration order with no specificity resolution.** It gives you
routing + DTO validation + middleware + a Response-shape helper over
`NextRequest`/`NextResponse` — everything below the controller layer (DB,
services, business logic) is entirely yours to structure. `doctorguardian`
additionally splits each feature into `controller.ts` (internal, plain
args/values) → `service.ts` (DB) behind the `http-controller.ts` HTTP
boundary — a convention worth adopting, not something the library requires.

## 1. Scaffold with the CLI — don't hand-wire this

```sh
# Brand-new app, already wired:
npx nextjs-nestapi new my-app --swagger

# Or wire nextjs-nestapi into an existing App Router project:
npx nextjs-nestapi init --swagger
```
This runs `create-next-app` (for `new`), then:
- writes `src/app.ts` (`createApplication({ controllers: [] })`) and
  `src/app/api/[[...route]]/route.ts` (the catch-all dispatching to
  `app.handle`),
- with `--swagger`: also `src/app/api/openapi.json/route.ts` and
  `src/app/api-docs/[[...file]]/route.ts`,
- patches `tsconfig.json` to add `experimentalDecorators` and
  `emitDecoratorMetadata` under `compilerOptions` (**required** — decorators
  silently misbehave without them; do this by hand if not using the CLI),
- installs `nextjs-nestapi`, `class-validator`, `class-transformer` (peer
  deps `@Body()` needs), plus `class-validator-jsonschema` +
  `swagger-ui-dist` with `--swagger`.

`init`/`new`/`generate` never overwrite an existing file unless you pass
`--force`.

## 2. If wiring Swagger manually (skip if you used `--swagger`)

```sh
npm install class-validator-jsonschema swagger-ui-dist
```
```ts
// src/app/api/openapi.json/route.ts
import { NextResponse } from "next/server";
import { generateOpenApiDocument } from "nextjs-nestapi";
import "@/app";   // must import app.ts so controller decorators register first

export async function GET() {
  return NextResponse.json(generateOpenApiDocument({ title: "My API", version: "1.0.0" }));
}
```
```ts
// src/app/api-docs/[[...file]]/route.ts
import { createSwaggerUiHandler } from "nextjs-nestapi";

export const GET = createSwaggerUiHandler({ openApiUrl: "/api/openapi.json" });
```
```ts
// next.config.ts — required, or Swagger UI's static assets 404
const nextConfig: NextConfig = {
  serverExternalPackages: ["swagger-ui-dist"],
};
```

## 3. Sanity-check the skeleton before building on it

```ts
// src/features/hello/dto.ts
import { IsInt, IsString, Min } from "class-validator";
export class CreateHelloDto {
  @IsString() name!: string;
  @IsInt() @Min(0) age!: number;
}
```
```ts
// src/features/hello/controller.ts
import { Controller, Get, Post, Body, type RouteContext } from "nextjs-nestapi";
import { CreateHelloDto } from "./dto";

@Controller("/hello")
export class HelloController {
  @Get("") list() { return { message: "hello world" }; }
  @Get("/:id") getOne(ctx: RouteContext) { return { id: ctx.params.id }; }
  @Post("") create(@Body(CreateHelloDto) dto: CreateHelloDto) { return { created: dto }; }
}
```
Register it in `src/app.ts`'s `controllers: [...]` array (or use
`npx nextjs-nestapi generate controller hello`, which scaffolds this pair and
auto-registers it), hit `GET /api/hello` and `/api-docs`, then delete it once
confirmed.

## 4. Auth — set up the built-in guard

The library has **one** auth mechanism: global middleware resolves the user
onto `context.user`, `@AuthGuard(roles?)` blocks the route (401 if no user,
403 if role doesn't match) before the handler runs, `@CurrentUser()` injects
`context.user` into the handler.

```ts
// src/app.ts
import jwt from "jsonwebtoken";

app.use(async (context, next) => {
  const token = context.request?.headers.get("authorization")?.replace("Bearer ", "");
  try {
    context.user = token ? (jwt.verify(token, process.env.JWT_SECRET!) as MyUser) : null;
  } catch {
    context.user = null;
  }
  return next();
});
```
```ts
@Controller("/orders")
export class OrderController {
  @AuthGuard()                 // any authenticated user
  @Get("")
  list(@CurrentUser() user: MyUser) { ... }

  @AuthGuard(["ADMIN"])        // authenticated AND has this role
  @Post("/refund")
  refund(@CurrentUser() user: MyUser) { ... }
}
```
If the app needs to accept **more than one credential shape** (e.g. a
`token` cookie for web *and* an `Authorization: Bearer` header for a mobile
client, both decoding to the same JWT), branch inside that one global
middleware — resolve whichever is present, assign the single result to
`context.user`, then `@AuthGuard` still works unmodified:
```ts
context.user = (await userFromBearerHeader(context)) ?? (await userFromCookie(context)) ?? null;
```
There's no per-route resolver registration and no request-scoped DI — one
middleware, one user shape, is the model. `@CurrentUser()` used *without*
`@AuthGuard()` never blocks the request — use it for optional-login routes
that personalize when a user happens to be present.

## 5. Server Actions get validation for free

Any `@Body(DtoClass)`-decorated controller method can be bound and exported
directly as a Next.js Server Action — same `class-validator` run, no route
involved:
```ts
// controller.ts
export const studentController = new StudentController();
```
```ts
// app/dashboard/actions.ts
"use server";
import { studentController } from "@/features/student/controller";
export const createStudent = studentController.create.bind(studentController);
```
Bind with `.bind(instance)`, not a bare method reference, or `this` breaks
inside the handler. `@Body` tells a `RouteContext` argument (has
`request`/`params`/`query`/`.json()`) from a plain Server Action payload
automatically — no dual implementation needed. A failed validation returns
`{ success: false, message, errors }` either way; a route additionally gets
a real HTTP 400.

## 6. Database / service layer

Not the library's concern — pick whatever ORM the project needs (Mongoose,
Prisma, Drizzle, a raw client) and put connection setup under
`src/core/database/`. Keep each feature's DB access inside its own
`service.ts`, called from `controller.ts`, so the HTTP layer
(`http-controller.ts`, if following the doctorguardian split) never touches
the DB directly.

## 7. Styling — always Tailwind CSS

Every project on this stack uses **Tailwind CSS v4**, CSS-first config (no
`tailwind.config.js` needed) — `create-next-app --tailwind` already sets
this up. Confirm it matches this shape rather than an older
`tailwind.config.ts`-based v3 setup:
```js
// postcss.config.mjs
const config = { plugins: { "@tailwindcss/postcss": {} } };
export default config;
```
```css
/* src/app/globals.css */
@import "tailwindcss";

:root {
  --primary-500: #0ea5e9;
  /* ...design tokens as CSS custom properties... */
}

@theme inline {
  --color-primary-500: var(--primary-500);
  /* exposes each token as a Tailwind utility, e.g. bg-primary-500 */
}
```
Define design tokens as CSS custom properties in `:root`, then re-expose
them under `@theme inline` so they become Tailwind utility classes — don't
hardcode hex values in components or reach for a CSS-in-JS/CSS-modules
library alongside Tailwind.

## 8. i18n (skip if the project is single-language)

Not a library feature either — resolve `Accept-Language` yourself in a
handler or middleware and localize response fields with your own helpers.
Build this before the second feature if the project needs it at all;
retrofitting localization across many endpoints later is far more tedious.

## Response shapes to know before writing handlers

A handler may return: a **plain value** (→ `NextResponse.json(value)`,
status 200), a **plain object with a `statusCode` field** (serialized with
that status applied — this is what the `Response` helper produces), or a
**`NextResponse` instance** (returned as-is; use `context.json(body, init)`
to build one with a custom status/headers by hand).

```ts
import { Response } from "nextjs-nestapi";

@Get("/:id")
getOne(ctx: RouteContext) {
  const post = db.find(ctx.params.id);
  if (!post) return Response.NotFound("Post not found"); // → HTTP 404
  return Response.Ok(post);                              // → HTTP 200
}
```
| Helper | Status | Shape |
|---|---|---|
| `Response.Ok(data?, message?)` | 200 | `{success:true, statusCode, message, data}` |
| `Response.Created(data?, message?)` | 201 | same |
| `Response.NoContent(message?)` | 204 | `{success:true, statusCode, message}` |
| `Response.BadRequest(message?)` | 400 | `{success:false, statusCode, message}` |
| `Response.ValidationFailed(errors, message?)` | 400 | + `errors` |
| `Response.Unauthorized/.Forbidden/.NotFound/.Conflict(message?)` | 401/403/404/409 | `{success:false, ...}` |
| `Response.TooManyRequests(message?)` | 429 | same |
| `Response.InternalServerError(message?)` | 500 | same |
| `Response.BadPage(message)` / `Response.EmptyPage()` | 400/200 | paginated-list shapes |

A project can also standardize on its own flat shapes for list endpoints
instead (doctorguardian does, for pagination) — pick one convention per
project and apply it consistently rather than mixing `Response.Ok(...)` and
raw objects for the same kind of endpoint.

## Before finishing

```sh
npx tsc --noEmit
npm run lint
npm run dev   # hit /api-docs (if --swagger) and confirm Swagger renders
```

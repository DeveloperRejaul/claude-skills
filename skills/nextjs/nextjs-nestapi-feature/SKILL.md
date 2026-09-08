---
name: nextjs-nestapi-feature
description: >
  Scaffold or extend a backend feature in a Next.js app that uses the
  nextjs-nestapi decorator library (controller → service → DTO → HTTP
  controller, one catch-all route). Use when adding a new API resource/
  endpoint, a new src/features/<name>/ module, a new DB-backed operation, or
  wiring an auth-protected route.
metadata:
  source-project: doctorguardian
  library-docs: nextjsnestapi.github.io (official nextjs-nestapi docs)
  stack: Next.js 16 (App Router), nextjs-nestapi, Mongoose, class-validator
---

# Next.js feature (nextjs-nestapi architecture)

## Project architecture

```
Client (web cookie OR mobile Bearer token)
        │
        ▼
src/app/api/[[...route]]/route.ts   ← the ONE real Next.js route file
        │  app.handle(request)
        ▼
src/app.ts  createApplication({ basePath: "/api", controllers: [...] })
        │  routes by path + method, first-declared-wins on equal segment count
        │  (the library does no static-vs-dynamic specificity resolution)
        ▼
features/<name>/http-controller.ts   ← decorator class: @Controller, @Get/@Post,
        │   @Use(mw) / @AuthGuard(roles?), @Body(Dto), @CurrentUser()   HTTP boundary
        │  new FeatureController()
        ▼
features/<name>/controller.ts        ← thin delegator, plain args/values,
        │                              also bindable as a Server Action (step 8)
        ▼
features/<name>/service.ts           ← the only place that touches the DB
        │
        ▼
src/core/database/schema/*.schema.ts (Mongoose models)
```
Cross-cutting concerns live in `src/core/`: `decorators/auth-middleware.ts`
(JWT auth, both cookie and Bearer), `i18n/` (locale resolution +
translation), `utils/` (shared helpers). A feature's `dto.ts` is the
class-validator boundary — it's the only layer that validates input; the
internal `controller.ts`/`service.ts` trust their callers. `nextjs-nestapi`
itself is a thin decorator layer over `NextRequest`/`NextResponse` — App
Router only, no DI container, no modules/pipes/interceptors, one auth guard
(not a guard system). Everything below the HTTP controller (services, DB,
business logic) is project convention, not something the library enforces.

## File layout for a feature `<name>`

```
src/features/<name>/
  service.ts             # raw DB access (Mongoose models from src/core/database/schema)
  controller.ts          # thin delegator — plain args in, plain values out (NO NextRequest/NextResponse)
  dto.ts                 # class-validator request bodies
  type.ts                # shared TS types for the feature
  http-controller.ts     # nextjs-nestapi decorator class — the actual HTTP boundary
```

**Types belong in `type.ts`, never declared inline.** A function/method
signature in `service.ts`, `controller.ts`, or `http-controller.ts` should
import its param/return types from `type.ts` (or `dto.ts` for
class-validator shapes) rather than defining an inline `{ ... }` object type
or a one-off `interface` next to the function. Cross-feature shared types
(e.g. `AuthUser`) live in `features/types.ts` — import from there instead of
redeclaring a matching shape locally.

## Steps

1. **Service** — write the Mongoose queries. Keep this the only place
   touching the DB for the feature.
2. **Controller** — one method per service call, same signature, just a
   delegator. Document each method with a `/** ... */` JSDoc block (see
   `src/features/doctor/controller.ts`).
3. **DTO** (only if the endpoint takes a body) — `class-validator` /
   `class-transformer` classes in `dto.ts`. Decorated properties are indented
   4 spaces, not 2 — this repo's eslint enforces it:
   ```ts
   export class RegisterDto {
     @IsString() @MinLength(2) @MaxLength(255)
       name!: string;

     @IsOptional() @ValidateNested() @Type(() => ChamberDto)
       chambers?: ChamberDto[];
   }
   ```
   A `File`/`FileList` field on a DTO passes through untouched (bypasses
   `class-transformer` coercion) — no special config needed for upload
   endpoints.
4. **HTTP controller** — the actual route:
   ```ts
   @ApiTags("Feature")
   @Controller("/feature")
   export class FeatureHttpController {
     @Get("")
     @ApiOperation({ summary: "...", description: "..." })
     @ApiResponse({ status: 200, description: "..." })
     async list(ctx: RouteContext) {
       const { page, limit } = parsePage(ctx.query);
       const q = ctx.query.get("q")?.trim();
       // RouteContext = { request, params, query, json } — there is no
       // @Query decorator, always read filters off ctx.query directly.
       const result = await featureController.list(page, limit, q);
       return { ...result, data: localizedList(result.data, locale) };
     }

     @Post("")
     @Use(auth(["doctor"]))              // this repo's own middleware factory — see step 6
     async create(ctx: RouteContext, @Body(CreateFeatureDto) body: CreateFeatureDto, @CurrentUser() user: AuthUser) {
       return featureController.create(user.doctorid, body);
     }
   }
   ```
   - Returning a **plain object** → `NextResponse.json(value)`, status 200.
   - Returning a **plain object with a `statusCode` field** (i.e. anything
     from the library's `Response` helper — `Response.Ok`, `Response.NotFound`,
     `Response.Unauthorized`, etc.) gets that status code applied
     automatically. Use these for error cases even where the endpoint's
     success path returns a raw object.
   - Returning a `NextResponse`/`ImageResponse` passes straight through
     (redirects, cookies, file downloads, OG images).
   - This app's list endpoints intentionally return the paginator shape
     **flat** — `{ data, total_page, active_page, next_page, prev_page,
     success }` — rather than wrapped in `Response.Ok`; match that for any
     new list endpoint instead of introducing a second shape.
5. **Register the controller** — add the new `*HttpController` class to the
   `controllers` array in `src/app.ts`. **Declaration order matters**:
   routes are matched first-declared-wins among routes with the same segment
   count, so a literal path (`/feature/mine`) must come **before** a param
   path at the same depth (`/feature/:id`).
6. **Auth** (if protected) — `@Use(auth(['doctor']))` /
   `@Use(auth(['admin']))` from `src/core/decorators/auth-middleware.ts`,
   with `@CurrentUser()` injecting the resolved user (`AuthUser` from
   `features/types.ts`). This repo rolls its own `auth(roles?)` middleware
   factory rather than the library's built-in `@AuthGuard(roles?)`, because
   it needs to resolve **either** an `Authorization: Bearer <jwt>` header
   (mobile) **or** a `token` cookie (web) per request — `@AuthGuard` alone
   assumes `context.user` was already set by earlier middleware for a single
   scheme. Functionally `auth(roles)` does what `@AuthGuard(roles)` +
   a bit of custom resolution logic would do together; don't introduce
   `@AuthGuard` alongside it in the same codebase — pick one mechanism.
   Scope queries to the authenticated user's own id (e.g. `user.doctorid`);
   never trust a client-supplied id for ownership checks.
7. **i18n** (if the resource has translatable fields) — call
   `resolveLocale(ctx.request)` and run results through the matching
   `getLocalized*` helper in `src/core/utils/i18n.ts` so
   `Accept-Language: bn` returns Bangla.
8. **Server Actions** (only if a dashboard page needs to call this directly,
   not through `fetch`) — any `@Body(Dto)`-decorated `controller.ts` method
   can be bound and exported as-is:
   ```ts
   // controller.ts
   export const featureController = new FeatureController();
   ```
   ```ts
   // app/dashboard/actions.ts
   "use server";
   import { featureController } from "@/src/features/feature/controller";
   export const createFeature = featureController.create.bind(featureController);
   ```
   Bind with `.bind(instance)` — a bare method reference breaks `this`.
   `@Body` detects a `RouteContext` vs. a plain payload automatically, so the
   same DTO validation runs whether the method is reached via the HTTP route
   or a Server Action; a failed Server Action call gets back
   `{ success: false, message, errors }` (no real HTTP status, since there's
   no HTTP response to set one on).
9. **Docs** — fill in real `@ApiOperation`/`@ApiResponse` text; it populates
   Swagger UI (`/api-docs`) and the OpenAPI spec (`/api/openapi.json`)
   automatically, it isn't just decoration.

## Styling any page/component this feature adds

Tailwind CSS v4 (CSS-first config, `@theme inline` in `globals.css`) —
utility classes only, no CSS modules or CSS-in-JS. Pull colors from the
existing CSS-custom-property tokens in `globals.css` (`bg-primary-500`,
etc.) rather than arbitrary hex values in `className`.

## Known gap — don't try to "fix" it as a drive-by

`src/core/decorators/controller.ts` (a `@Controller()` meant to run
class-validator on internal `controller.ts` inputs) is commented out.
Internal controllers do **not** validate their inputs — validation only
happens at the DTO boundary on the HTTP controller. This is intentional debt,
not a bug to silently patch.

## Before finishing

```sh
npx tsc --noEmit
npm run lint
```
Hit `/api-docs` (or `/api/openapi.json`) locally to confirm the new endpoint
shows up with correct params/response shape.

# Backend tasks (NestJS)

These tasks are grouped **by feature**, in the same order as the master plan in [ROADMAP.md](ROADMAP.md). Task `BE-3.4` goes with `FE-3.4` in [frontend TASKS.md](https://github.com/ashishbhumi/Ashish-portfolio-fe/blob/main/TASKS.md).

Every task has the same parts:

- **Goal**: what you'll have at the end
- **Files**: what you create or change
- **Steps**: what to do
- **Concept**: the one idea this task teaches
- **Done when**: a check you can run to prove it works

Size: 🟢 ≤ 30 min · 🟡 ≤ 1 h · 🔴 split it

Architecture reference: [README.md](README.md)

---

## Nest in 2 minutes

| Word | What it is | Our example |
|---|---|---|
| **Module** | A box that groups related code | `LeadsModule` |
| **Controller** | Receives HTTP requests and returns responses. Stays thin. | `POST /leads` |
| **Service** | Business logic | score the lead, save it, emit an event |
| **Repository** | The only place that talks to MongoDB | `leadsRepository.create()` |
| **Provider / DI** | Nest creates classes and hands them to whoever asks in the constructor | `constructor(private leads: LeadsService)` |
| **DTO** | A class that describes and validates the request body | `CreateLeadDto` |
| **Middleware** | Runs first, before Nest knows the route | add a request id |
| **Guard** | Answers "is this request allowed?" | JWT check, roles, rate limit |
| **Interceptor** | Wraps the handler, before and after | timing, response envelope |
| **Pipe** | Validates or transforms input | `ValidationPipe`, ObjectId check |
| **Exception filter** | Turns errors into a clean response | `{ success: false, error: … }` |
| **Decorator** | A label on a class or method that other code reads | `@Public()`, `@Roles('owner')` |

Order: **Middleware → Guards → Interceptors (before) → Pipes → Controller → Service → Interceptors (after) → Filters (on error)**

---

## Feature 0 · Project setup

### ✅ BE-0.1 · Create the Nest project 🟢
- **Goal:** an empty Nest app that starts.
- **Files:** `package.json`, `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`, `src/main.ts`, `src/app.module.ts`
- **Steps:**
  1. Install `@nestjs/core @nestjs/common @nestjs/platform-express reflect-metadata rxjs` and the dev tools `@nestjs/cli typescript ts-node @types/node`.
  2. Add scripts: `start:dev`, `build`, `start:prod`, `lint`, `test`, `test:e2e`.
  3. In `tsconfig.json`, turn on `strict`, `emitDecoratorMetadata` and `experimentalDecorators`.
- **Concept:** `main.ts` creates the app from the root module. Everything else hangs off `AppModule`.
- **Note:** Nest 12 packages are ESM-only. The app compiles to CommonJS and Node 24 loads them fine. Jest runs with `--experimental-vm-modules`, as in Nest's official starter. TypeScript stays on `^6`, because the Nest CLI and ts-jest don't support 7 yet.
- **Done when:** `npm run start:dev` prints "Nest application successfully started" on port 4000.

### ✅ BE-0.2 · Lint and format 🟢
- **Files:** `eslint.config.mjs` (flat config), `.prettierrc`, `../.editorconfig`
- **Steps:** ESLint 10 with type-aware `typescript-eslint` (catches a forgotten `await`), Prettier (single quotes, trailing commas, width 100).
- **Done when:** `npm run lint` passes.

### ✅ BE-0.3 · Path aliases and folder skeleton 🟢
- **Steps:**
  1. Confirm `core/`, `common/` and `modules/` exist (see README).
  2. Add the alias `@/*` → `src/*` in tsconfig `paths`, and in Jest's `moduleNameMapper`. `nest build` rewrites the alias to relative paths by itself, so `tsconfig-paths` isn't needed.
- **Done when:** `import { X } from '@/common/...'` compiles and runs.

### ✅ BE-0.4 · `.env.example` 🟢
- **Steps:** list every variable from the README "Environment" section with safe sample values. Copy it to `.env`, which stays git-ignored.
- **Done when:** `.env` is ignored, and `.env.example` is committed.

---

## Feature 1 · App shell and health

### ✅ BE-1.1 · Config module with validation 🟡
- **Goal:** typed config. The app refuses to start if env is missing.
- **Files:** `core/config/app.config.ts`, `db.config.ts`, `auth.config.ts`, `mail.config.ts`, `env.validation.ts`, `config.module.ts`
- **Steps:**
  1. Install `@nestjs/config joi`.
  2. Register `ConfigModule.forRoot({ isGlobal: true, load: [...], validationSchema })`.
  3. Use `registerAs('app', () => ({ port, prefix, corsOrigin }))` for each namespace.
- **Concept:** fail fast. A wrong env should crash at boot, not at the first request.
- **Done when:** removing `MONGODB_URI` stops the app with a clear message.

### ✅ BE-1.2 · Logger (Pino) 🟡
- **Files:** `core/logger/logger.module.ts`
- **Steps:**
  1. Install `nestjs-pino pino-http pino-pretty`.
  2. Pretty logs in development, JSON in production.
  3. Redact `authorization`, `password` and `email`.
  4. Use it as the app logger in `main.ts`.
- **Concept:** structured logs (JSON) can be searched and filtered later. `console.log` can't.
- **Done when:** each request logs one line with method, url, status and time.

### ✅ BE-1.3 · Mongo connection 🟢
- **Files:** `core/database/database.module.ts`
- **Steps:**
  1. Install `@nestjs/mongoose mongoose`.
  2. Use `MongooseModule.forRootAsync` reading `db.uri`.
  3. Options: `maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`, `autoIndex` only outside production.
- **Concept:** `forRootAsync` waits for config before connecting, so there's no hard-coded URL.
- **Done when:** the log shows "Mongo connected". A wrong URI fails within 5 seconds.

### ✅ BE-1.4 · Bootstrap in `main.ts` 🟡
- **Steps, in order:**
  1. `setGlobalPrefix('api')`
  2. `enableVersioning({ type: URI, defaultVersion: '1' })` → `/api/v1/...`
  3. `helmet()`, `compression()`, `cookieParser()`
  4. CORS allow-list from `CORS_ORIGIN` with `credentials: true`
  5. `enableShutdownHooks()`
- **Concept:** middlewares registered here run on every request, before guards.
- **Done when:** `curl -I localhost:4000/api/v1/health` shows helmet headers, and a request from `localhost:5173` passes CORS.

### ✅ BE-1.5 · Health endpoint 🟢
- **Files:** `core/health/health.module.ts`, `health.controller.ts`
- **Steps:** install `@nestjs/terminus`. `GET /health` runs a Mongo ping and a heap check.
- **Done when:** `GET /api/v1/health` returns `{ status: "ok", info: { mongodb: { status: "up" } } }`. The frontend uses this in FE-1.8.

### ✅ BE-1.6 · Swagger 🟢
- **Steps:** install `@nestjs/swagger`. Configure `DocumentBuilder` with title, version and bearer auth, and serve it at `/docs` outside production.
- **Done when:** `localhost:4000/docs` shows the health endpoint.

### ✅ BE-1.7 · Events module 🟢
- **Files:** `core/events/events.module.ts`
- **Steps:** install `@nestjs/event-emitter`, and add `EventEmitterModule.forRoot({ wildcard: true })`.
- **Concept:** modules talk through events instead of importing each other.
- **Done when:** the module loads. It gets used in BE-3.9.

---

## Feature 2 · API conventions

These are the scalable parts. Every later module reuses them.

### ✅ BE-2.1 · Enums and budget bands 🟢
- **Files:** `common/constants/enums.ts`, `budget-bands.ts`
- **Enums:**
  - `ProjectType` (website, saas, mobile, ai, other, unsure)
  - `BudgetTier` (xs, s, m, l, unsure)
  - `Currency` (INR, USD)
  - `LeadStatus` (new, contacted, call_booked, proposal_sent, won, lost)
  - `LeadScore` (hot, warm, cold)
  - `Role` (owner, editor)
- **Bands:** ₹ and $ labels for each tier.
- **Concept:** one source of truth. The FE copy is made in FE-2.4.
- **Done when:** the enums compile and are exported.

### ✅ BE-2.2 · Request id middleware 🟢
- **Files:** `common/middlewares/request-id.middleware.ts`
- **Steps:**
  1. Read `x-request-id` or generate a ULID, and put it on `req.id`.
  2. Set the response header.
  3. Pino uses it through `genReqId`.
- **Concept:** one id follows a request through every log line. The FE shows it in error toasts (FE-2.2).
- **Done when:** the response header and the log show the same id.

### ✅ BE-2.3 · Error codes and `AppException` 🟢
- **Files:** `common/exceptions/error-codes.ts`, `app.exception.ts`
- **Steps:**
  1. Error codes enum: `VALIDATION_ERROR, NOT_FOUND, UNAUTHORIZED, FORBIDDEN, CONFLICT, RATE_LIMITED, LEAD_NOT_FOUND, INVALID_CREDENTIALS, TURNSTILE_FAILED, INTERNAL`.
  2. `AppException(code, message, status, fields?)`.
- **Concept:** the FE switches on `code`, never on message text.
- **Done when:** `throw new AppException(ErrorCode.NOT_FOUND, 'Not found', 404)` compiles.

### ✅ BE-2.4 · Response interfaces 🟢
- **Files:** `common/interfaces/api-response.interface.ts`, `paginated.interface.ts`
- **Steps:** define `ApiSuccess<T>`, `ApiError` and `Paginated<T> { items, total, page, limit }`.
- **Done when:** the types are exported.

### ✅ BE-2.5 · `@ResponseMessage()` and `@SkipTransform()` 🟢
- **Files:** `common/decorators/response-message.decorator.ts`, `skip-transform.decorator.ts`
- **Steps:** both use `SetMetadata`.
- **Concept:** a decorator only labels a route. An interceptor reads the label with `Reflector`.
- **Done when:** both are exported.

### ✅ BE-2.6 · Transform response interceptor 🟡
- **Files:** `common/interceptors/transform-response.interceptor.ts`
- **Steps:**
  1. If `SkipTransform` is set, return the data as is.
  2. For a `Paginated<T>`, move `items` → `data` and the rest → `meta`.
  3. Wrap everything in `{ success, message, data, meta, requestId, timestamp }`.
  4. Register it globally with `APP_INTERCEPTOR`.
- **Concept:** controllers just `return data`. The envelope is added in one place.
- **Done when:** a test route returns the full envelope.

### ✅ BE-2.7 · Global validation pipe 🟢
- **Steps:**
  1. Install `class-validator class-transformer`.
  2. Use `whitelist`, `forbidNonWhitelisted` and `transform`.
  3. Write an `exceptionFactory` that produces `fields: { 'contact.email': '…' }` and a `VALIDATION_ERROR`.
- **Concept:** `whitelist` drops unknown fields. `transform` turns `"20"` into `20`.
- **Done when:** an extra field returns 400 with `fields` filled in.

### ✅ BE-2.8 · All-exceptions filter 🟡
- **Files:** `common/filters/all-exceptions.filter.ts`
- **Steps:**
  1. Pass an `AppException` through as is.
  2. Map `HttpException`s to codes (404 → NOT_FOUND, 429 → RATE_LIMITED…).
  3. Map unknown errors to 500 INTERNAL. In production, never send the stack trace.
  4. Log 5xx as `error` and 4xx as `warn`.
- **Done when:** an unknown route returns the standard error shape with `requestId`.

### ✅ BE-2.9 · Mongo exception filter 🟢
- **Steps:** duplicate key `11000` → 409 CONFLICT with `fields`. `CastError` → 400.
- **Done when:** a duplicate unique value returns 409, not 500.

### ✅ BE-2.10 · Logging and timeout interceptors 🟢
- **Steps:** log the handler's duration. `timeout(10000)` → 408.
- **Done when:** a route that sleeps for 11 seconds returns 408 in the standard format.

### ✅ BE-2.11 · `ParseObjectIdPipe` 🟢
- **Done when:** `/something/abc` returns 400 "Invalid id" instead of crashing.

### ✅ BE-2.12 · Pagination DTO 🟢
- **Files:** `common/dto/pagination-query.dto.ts`, `common/decorators/api-paginated-response.decorator.ts`
- **Fields:**
  - `page`: min 1, default 1
  - `limit`: 1–100, default 20
  - `sort`: e.g. `-createdAt`
- **Done when:** `?page=0` and `?limit=500` are both rejected.

### ✅ BE-2.13 · Base repository 🟡
- **Files:** `common/repositories/base.repository.ts`
- **Steps:**
  1. Write an abstract `BaseRepository<T>` with `findById`, `findOne`, `findPaginated(filter, query)`, `create`, `updateById` and `deleteById`.
  2. In `findPaginated`, use `.lean()` and run `countDocuments` in parallel.
- **Concept:** services never touch Mongoose directly, which makes them easy to test.
- **Done when:** a dummy repository that extends it compiles.

### ✅ BE-2.14 · `@Serialize` and utils 🟢
- **Files:** `common/decorators/serialize.decorator.ts`, `common/interceptors/serialize.interceptor.ts`, `common/utils/slug.ts`, `money.ts`
- **Steps:**
  1. `@Serialize(Dto)` calls `plainToInstance(..., { excludeExtraneousValues: true })`.
  2. Add `toPaise()`, `fromPaise()` and `slugify()`.
- **Concept:** a whitelist of output fields means a private field never leaks by accident.
- **Done when:** a test DTO hides `passwordHash`.

### ✅ BE-2.15 · Test app helper 🟡
- **Files:** `test/utils/create-test-app.ts`, `test/factories/`
- **Steps:**
  1. Use `mongodb-memory-server`.
  2. Build the app with the same global pipes, filters and interceptors as `main.ts`. Put them in a shared `setupApp(app)` function.
  3. Leave hooks for mocking mail and Turnstile.
- **Concept:** tests use exactly the same setup as production. That's why `setupApp()` is shared.
- **Done when:** an e2e test starts with one line: `const app = await createTestApp()`.

### ✅ BE-2.16 · Conventions e2e test 🟢
- **Steps:** add a dev-only `/_debug/echo` route with a DTO, or test directly against health and an unknown route. Assert the success shape, the error shape, `fields` and `requestId`.
- **Done when:** `npm run test:e2e` is green. Delete the debug route afterwards.

---

## Feature 3 · Lead capture 🎯

### ✅ BE-3.1 · Lead schema 🟡
- **Files:** `modules/leads/schemas/lead.schema.ts`
- **Fields:**
  - `reference` (unique)
  - `brief { projectTypes[], budget { tier, currency }, message?, stage?, timeline? }`
  - `contact { name, email, phone?, company?, timezone? }`
  - `source { utmSource, utmMedium, utmCampaign, referrer, landingPage }`
  - `score`, `status`, `statusHistory[]`, `notes[]`
  - `meta { ipHash, userAgent }`, `consentAt`, `deleteAfter`, `readAt?`
- **Indexes:**
  - `{ status: 1, createdAt: -1 }`, `{ score: 1 }`, `{ 'contact.email': 1 }`
  - TTL on `deleteAfter`
- **Concept:** a TTL index makes MongoDB delete old leads by itself (privacy: 24 months).
- **Done when:** the indexes are visible in Atlas or Compass.

### ✅ BE-3.2 · `CreateLeadDto` 🟡
- **Rules:**
  - `projectTypes`: at least 1
  - `budget.tier` and `currency`: enums
  - `name`: ≥ 2 characters; `email`: `@IsEmail`
  - `phone`: optional E.164; `message`: ≤ 2000 characters
  - `source`: optional; `turnstileToken`: required
  - `website_url`: optional (honeypot)
- **Concept:** nested objects need `@ValidateNested()` + `@Type(() => BudgetDto)`.
- **Done when:** a bad body returns field errors such as `contact.email`. The FE maps these back to steps in FE-3.9.

### ✅ BE-3.3 · Lead score (pure function) 🟢
- **Files:** `modules/leads/lead-score.util.ts` + `.spec.ts`
- **Rules:**
  - tier `m` or `l` → hot
  - `s`, or `unsure` with a message → warm
  - otherwise cold
- **Concept:** pure functions are the easiest code to unit-test.
- **Done when:** 5 unit cases pass.

### ✅ BE-3.4 · Reference id generator 🟡
- **Files:** `common/utils/reference-id.ts`, `counters` schema
- **Steps:** `findOneAndUpdate({ _id: 'lead-2026' }, { $inc: { seq: 1 } }, { upsert: true, new: true })` → `BRF-2026-0142`.
- **Concept:** an atomic `$inc` means two leads arriving together never get the same number.
- **Done when:** 20 parallel calls produce 20 unique ids.

### ✅ BE-3.5 · Leads repository 🟢
- **Steps:** extend `BaseRepository<Lead>`. The admin query methods come in BE-5.1.
- **Done when:** the repository is injected into the service.

### ✅ BE-3.6 · `LeadsService.create()` 🟡
- **Steps:**
  1. Compute the score and the reference, and set `status: new`, `consentAt` and `deleteAfter` (+24 months).
  2. Hash the IP (sha256 + salt). Never store the raw IP.
  3. Return `{ reference }`.
- **Done when:** a unit test saves a lead with the right score and reference.

### ✅ BE-3.7 · Turnstile guard and honeypot 🟡
- **Files:** `common/guards/turnstile.guard.ts`
- **Steps:**
  1. Verify the token with Cloudflare. On failure, throw `TURNSTILE_FAILED`.
  2. Skip the check when `NODE_ENV=test`. In dev, use Cloudflare's test secret.
  3. If the honeypot is filled, return a fake 201 and save nothing.
- **Concept:** a bot shouldn't learn that it was caught.
- **Done when:** a missing token returns 403. A filled honeypot returns 201 with nothing in the DB.

### ✅ BE-3.8 · Public `POST /leads` 🟢
- **Decorators:** `@UseGuards(TurnstileGuard) @Throttle(5 per hour) @ResponseMessage('Lead created')`. `@Public()` is added in BE-4.5.
- **Done when:** curl returns `{ success: true, data: { reference } }`. The FE calls this in FE-3.1.

### ✅ BE-3.9 · `lead.created` event 🟢
- **Steps:** after saving, call `eventEmitter.emit('lead.created', new LeadCreatedEvent(lead))`.
- **Concept:** leads doesn't know about email. Whoever cares listens.
- **Done when:** a listener can receive it (see BE-3.12).

### ✅ BE-3.10 · Mail service 🟢
- **Files:** `core/mail/mail.module.ts`, `mail.service.ts`
- **Steps:**
  1. Define a `MailProvider` interface.
  2. Implement it twice: `ResendMailProvider` for production and `ConsoleMailProvider` for development.
- **Concept:** depend on an interface, not a vendor.
- **Done when:** sending in dev prints the email to the console.

### ✅ BE-3.11 · Email templates 🟢
- **Files:** `modules/notifications/templates/lead-alert.ts`, `lead-confirmation.ts`
- **Content:**
  - Owner alert: score, budget, needs, message, and a WhatsApp link.
  - Client confirmation: the reference and next steps.
- **Done when:** a snapshot test passes for both.

### ✅ BE-3.12 · Lead-created listener 🟢
- **Files:** `modules/notifications/listeners/lead-created.listener.ts`
- **Steps:**
  1. `@OnEvent('lead.created', { async: true })` sends both emails.
  2. Wrap it in try/catch. A failed email must never fail the request.
- **Done when:** submitting a lead prints 2 emails, and the API responds before they finish.

### ✅ BE-3.13 · Public leads e2e test 🟡
- **Cases:**
  - create succeeds
  - validation errors
  - honeypot
  - rate limit
  - score is saved
- **Done when:** green.

---

## Feature 4 · Admin login

### ✅ BE-4.1 · Admin schema 🟢
- **Files:** `modules/admins/schemas/admin.schema.ts`, `admins.module.ts`, `admins.repository.ts`
- **Fields:**
  - `name`, `email` (unique, lowercase), `passwordHash`, `role`
  - `twoFactorSecret?`, `twoFactorEnabled`, `refreshTokenHash?`, `lastLoginAt`
- **Done when:** the unique index exists.

### ✅ BE-4.2 · Seed the owner account 🟢
- **Files:** `core/database/seeds/seed-owner.ts`, script `npm run seed:owner`
- **Steps:** hash the password with argon2, then upsert by `OWNER_EMAIL`.
- **Done when:** running it twice still leaves 1 admin.

### ✅ BE-4.3 · Login endpoint 🟡
- **Files:** `modules/auth/auth.module.ts`, `auth.controller.ts`, `auth.service.ts`, `dto/login.dto.ts`
- **Steps:**
  1. Sign an access token (JWT, 15 min) and a refresh token (7 days).
  2. Return the access token in the body.
  3. Set the refresh token as an `httpOnly; secure; sameSite=strict; path=/api/v1/auth` cookie.
  4. Store `refreshTokenHash`.
- **Concept:** a short token in memory plus a long token in a cookie JS can't read is safer than localStorage.
- **Done when:** a correct password returns the token and the cookie. A wrong one returns 401 `INVALID_CREDENTIALS`.

### ✅ BE-4.4 · JWT strategy + global guard 🟡
- **Files:** `modules/auth/strategies/jwt.strategy.ts`, `common/guards/jwt-auth.guard.ts`
- **Steps:** install `@nestjs/passport passport passport-jwt @nestjs/jwt`. Register the guard globally with `APP_GUARD`.
- **Concept:** secure by default. Every route needs a login unless it's marked public.
- **Done when:** everything returns 401, including health. That's fixed in the next task.

### ✅ BE-4.5 · `@Public()` decorator 🟢
- **Steps:**
  1. `SetMetadata(IS_PUBLIC, true)`. The guard skips the route through `Reflector.getAllAndOverride`.
  2. Put it on: health, `POST /leads`, and `/auth/login`, `/auth/refresh`, `/auth/2fa/verify`.
- **Done when:** health and the lead form work without a token, and `/admin/*` still returns 401.

### ✅ BE-4.6 · `@CurrentUser()` + `/auth/me` 🟢
- **Steps:** use `createParamDecorator` to read `req.user`. `GET /auth/me` returns the admin through `@Serialize`.
- **Done when:** `/auth/me` returns the admin without `passwordHash`.

### ✅ BE-4.7 · Roles guard + `@Roles()` 🟢
- **Done when:** an `editor` gets 403 on owner-only routes.

### ✅ BE-4.8 · Refresh rotation + logout 🟡
- **Steps:**
  1. `POST /auth/refresh` reads the cookie, compares it with the stored hash, and rotates both tokens.
  2. `POST /auth/logout` clears the cookie and the hash.
- **Concept:** rotation means a stolen refresh token works only once.
- **Done when:** after logout, refresh returns 401. The FE relies on this in FE-4.2 and FE-4.3.

### ✅ BE-4.9 · Two-factor (TOTP) 🟡
- **Steps:**
  1. Install `otplib qrcode`.
  2. Add `POST /auth/2fa/setup` (returns a QR code) and `POST /auth/2fa/enable`.
  3. When 2FA is on, login returns `{ requires2fa, tempToken }`, and `POST /auth/2fa/verify` returns the real tokens.
- **Done when:** a Google Authenticator code completes the login.

### ✅ BE-4.10 · Rate limiting 🟢
- **Steps:**
  1. Install `@nestjs/throttler`. Global default: 100 requests per minute.
  2. Login: 5 per minute.
  3. Register `ThrottlerGuard` before the JWT guard.
- **Done when:** the 6th login attempt returns 429 `RATE_LIMITED`.

---

## Feature 5 · Lead inbox

### ✅ BE-5.1 · Admin list, detail, counts 🟡
- **Files:** `modules/leads/leads.admin.controller.ts`, `dto/query-leads.dto.ts`, `dto/lead-response.dto.ts`, repository `findForAdmin()`
- **Routes:**
  - `GET /admin/leads`: filters status, score, tier, currency, and text search with `q` over name, email and message
  - `GET /admin/leads/counts`: an aggregation per status
  - `GET /admin/leads/:id`: sets `readAt` the first time it's opened
- **Done when:** paginated results with `meta.total`, and the filters work.

### ✅ BE-5.2 · Status, notes, delete 🟡
- **Routes:**
  - `PATCH /admin/leads/:id/status` pushes to `statusHistory` with `by: currentUser`
  - `POST /admin/leads/:id/notes`
  - `DELETE /admin/leads/:id` with `@Roles('owner')`
- **Done when:** the history shows who changed what.

### ✅ BE-5.3 · Admin leads e2e test 🟡
- **Cases:**
  - list needs auth
  - filters
  - status change
  - an editor can't delete
- **Done when:** green.

---

## Feature 6 · Site settings and availability

### ✅ BE-6.1 · Settings schema (singleton) 🟢
- **Fields:** `availability { status: open|limited|booked, nextSlot, note }`, `contact { email, whatsapp }`, `socials`, `priceBands`, `seo`
- **Concept:** a singleton has a fixed `_id: 'site'` and uses upsert, so there's only ever one.
- **Done when:** the first read creates the defaults.

### ✅ BE-6.2 · Public settings endpoint 🟢
- **Route:** `GET /settings/public` (`@Public`), returning safe fields only through a serializer DTO.
- **Done when:** no private field appears in the response.

### ✅ BE-6.3 · Admin settings endpoints 🟢
- **Routes:** `GET /admin/settings`, `PATCH /admin/settings` (owner only).
- **Done when:** a change in admin shows up in the public response.

---

## Feature 7 · Uploads

### ✅ BE-7.1 · Storage service 🟡
- **Files:** `core/storage/storage.service.ts`
- **Steps:**
  1. `getUploadUrl(key, mimeType)` returns a presigned PUT URL (S3 SDK, Cloudflare R2 or Vercel Blob), valid for 5 minutes.
  2. Allow webp, png, jpeg and pdf, up to 10 MB.
- **Concept:** the browser uploads directly to storage, so the API never carries big files.
- **Done when:** a curl PUT to the URL succeeds.

### ✅ BE-7.2 · Uploads endpoint 🟢
- **Route:** `POST /admin/uploads { fileName, mimeType, size }` returns `{ uploadUrl, publicUrl, key }`.
- **Done when:** a bad type or size returns a validation error.

---

## Feature 8 · Work and case studies

### ✅ BE-8.1 · Project schema + admin CRUD 🟡
- **Fields:**
  - `slug` (unique), `title`, `client`, `type`, `year`, `summary`, `metrics[]`, `cover`
  - `sections { problem, approach, build, results }`
  - `stack[]`, `testimonialId?`, `featured`, `order`
  - `status`, `seo`, `publishedAt`
- **Done when:** CRUD works in Swagger, and a duplicate slug returns 409.

### ✅ BE-8.2 · Public project routes 🟢
- **Routes:** `GET /projects?type=&featured=` (published only, sorted by `order`), `GET /projects/:slug`.
- **Done when:** drafts are never public, and an unknown slug returns 404.

### ✅ BE-8.3 · Publish + reorder 🟢
- **Routes:**
  - `PATCH /admin/projects/:id/publish`
  - `PATCH /admin/projects/reorder` with `{ ids }`, using `bulkWrite`
- **Done when:** the public order changes.

### ✅ BE-8.4 · Seed script + sample projects 🟢
- **Files:** `core/database/seeds/seed.ts`, `seeds/data/projects.ts`
- **Steps:** `npm run seed` upserts the 8 projects from the design. Later features add their own data files.
- **Done when:** a fresh DB shows the same projects as `work.html`.

---

## Feature 9 · Services and pricing

### ✅ BE-9.1 · Services module 🟢
- **Fields:** `title`, `slug`, `summary`, `includes[]`, `timeline`, `fromPriceInr` (paise), `fromPriceUsd`, `order`
- **Routes:** `GET /services`, plus `/admin/services` CRUD.

### ✅ BE-9.2 · Plans module 🟢
- **Fields:** `name`, `priceInr` (paise), `priceUsd`, `period`, `features[]`, `highlighted`, `order`
- **Routes:** `GET /plans`, plus `/admin/plans` CRUD.

### ✅ BE-9.3 · Seed services + plans 🟢
- **Steps:**
  - Services: Websites ₹40,000 · SaaS ₹2,00,000 · Mobile ₹2,50,000 · AI ₹75,000.
  - Plans: MVP Sprint, Fixed-scope, Retainer.
- **Done when:** the public GETs return the seeded data.

---

## Feature 10 · Trust content

### ✅ BE-10.1 · Testimonials 🟢 — `GET /testimonials?featured=`, `/admin/testimonials` (quote, name, role, company, avatar, projectId?, rating, published)
### ✅ BE-10.2 · FAQs 🟢 — `GET /faqs?page=process`, `/admin/faqs` (question, answer, page, order)
### ✅ BE-10.3 · Technologies 🟢 — `GET /technologies`, `/admin/technologies` (name, category, order)
### ✅ BE-10.4 · Ship logs 🟢 — `GET /ship-logs?limit=`, `/admin/ship-logs` (date, title, version?, note)
### ✅ BE-10.5 · Seed trust content 🟢 — data files for all four
- **Done when (each):** public GET works without login, and admin CRUD works with login.

---

## Feature 11 · Writing and Lab

### ✅ BE-11.1 · Posts module 🟡
- **Fields:** `slug`, `title`, `dek`, `body` (markdown), `tags[]`, `readMinutes`, `status`, `publishedAt`
- **readMinutes:** calculate it on save, at 200 words per minute.
- **Routes:**
  - `GET /posts?tag=`
  - `GET /posts/:slug`
  - `/admin/posts` CRUD
- **Done when:** draft posts are never public.

### ✅ BE-11.2 · Lab projects module 🟢 — `GET /lab-projects`, `/admin/lab-projects` (name, description, repoUrl, stars, tags[], status: live|wip|archived)
### ✅ BE-11.3 · Seed posts + lab 🟢

---

## Feature 12 · Discovery calls (Cal.com)

### ✅ BE-12.1 · Webhook signature guard 🟢
- **Files:** `common/guards/webhook-signature.guard.ts`
- **Steps:**
  1. Compute an HMAC-SHA256 of the **raw body** with `CAL_WEBHOOK_SECRET`.
  2. Compare it with `timingSafeEqual`.
  3. Enable `rawBody: true` in `NestFactory.create`.
- **Done when:** a wrong signature returns 401.

### ✅ BE-12.2 · Cal.com bookings webhook 🟡
- **Route:** `POST /webhooks/cal` (`@Public @SkipTransform`)
- **Steps:**
  1. Upsert by `calBookingId`.
  2. Find the lead by attendee email, or by the reference in the booking notes.
  3. Set its status to `call_booked`.
  4. Handle a cancellation too.
- **Concept:** idempotency. Webhooks retry, so handling the same event twice must be harmless.
- **Done when:** the same payload sent twice creates 1 booking.

### ✅ BE-12.3 · Admin bookings list 🟢 — `GET /admin/bookings?upcoming=true`
### ✅ BE-12.4 · Bookings in lead detail 🟢 — `GET /admin/leads/:id` also returns `bookings[]`

---

## Feature 13 · Dashboard

### ✅ BE-13.1 · Stats aggregation 🟡
- **Route:** `GET /admin/stats/overview`
- **Returns:**
  - KPIs: new this week, hot, calls booked, conversion, pipeline in ₹
  - `leadsPerWeek` for the last 8 weeks, split hot / other
  - `sources`
- **Concept:** an aggregation pipeline (`$match → $group → $sort`) lets the DB do the counting.
- **Done when:** the numbers match a manual count.

### ✅ BE-13.2 · Stats e2e test 🟢
- **Steps:** seed known leads through a factory, then assert the exact numbers.

---

## Feature 14 · Polish and hardening

### ✅ BE-14.1 · Cache public GETs 🟡
- **Steps:** `CacheModule` (in-memory) with a 60 s TTL on public controllers. Admin writes clear the related keys.
- **Done when:** an admin edit shows up immediately.

### ✅ BE-14.2 · Audit log 🟡
- **Files:** `modules/audit-logs/*`, `common/interceptors/audit.interceptor.ts`
- **Steps:** for admin POST/PATCH/DELETE, store `{ adminId, action, entity, entityId, at, requestId }`. Never store personal data from the body.

### ✅ BE-14.3 · Input sanitising 🟢
- **Steps:** strip `$` and `.` keys from bodies and queries, and limit the body size to 100 kb.
- **Done when:** `{"email":{"$gt":""}}` is rejected.

### ✅ BE-14.4 · Production CORS and cookies 🟢
- **Steps:**
  1. Allow exact origins only.
  2. Turn on `trust proxy`.
  3. Use `secure` cookies.
- `yourname.dev` and `api.yourname.dev` are the same site, so `sameSite=strict` works.

### ✅ BE-14.5 · Protect Swagger 🟢 — basic auth, or off in production
### ✅ BE-14.6 · Graceful shutdown 🟢 — on SIGTERM, finish in-flight requests and close Mongo cleanly

---

## Feature 15 · Ship

### ✅ BE-15.1 · CI 🟢 — GitHub Actions on PRs touching `backend/**`: install, lint, unit tests, e2e tests, build
### ✅ BE-15.2 · Dockerfile 🟢 — multi-stage build, `node:20-alpine`, non-root user, `HEALTHCHECK` on `/api/v1/health`
### ☐ BE-15.3 · Deploy 🟡

1. Create a MongoDB Atlas cluster in the Mumbai region (ap-south-1).
2. Create a Render or Railway service from this repo (root directory is the repo root).
3. Add the env vars.

### ☐ BE-15.4 · Domain + owner 🟢 — point `api.yourname.dev` at the service, run `seed:owner` and `seed`

- **Done when:** `https://api.yourname.dev/api/v1/health` returns ok.

---

## Definition of done (every task)

- [ ] Compiles, and `npm run lint` passes
- [ ] The "Done when" check passes
- [ ] There is a test where it makes sense
- [ ] Swagger shows the new route with examples
- [ ] One commit: `feat(leads): add create lead endpoint (BE-3.8)`

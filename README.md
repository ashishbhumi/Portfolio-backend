# Backend: yourname.dev API

NestJS · TypeScript · MongoDB (Mongoose) · JWT auth · Swagger · Pino logs

The code is split into three layers. Each layer may only depend on the layers below it:

```
modules/   features (leads, projects, auth…)    ← business logic
   ↓
common/    reusable building blocks             ← decorators, guards, interceptors, filters, pipes
   ↓
core/      app-wide singletons, set up once     ← config, database, logger, cache, queue, mail, storage
```

---

## Folder structure

```
backend/
├── package.json · nest-cli.json · tsconfig*.json · Dockerfile · .env.example
├── test/
│   ├── factories/                 makeLead(), makeProject() test data builders
│   ├── utils/                     test app bootstrap, in-memory MongoDB
│   └── *.e2e-spec.ts
└── src/
    ├── main.ts                    bootstrap: middlewares, global pipes/filters/interceptors,
    │                              versioning, Swagger, shutdown hooks
    ├── app.module.ts
    │
    ├── core/                      ── set up once, used everywhere ──
    │   ├── config/                app.config.ts, db.config.ts, auth.config.ts, mail.config.ts
    │   │                          env.validation.ts (Joi: app refuses to start on bad env)
    │   ├── database/              database.module.ts (Mongoose, pool size, retries) · seeds/
    │   ├── logger/                logger.module.ts (nestjs-pino: JSON logs, requestId, PII redaction)
    │   ├── cache/                 cache.module.ts (in-memory now, Redis later; same interface)
    │   ├── queue/                 queue.module.ts (BullMQ + Redis, phase 2: emails, retries)
    │   ├── events/                events.module.ts (EventEmitter2: decouples modules)
    │   ├── mail/                  mail.service.ts (Resend provider behind an interface)
    │   ├── storage/               storage.service.ts (S3 / Vercel Blob presigned URLs)
    │   └── health/                GET /health (terminus: Mongo ping, memory)
    │
    ├── common/                    ── reusable building blocks ──
    │   ├── middlewares/           request-id.middleware.ts, http-logger.middleware.ts
    │   ├── decorators/            public · roles · current-user · response-message · skip-transform
    │   │                          serialize · api-paginated-response (Swagger)
    │   ├── guards/                jwt-auth.guard (global) · roles.guard · throttler.guard
    │   │                          turnstile.guard · webhook-signature.guard
    │   ├── interceptors/          transform-response · logging (timing) · timeout · serialize · http-cache
    │   ├── pipes/                 parse-object-id.pipe
    │   ├── filters/               all-exceptions.filter · mongo-exception.filter (11000 → 409)
    │   ├── exceptions/            app.exception.ts + error-codes.ts (LEAD_NOT_FOUND, RATE_LIMITED…)
    │   ├── dto/                   pagination-query.dto · id-param.dto · paginated-response.dto
    │   ├── interfaces/            api-response.interface · paginated.interface · jwt-payload.interface
    │   ├── repositories/          base.repository.ts (find, findPaginated, create, update, softDelete)
    │   ├── constants/             enums (ProjectType, BudgetTier, LeadStatus…), budget bands
    │   └── utils/                 slug, reference-id (BRF-2026-0142), money (paise ↔ ₹)
    │
    └── modules/                   ── features ──
        ├── auth/                  login, refresh (httpOnly cookie), logout, 2FA (TOTP), Google
        ├── admins/
        ├── leads/                 see "Module anatomy" below
        ├── projects/              repositories/ for complex queries
        ├── services/ · plans/ · testimonials/ · faqs/ · technologies/
        ├── ship-logs/ · posts/ · lab-projects/
        ├── settings/              siteSettings singleton (cached)
        ├── bookings/              Cal.com webhook (signature guard, idempotent)
        ├── uploads/               presigned upload URLs
        ├── notifications/         listeners/ → reacts to events, sends email / WhatsApp
        └── audit-logs/            who changed what in admin (via interceptor)
```

---

## Request lifecycle

Every request passes through these steps in order. This is where each cross-cutting concern lives:

```
Request
  │
  ├─ 1. Middleware       helmet · cors · compression · cookie-parser · request-id · http-logger
  ├─ 2. Guards           ThrottlerGuard → JwtAuthGuard (skips @Public) → RolesGuard (@Roles)
  │                      → TurnstileGuard / WebhookSignatureGuard on routes that need them
  ├─ 3. Interceptors ↓   Logging (start timer) · Timeout (10 s) · HttpCache (public GETs)
  ├─ 4. Pipes            ValidationPipe (whitelist, forbidNonWhitelisted, transform) · ParseObjectIdPipe
  ├─ 5. Controller       thin: reads input, calls service, returns data
  ├─ 6. Service          business logic, emits events
  ├─ 7. Repository       only layer that touches Mongoose
  ├─ 8. Interceptors ↑   Serialize (hide private fields) → TransformResponse (wrap in envelope)
  │
  └─ on any error → Exception filters: MongoExceptionFilter → AllExceptionsFilter
Response
```

---

## Standard response format

Every response has the same shape. `TransformResponseInterceptor` produces successes and `AllExceptionsFilter` produces errors.

**Success**

```json
{
  "success": true,
  "message": "Lead created",
  "data": { "reference": "BRF-2026-0142" },
  "meta": { "page": 1, "limit": 20, "total": 134 },
  "requestId": "01JF3K…",
  "timestamp": "2026-12-14T10:22:31.000Z"
}
```

`message` comes from `@ResponseMessage('Lead created')`. `meta` is present only on paginated lists.

**Error**

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields.",
    "fields": { "contact.email": "Please enter a valid email." }
  },
  "requestId": "01JF3K…",
  "timestamp": "2026-12-14T10:22:31.000Z"
}
```

Use `@SkipTransform()` on routes that must return a raw body, such as `/health` and webhooks.

On the frontend, `baseApi` unwraps `data` once (`transformResponse`) and maps `error.fields` to form errors.

---

## Decorators

| Decorator | Use | Example |
|---|---|---|
| `@Public()` | Skip JWT on public routes | `GET /projects`, `POST /leads` |
| `@Roles('owner')` | Restrict admin actions | delete lead, manage admins |
| `@CurrentUser()` | Inject the logged-in admin | `update(@CurrentUser() admin)` |
| `@ResponseMessage('…')` | Success message in the envelope | `'Project published'` |
| `@SkipTransform()` | Return a raw response | health, webhooks |
| `@Serialize(LeadDto)` | Whitelist output fields | hides `meta.ipHash`, password hashes |
| `@Throttle({ … })` | Per-route rate limit | `POST /leads`: 5 per IP per hour |
| `@ApiPaginatedResponse(Dto)` | Swagger docs for lists | admin lists |

---

## Module anatomy (leads)

```
leads/
├── leads.module.ts
├── leads.controller.ts            POST /leads (@Public, @Throttle, TurnstileGuard)
├── leads.admin.controller.ts      /admin/leads (JWT + roles)
├── leads.service.ts               create → score → save → emit 'lead.created'
├── repositories/leads.repository.ts   extends BaseRepository<Lead>
├── schemas/lead.schema.ts         indexes + TTL index on deleteAfter
├── dto/                           create-lead · update-lead-status · query-leads · lead-response
├── events/lead-created.event.ts
├── listeners/                     (optional) module-local reactions
└── lead-score.util.ts             pure function, unit-tested
```

`notifications/listeners/lead-created.listener.ts` sends the two emails. The leads module never imports the mail code. In phase 2 the listener just adds a BullMQ job, and nothing else changes.

---

## Scalability checklist

| Area | Now (v1) | Later, when traffic grows |
|---|---|---|
| Versioning | URI `/api/v1` | add `/v2` next to it |
| Validation | Global `ValidationPipe` + DTOs | — |
| Errors | Error codes + one format | — |
| Logs | Pino JSON + requestId | ship to Logtail / Datadog |
| Rate limit | `@nestjs/throttler` (memory) | Redis store (multi-instance) |
| Cache | In-memory for public GETs | Redis, invalidated on admin writes |
| Background work | EventEmitter2 | BullMQ + Redis queues |
| DB | Indexes, lean queries, pagination | read replicas, Atlas autoscale |
| Security | helmet, CORS allow-list, argon2, httpOnly refresh cookie, 2FA, mongo-sanitize | WAF |
| Ops | `/health`, graceful shutdown, Docker | horizontal scaling (stateless app) |
| Tests | Unit (Jest) + e2e (supertest + mongodb-memory-server) | CI on every PR |
| Docs | Swagger at `/docs` (admin-only in production) | — |

---

## Environment

Every variable is listed, with comments, in [`.env.example`](.env.example). Copy it to `.env` to start (`cp .env.example .env`). In short:

```
NODE_ENV, PORT, API_PREFIX=api, CORS_ORIGIN
MONGODB_URI
JWT_ACCESS_SECRET, JWT_ACCESS_TTL=15m, JWT_REFRESH_SECRET, JWT_REFRESH_TTL=7d, OWNER_EMAIL, OWNER_PASSWORD
IP_HASH_SALT, TURNSTILE_SECRET
RESEND_API_KEY, MAIL_FROM
CAL_WEBHOOK_SECRET
BLOB_BUCKET, BLOB_REGION, BLOB_ACCESS_KEY, BLOB_SECRET_KEY, BLOB_PUBLIC_URL
REDIS_URL (optional, later)
```

## Deploy

- `npm run build`, then `node dist/main.js`. The Dockerfile works the same way.
- Host on Render, Railway or AWS. Database: MongoDB Atlas.
- The app keeps no state in memory, so you can run more than one instance behind a load balancer.

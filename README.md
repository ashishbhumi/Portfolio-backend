# Backend: yourname.dev API

NestJS 12 · TypeScript · MongoDB (Mongoose 9) · JWT auth + 2FA · Swagger · Pino logs

The API contract the frontend builds against is in [`API.md`](API.md). Interactive docs are at `http://localhost:4000/docs`.

---

## Quick start (offline, no Mongo install)

```bash
cd backend
npm install
cp .env.example .env            # then set OWNER_EMAIL / OWNER_PASSWORD (quote values with #)

npm run db:local                # terminal 1: MongoDB on 127.0.0.1:27017, data in ./.data/mongo
npm run seed:owner              # terminal 2: admin account from OWNER_EMAIL / OWNER_PASSWORD
npm run seed                    # site content from the designs (8 projects, services, plans…)
npm run seed:demo-leads         # optional: 25 sample leads + 5 calls so the dashboard has data
npm run start:dev               # API on http://localhost:4000/api/v1
```

- `db:local` runs `mongodb-memory-server` as a persistent single server, so data survives restarts. Delete `./.data/mongo` to start fresh.
- In development, external services degrade safely:
  - **Mail.** With `RESEND_API_KEY` empty, emails are printed to the console.
  - **Turnstile.** With `TURNSTILE_SECRET` empty, the check is skipped and a warning is logged. It is always skipped in tests. Production requires it.
  - **Uploads.** With `BLOB_BUCKET` empty, `POST /admin/uploads` returns a short-lived signed `PUT /api/v1/uploads/local/:token`. Files land in `./.data/uploads` and are served at `/static/...`.
  - **Cal.com.** Webhook only, signed with `CAL_WEBHOOK_SECRET`.

## Scripts

| Script | What it does |
|---|---|
| `npm run start:dev` | Watch mode on port 4000 |
| `npm run build` / `npm run start:prod` | Compile to `dist/` and run `node dist/main` |
| `npm run db:local` | Persistent local MongoDB (127.0.0.1:27017, `./.data/mongo`) |
| `npm run seed` | Upserts design content. Idempotent: existing items are kept. `-- --reset` overwrites them with the design content. |
| `npm run seed:owner` | Creates the owner admin from env. `-- --reset-password` resets its password. |
| `npm run seed:demo-leads` | 25 demo leads over 8 weeks, plus bookings. Skipped if present; `-- --reset` recreates them. |
| `npm run seed:prod -- <owner\|content\|demo-leads>` | Same seeds from an existing build (Docker or production) |
| `npm test` | Unit tests (`src/**/*.spec.ts`) |
| `npm run test:e2e` | e2e tests (`test/*.e2e-spec.ts`), with in-memory MongoDB on random ports |
| `npm run lint` · `npm run typecheck` · `npm run format:check` | Static checks; CI runs all of them |

Tests run Jest with `--experimental-vm-modules`, because the NestJS 12 packages are ESM-only. Node ≥ 20.19 is required; CI and Docker use Node 24.

## Environment

Every variable is listed with comments in [`.env.example`](.env.example). The app validates env at boot (Joi) and refuses to start with a readable message.

| Group | Variables |
|---|---|
| App | `NODE_ENV`, `PORT` (4000), `API_PREFIX` (api), `CORS_ORIGIN` (comma list, exact match; required in production), `SITE_URL` (frontend, for email links), `API_PUBLIC_URL` (this API, for upload/static URLs) |
| Database | `MONGODB_URI` |
| Auth | `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL` (15m), `JWT_REFRESH_SECRET` (must differ), `JWT_REFRESH_TTL` (7d), `OWNER_EMAIL`, `OWNER_PASSWORD` |
| Leads | `IP_HASH_SALT`, `TURNSTILE_SECRET` (required in production) |
| Mail | `RESEND_API_KEY` (empty = console), `MAIL_FROM` |
| Cal.com | `CAL_WEBHOOK_SECRET` (empty = every webhook is rejected) |
| Storage | `UPLOADS_DIR` (dev), `BLOB_BUCKET`, `BLOB_REGION`, `BLOB_ENDPOINT` (R2/MinIO), `BLOB_ACCESS_KEY`, `BLOB_SECRET_KEY`, `BLOB_PUBLIC_URL` |
| Docs | `SWAGGER_USER`, `SWAGGER_PASSWORD` (production: docs only when both are set, behind basic auth) |

---

## Architecture

```
modules/   features (leads, projects, auth…)    ← business logic
   ↓
common/    reusable building blocks             ← decorators, guards, interceptors, filters, pipes
   ↓
core/      app-wide singletons, set up once     ← config, database, logger, cache, mail, storage
```

```
src/
├── main.ts · app.setup.ts         bootstrap; setupApp() is shared with the e2e tests
├── app.module.ts                  global guards / interceptors / filter
├── core/
│   ├── config/                    app · db · auth · mail · integrations configs + env.validation.ts
│   ├── database/                  database.module.ts · counters/ (atomic sequences) · seeds/ (cli + data/)
│   ├── logger/                    nestjs-pino: JSON logs, requestId, redaction of tokens/emails/passwords
│   ├── cache/                     in-memory TTL cache for public GETs
│   ├── events/                    EventEmitter2 (lead.created → notifications)
│   ├── mail/                      MailService → Resend (fetch) or Console provider
│   ├── storage/                   S3-compatible presigned PUT, or the local signed-token provider
│   ├── health/                    GET /health (Mongo ping, heap)
│   └── docs/                      Swagger (open in dev, basic auth or off in production)
├── common/
│   ├── constants/                 enums, budget bands (+ midpoints for the pipeline value)
│   ├── content/                   ModelRepository + CrudService for simple content modules
│   ├── decorators/                public · roles · current-user · response-message · skip-transform
│   │                              cache-public · serialize · transform helpers (Trim, TrimToNull…)
│   ├── guards/                    jwt-auth · roles · app-throttler · turnstile · webhook-signature (Cal.com)
│   ├── interceptors/              transform-response · logging · timeout · audit · cache · serialize
│   ├── pipes/                     sanitize ($ / . keys) · validation · parse-object-id
│   ├── filters/                   all-exceptions (the only filter; maps Mongo errors: 11000 → 409)
│   ├── exceptions/                AppException + ErrorCode
│   ├── repositories/              BaseRepository (lean reads, bounded finds, paginate)
│   └── utils/                     slug · money (paise) · hash · reference-id (BRF-2026-0142) · regex · with-id
└── modules/
    ├── auth/ · admins/            login, rotating refresh cookie, 2FA (TOTP)
    ├── leads/                     public create + admin inbox (filters, notes, status history)
    ├── notifications/             lead.created listener → owner alert + client confirmation emails
    ├── settings/                  singleton (_id "site"), public + owner PATCH (deep merge)
    ├── uploads/                   POST /admin/uploads, PUT /uploads/local/:token (dev)
    ├── projects/ · posts/         publish, reorder, next / related, readMinutes
    ├── services/ · plans/ · testimonials/ · faqs/ · technologies/ · ship-logs/ · lab-projects/
    ├── bookings/                  Cal.com webhook (signed, idempotent) + admin list
    ├── stats/                     dashboard overview ($facet aggregation, IST weeks)
    └── audit-logs/                who changed what (owner only)
```

### Request lifecycle

```
Request
  ├─ Middleware      request-id → helmet → compression → cookie-parser → body parser (100 kb) → CORS
  ├─ Guards          AppThrottler → JwtAuth (skips @Public) → Roles (@Roles) → Turnstile / CalSignature on their routes
  ├─ Interceptors ↓  TransformResponse → Logging → Timeout (10 s) → Audit → PublicCache
  ├─ Pipes           Sanitize ($ / . keys) → Validation (whitelist, forbidNonWhitelisted, transform) → ParseObjectId
  ├─ Controller → Service → Repository (only layer that touches Mongoose)
  └─ Errors          AllExceptionsFilter → { success: false, error: { code, message, fields? }, requestId }
```

- **Success envelope:** `{ success, message?, data, meta?, requestId, timestamp }`. Return a `Paginated` from a service to get `meta`. `@SkipTransform()` returns a raw body; health and the webhook use it.
- **Public cache:** `@CachePublic()` GETs are kept 60 s in memory and send `X-Cache: HIT|MISS`. Any successful admin write clears the cache.
- **Audit:** every successful `/admin/*` write stores `{ admin, action, entity, entityId, requestId, at }` and never the body. Entries expire after 12 months.
- **Indexes** (unique slugs, lead TTL, audit TTL) are created at boot, in every environment.

### Security notes

- Passwords: argon2id, with a dummy hash for unknown emails so timing doesn't reveal which emails exist.
- Tokens: the access JWT lasts 15 m. The refresh JWT lives in an httpOnly `rt` cookie (`path=/api/v1/auth`, `sameSite=strict`, `secure` in production), rotates on every use, and any reuse revokes every session.
- Leads store only `sha256(salt:ip)`, never the IP. A honeypot field returns a fake 201. Lead creation is limited to 5 per hour per IP.
- `trust proxy` is on in production, so `req.ip` is the client's.
- The CORS allow-list is exact.

---

## Deploy (not done automatically)

- **Docker:** `docker build -t portfolio-api . && docker run --env-file .env -p 4000:4000 portfolio-api`. The image is multi-stage, runs as non-root, uses tini, and has a `HEALTHCHECK` on `/api/v1/health`.
- **Render:** [`render.yaml`](render.yaml) is a Blueprint (Docker runtime, `rootDir: backend`, health check). Copy it to the repo root, or point the Blueprint at `backend/render.yaml`. Set the `sync: false` secrets in the dashboard.
- **Database:** MongoDB Atlas in Mumbai (ap-south-1). After the first deploy, run `npm run seed:prod -- owner` and `npm run seed:prod -- content` in the service shell.
- **CI:** [`.github/workflows/backend.yml`](../.github/workflows/backend.yml) runs on PRs touching `backend/**`: install, lint, format check, typecheck, unit tests, e2e tests, build, then a Docker build (no push).
- The app is stateless apart from the in-memory cache and rate limits. Move those to Redis before running more than one instance.

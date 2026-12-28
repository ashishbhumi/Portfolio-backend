# API contract

Base URL: `http://localhost:4000/api/v1` (production: `https://api.yourname.dev/api/v1`).
Swagger (dev only): `http://localhost:4000/docs`.

This is the source of truth for the frontend. Anything that differs from the original plan in [`ROADMAP.md`](ROADMAP.md) is marked **Δ**.

---

## Conventions

### Envelope

Every response, except `GET /health` and `POST /webhooks/cal`, uses one of these:

```jsonc
// success
{ "success": true, "message": "Lead created", "data": { /* … */ }, "requestId": "01J…", "timestamp": "2026-12-28T07:18:45.792Z" }
// paginated success: data is an array, meta is added
{ "success": true, "data": [ /* … */ ], "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }, "requestId": "…", "timestamp": "…" }
// error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Some fields need attention", "fields": { "contact.email": "contact.email must be an email" } }, "requestId": "…", "timestamp": "…" }
```

- `message` is present only on some mutations.
- `fields` is present only on validation and conflict errors. Its keys are dotted paths that match the request body.
- The `x-request-id` response header equals `requestId`.

### Error codes

| HTTP | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body or query failed validation (has `fields`). Unknown body fields are rejected too. |
| 400 | `BAD_REQUEST` | Malformed JSON, invalid ObjectId (`message: "Invalid id"`) |
| 401 | `UNAUTHORIZED` | Missing or invalid access token |
| 401 | `TOKEN_EXPIRED` | Access token expired. The frontend should call `/auth/refresh` and retry once. |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password |
| 401 | `INVALID_2FA_CODE` | Wrong TOTP code |
| 401 | `INVALID_SIGNATURE` | Webhook signature mismatch |
| 403 | `FORBIDDEN` | Logged in, but the role isn't allowed |
| 403 | `TURNSTILE_FAILED` | Bot check failed on `POST /leads` |
| 404 | `NOT_FOUND`, `LEAD_NOT_FOUND` | Route or resource missing |
| 408 | `REQUEST_TIMEOUT` | Handler took more than 10 s |
| 409 | `CONFLICT` | Duplicate unique value, e.g. slug (has `fields`) |
| 413 | `PAYLOAD_TOO_LARGE` | Body over 100 kb |
| 415 | `UNSUPPORTED_FILE` | Upload type or size not allowed |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL` | Unexpected error. No details are ever sent. |

### Common rules

- **Auth.**
  - `public` routes need nothing.
  - `admin` routes need `Authorization: Bearer <accessToken>`, and both `owner` and `editor` roles may call them.
  - `owner` routes need the owner role.
- **Ids** are 24-char hex strings in `id` (never `_id`).
- **Dates** are ISO 8601 strings in UTC.
- **Money.** INR is **integer paise** (`4000000` = ₹40,000). USD is whole dollars (`priceUsd: 500`).
- **Pagination query:**
  - `page`: ≥ 1, default 1
  - `limit`: 1–100, default 20
  - `sort`: `field` or `-field`. Only the listed fields are allowed; anything else falls back to the default sort.
- **Admin list endpoints** return the paginated envelope. **Public list endpoints** return a plain array, unless the endpoint says otherwise.
- **Cookies.** The refresh token lives in an httpOnly cookie `rt` (path `/api/v1/auth`). The frontend must send `credentials: 'include'`.
- **Every document** also has `createdAt` and `updatedAt`.

### Enums (mirror these in `frontend/src/constants/enums.ts`)

```ts
ProjectType   = 'website' | 'saas' | 'mobile' | 'ai' | 'other' | 'unsure'
WorkType      = 'website' | 'saas' | 'mobile' | 'ai'           // projects / case studies
BudgetTier    = 'xs' | 's' | 'm' | 'l' | 'unsure'
Currency      = 'INR' | 'USD'
LeadStatus    = 'new' | 'contacted' | 'call_booked' | 'proposal_sent' | 'won' | 'lost'
LeadScore     = 'hot' | 'warm' | 'cold'
Role          = 'owner' | 'editor'
PublishStatus = 'draft' | 'published'
AvailabilityStatus = 'open' | 'limited' | 'booked'
LabStatus     = 'live' | 'wip' | 'archived'
BookingStatus = 'scheduled' | 'cancelled' | 'rescheduled'
FaqPage       = 'home' | 'services' | 'process' | 'start'
TechCategory  = 'frontend' | 'backend' | 'mobile' | 'ai' | 'infra' | 'tools'
ShipLogTag    = 'project' | 'release' | 'writing' | 'lab'
UploadFolder  = 'projects' | 'testimonials' | 'avatars' | 'posts' | 'misc'
```

**Lead score rule:**
- tier `m` or `l` → `hot`
- tier `s`, or `unsure` with a non-empty message → `warm`
- otherwise `cold`

---

## Health (Feature 1)

### `GET /health` · public · no envelope

```json
{ "status": "ok", "info": { "mongodb": { "status": "up" }, "memory_heap": { "status": "up" } }, "error": {}, "details": { } }
```

When the DB is down, the status is 503 and `status: "error"`.

---

## Leads (Features 3, 5)

### `POST /leads` · public · Turnstile · 5 per hour per IP

```jsonc
// request
{
  "brief": {
    "projectTypes": ["saas"],                 // ProjectType[], 1–6, unique
    "budget": { "tier": "m", "currency": "INR" },
    "message": "We need a fleet dashboard…",  // optional, ≤ 2000 chars
    "stage": "idea",                          // optional, ≤ 100 chars (free text)
    "timeline": "next month"                  // optional, ≤ 100 chars (free text)
  },
  "contact": {
    "name": "Riya Sharma",                    // 2–100 chars
    "email": "riya@acme.in",
    "phone": "+919876543210",                 // optional, E.164
    "company": "Acme",                        // optional, ≤ 120 chars
    "timezone": "Asia/Kolkata"                // optional, IANA name
  },
  "source": {                                 // optional, every field optional (≤ 300 chars)
    "utmSource": "linkedin", "utmMedium": "social", "utmCampaign": "launch",
    "referrer": "https://www.linkedin.com/", "landingPage": "/services"
  },
  "turnstileToken": "…",                      // required in production; ignored in test, and in dev when TURNSTILE_SECRET is empty
  "website_url": ""                           // honeypot: must be empty
}
// 201
{ "success": true, "message": "Lead created", "data": { "reference": "BRF-2026-0142" } }
```

- A filled honeypot gets the same 201 with a fake reference, and nothing is saved.
- A wrong Turnstile token returns 403 `TURNSTILE_FAILED`.
- Too many requests return 429 `RATE_LIMITED`.
- Validation errors return 400 with `fields` such as `contact.email` or `brief.projectTypes`.

### Lead object (admin)

```ts
interface Lead {
  id: string;
  reference: string;                          // "BRF-2026-0142"
  brief: {
    projectTypes: ProjectType[];
    budget: { tier: BudgetTier; currency: Currency };
    message: string | null; stage: string | null; timeline: string | null;
  };
  contact: { name: string; email: string; phone: string | null; company: string | null; timezone: string | null };
  source: { utmSource: string | null; utmMedium: string | null; utmCampaign: string | null; referrer: string | null; landingPage: string | null };
  score: LeadScore;
  status: LeadStatus;
  readAt: string | null;                      // null = unread
  consentAt: string;
  notesCount: number;
  createdAt: string; updatedAt: string;
}
interface LeadDetail extends Lead {
  statusHistory: { status: LeadStatus; at: string; by: { id: string; name: string } | null }[];   // oldest first; first entry is "new" with by: null
  notes: { id: string; body: string; at: string; by: { id: string; name: string } }[];             // newest first
  bookings: Booking[];                        // Feature 12, soonest first
}
```

### `GET /admin/leads` · admin · paginated

| Query | Values |
|---|---|
| `status` | LeadStatus |
| `score` | LeadScore |
| `tier` | BudgetTier |
| `currency` | Currency |
| `type` | ProjectType (the lead's needs contain it) |
| `unread` | `true` |
| `q` | ≤ 100 chars; case-insensitive search over name, email, company, message and reference |
| `page`, `limit`, `sort` | `sort` fields: `createdAt` (default `-createdAt`), `score`, `status`, `contact.name` |

→ `data: Lead[]` + `meta`

### `GET /admin/leads/counts` · admin

```json
{ "byStatus": { "new": 3, "contacted": 5, "call_booked": 1, "proposal_sent": 2, "won": 4, "lost": 1 }, "byScore": { "hot": 4, "warm": 7, "cold": 5 }, "unread": 2, "total": 16 }
```

### `GET /admin/leads/:id` · admin

→ `LeadDetail`. The first open sets `readAt`.

### `PATCH /admin/leads/:id/status` · admin

Body `{ "status": "contacted" }` → `LeadDetail`. Message: `Status updated`. Setting the same status again is a no-op and adds no history entry.

### `POST /admin/leads/:id/notes` · admin

Body `{ "body": "Called, wants proposal by Friday" }` (1–2000 chars) → `LeadDetail`. Message: `Note added`.

### `PATCH /admin/leads/:id/read` · admin · **Δ** added

Body `{ "read": false }` → `LeadDetail`. Marks the lead read or unread.

### `DELETE /admin/leads/:id` · owner

→ `data: null`, message `Lead deleted`. This is a hard delete, used for privacy requests.

---

## Auth (Feature 4)

```ts
interface AdminUser { id: string; name: string; email: string; role: Role; twoFactorEnabled: boolean; lastLoginAt: string | null }
interface Session { accessToken: string; expiresIn: number /* seconds */; user: AdminUser }
```

| Method | Path | Auth | Body | → data |
|---|---|---|---|---|
| POST | `/auth/login` | public · 5 per minute | `{ email, password }` | `Session` + sets the `rt` cookie, **or** `{ requires2fa: true, tempToken }` (no cookie) |
| POST | `/auth/2fa/verify` | public · 5 per minute | `{ tempToken, code }` (6 digits) | `Session` + cookie |
| POST | `/auth/refresh` | public (cookie) | none | `Session` + a **rotated** cookie. 401 if the cookie is missing, invalid or reused. |
| POST | `/auth/logout` | public (cookie) | none | `null`. Clears the cookie and revokes the token. |
| GET | `/auth/me` | admin | none | `AdminUser` |
| POST | `/auth/2fa/setup` | admin | none | `{ qrDataUrl: string /* data:image/png… */, secret: string, otpauthUrl: string }` |
| POST | `/auth/2fa/enable` | admin | `{ code }` | `AdminUser` (`twoFactorEnabled: true`) |
| POST | `/auth/2fa/disable` **Δ** | admin | `{ code }` | `AdminUser` |

- The access token lasts 15 minutes and the refresh token 7 days.
- An expired access token returns 401 `TOKEN_EXPIRED`. Any other auth failure returns 401 `UNAUTHORIZED`.

---

## Settings (Feature 6)

```ts
interface Settings {
  availability: { status: AvailabilityStatus; nextSlot: string | null /* "March 2027" */; note: string | null };
  contact: { email: string; whatsapp: string | null /* digits with country code: 919876543210 */; location: string | null; timezone: string /* "Asia/Kolkata" */ };
  socials: { github: string | null; linkedin: string | null; x: string | null; dribbble: string | null; youtube: string | null };
  priceBands: Record<Currency, { tier: BudgetTier; label: string }[]>;
  seo: { title: string; description: string; ogImage: string | null };
  updatedAt: string;
}
```

| Method | Path | Auth | → data |
|---|---|---|---|
| GET | `/settings/public` | public | `Settings` (every field shown is safe to make public) |
| GET | `/admin/settings` | admin | `Settings` |
| PATCH | `/admin/settings` | owner | Body: any subset of the sections. Each section given is merged field by field, e.g. `{ "availability": { "status": "booked" } }`. → `Settings` |

---

## Uploads (Feature 7)

### `POST /admin/uploads` · admin

```jsonc
// request
{ "fileName": "cover.webp", "mimeType": "image/webp", "size": 482113, "folder": "projects" }
// 201
{ "uploadUrl": "http://localhost:4000/api/v1/uploads/local/<token>", "method": "PUT", "headers": { "Content-Type": "image/webp" }, "publicUrl": "http://localhost:4000/static/projects/01J…-cover.webp", "key": "projects/01J…-cover.webp", "expiresAt": "…" }
```

- Allowed types: `image/webp`, `image/png`, `image/jpeg`, `image/avif`, `application/pdf`. Maximum 10 MB.
- Anything else returns 415 `UNSUPPORTED_FILE`.
- Next, `PUT` the raw file to `uploadUrl` with exactly the returned `headers`, then save `publicUrl`.
- **Dev:** with no `BLOB_*` env, files go to `PUT /uploads/local/:token`. The token is HMAC-signed and lasts 5 minutes. Files are stored in `backend/.data/uploads` and served at `/static/...`.
- **Production:** an S3-compatible presigned URL. No auth header is needed on the PUT.
- `size` over 10 MB returns 400 `VALIDATION_ERROR` with `fields.size`.
- The S3 URL signs `Content-Length`, so the PUT body must be exactly `size` bytes (browsers set it automatically).
- **Local PUT** (`PUT /uploads/local/:token`, public, the token is the auth) → `200 { key, publicUrl, size }`. Errors:
  - 403 `INVALID_SIGNATURE`: the token is bad or expired
  - 415 `UNSUPPORTED_FILE`: the Content-Type doesn't match, or the file's bytes aren't really that type
  - 413 `PAYLOAD_TOO_LARGE`: the file is bigger than the declared `size`
- The key is `<folder>/<ULID>-<slug of file name>.<ext from mimeType>`.

---

## Projects (Feature 8)

```ts
interface Project {
  id: string; slug: string; title: string; client: string;
  type: WorkType; year: number;
  summary: string;                            // one-liner on cards
  role: string | null; duration: string | null; liveUrl: string | null;
  cover: string | null; coverAlt: string | null;
  accent: string | null;                      // hex used by the generated cover, e.g. "#dc4430"
  metrics: { label: string; value: string }[];   // e.g. { value: "38%", label: "faster dispatch" }
  stack: string[];
  sections: { problem: string; approach: string; build: string; results: string };   // markdown
  testimonialId: string | null;
  featured: boolean; order: number;
  status: PublishStatus; publishedAt: string | null;
  seo: { title: string | null; description: string | null };
  createdAt: string; updatedAt: string;
}
type ProjectCard = Omit<Project, 'sections' | 'seo' | 'testimonialId'>;
interface ProjectDetail extends Project { testimonial: Testimonial | null; next: { slug: string; title: string; type: WorkType; cover: string | null; accent: string | null } | null }
```

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/projects?type=&featured=true` | public | `ProjectCard[]`, published only, sorted by `order` |
| GET | `/projects/:slug` | public | `ProjectDetail`. 404 for drafts or unknown slugs. `next` is the next published project by order, and wraps around. |
| GET | `/admin/projects?status=&type=&q=&page&limit&sort` | admin | paginated `Project[]`. Default sort `order`; also `createdAt`, `year`, `title`. |
| GET | `/admin/projects/:id` | admin | `Project` |
| POST | `/admin/projects` | admin | Body: `Project` fields without id, status, publishedAt or dates. `title`, `type`, `year` and `summary` are required. `slug` defaults to `slugify(title)`. A duplicate slug returns 409 with `fields.slug`. Created as a draft. |
| PATCH | `/admin/projects/:id` | admin | Any subset of the create body |
| PATCH | `/admin/projects/:id/publish` | admin | `{ published: boolean }` sets status and publishedAt |
| PATCH | `/admin/projects/reorder` | admin | `{ ids: string[] }` sets order to each id's index. → `Project[]` sorted. |
| DELETE | `/admin/projects/:id` | admin | `null` |

- **Content admin bodies.**
  - Text fields are trimmed. Sending `""` for a nullable field stores `null`.
  - Nested objects (`sections`, `seo`) merge field by field on PATCH. Arrays are replaced whole.
- URL fields must be `http(s)://`; `localhost` is allowed for dev uploads.
- `slug` must match `^[a-z0-9]+(-[a-z0-9]+)*$`. Projects, posts and lab projects default it from the title or name.
- **Seed:** `npm run seed` loads this content from the design files.

---

## Services and plans (Feature 9)

```ts
interface Service {
  id: string; slug: string /* "websites" | "saas" | "mobile" | "ai" */; title: string; tagline: string; summary: string;
  includes: string[] /* "What you get" */; deliverables: string[]; typicalProjects: string[] /* Δ added */; timeline: string /* "3–6 weeks" */;
  fromPriceInr: number /* paise */; fromPriceUsd: number;
  order: number; published: boolean; createdAt: string; updatedAt: string;
}
interface Plan {
  id: string; slug: string; name: string; tagline: string;
  priceInr: number /* paise */; priceUsd: number; period: 'project' | 'month'; pricePrefix: string /* "from" */; priceNote: string /* Δ added, e.g. "fixed · 4–8 weeks" */;
  features: string[]; highlighted: boolean; ctaLabel: string;
  order: number; published: boolean; createdAt: string; updatedAt: string;
}
```

| Method | Path | Auth |
|---|---|---|
| GET | `/services` | public: `Service[]`, published, by order |
| GET | `/plans` | public: `Plan[]`, published, by order |
| GET / POST | `/admin/services` | admin (GET = plain array, all items) |
| GET / PATCH / DELETE | `/admin/services/:id` | admin |
| GET / POST | `/admin/plans` | admin |
| GET / PATCH / DELETE | `/admin/plans/:id` | admin |

---

## Trust content (Feature 10)

```ts
interface Testimonial { id: string; quote: string; name: string; role: string | null; company: string | null; avatar: string | null; projectId: string | null; rating: number /* 1–5 */; featured: boolean; published: boolean; order: number; createdAt: string; updatedAt: string }
interface Faq        { id: string; question: string; answer: string /* markdown */; page: FaqPage; order: number; published: boolean; createdAt: string; updatedAt: string }
interface Technology { id: string; name: string; category: TechCategory; featured: boolean; order: number; createdAt: string; updatedAt: string }
interface ShipLog    { id: string; date: string; title: string; version: string | null; note: string | null; tag: ShipLogTag; link: string | null; published: boolean; createdAt: string; updatedAt: string }
```

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/testimonials?featured=true` | public | published, by order |
| GET | `/faqs?page=process` | public | published, by order |
| GET | `/technologies?featured=true` | public | by category, then order |
| GET | `/ship-logs?limit=10&tag=` | public | published, newest date first. `limit` 1–50, default 10. |
| GET / POST | `/admin/testimonials`, `/admin/faqs`, `/admin/technologies`, `/admin/ship-logs` | admin | GET is a plain array of all items, sorted as in public |
| GET / PATCH / DELETE | `/admin/<same>/:id` | admin | |

---

## Writing and Lab (Feature 11)

```ts
interface Post { id: string; slug: string; title: string; dek: string; body: string /* markdown */; tags: string[]; readMinutes: number /* computed on save, 200 wpm */; cover: string | null; status: PublishStatus; publishedAt: string | null; createdAt: string; updatedAt: string }
type PostCard = Omit<Post, 'body'>;
interface PostDetail extends Post { related: PostCard[] /* up to 3 that share a tag */ }
interface LabProject { id: string; slug: string; name: string; description: string; repoUrl: string | null; liveUrl: string | null; stars: number; tags: string[]; status: LabStatus; year: number | null; order: number; published: boolean; createdAt: string; updatedAt: string }
```

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/posts?tag=&page&limit` | public | **paginated** `PostCard[]`, published, newest first |
| GET | `/posts/:slug` | public | `PostDetail`. 404 for drafts. |
| GET | `/lab-projects?tag=&status=` | public | `LabProject[]`, published, by order |
| GET / POST | `/admin/posts` | admin | GET is paginated (`status`, `q` filters) |
| GET / PATCH / DELETE | `/admin/posts/:id` | admin | `PATCH /admin/posts/:id/publish { published }` too |
| GET / POST | `/admin/lab-projects` | admin | plain array |
| GET / PATCH / DELETE | `/admin/lab-projects/:id` | admin | |

---

## Discovery calls (Feature 12)

```ts
interface Booking { id: string; calBookingId: string; leadId: string | null; leadReference: string | null; title: string; attendeeName: string; attendeeEmail: string; startTime: string; endTime: string; status: BookingStatus; meetingUrl: string | null; createdAt: string; updatedAt: string }
```

### `POST /webhooks/cal` · public · signed · no envelope

- Header `x-cal-signature-256`: the hex HMAC-SHA256 of the raw body, keyed with `CAL_WEBHOOK_SECRET`.
- Events handled: `BOOKING_CREATED`, `BOOKING_RESCHEDULED` and `BOOKING_CANCELLED`. Others are ignored, still with a 200.
- **Idempotency:** bookings are upserted by `calBookingId`, so sending the same event twice is safe.
- **Lead matching:**
  1. A `BRF-YYYY-NNNN` reference in the booking's notes, description or responses.
  2. Otherwise, the newest lead with the attendee's email.
- On create or reschedule, a lead with status `new` or `contacted` becomes `call_booked`. The history entry has `by: null`.
- On reschedule, the old booking (`payload.rescheduleUid`) gets status `rescheduled` and the new uid is stored as `scheduled`. On cancel, the booking gets `cancelled`.
- A missing or wrong signature, or an empty `CAL_WEBHOOK_SECRET`, returns 401 `INVALID_SIGNATURE`.
- Response: `{ "ok": true, "bookingId": "…" | null }`.

### `GET /admin/bookings?upcoming=true&leadId=&page&limit` · admin · paginated

Returns `Booking[]`. `upcoming=true` means start time in the future and status `scheduled`, soonest first. That leaves out cancelled bookings and bookings replaced by a reschedule. Otherwise the order is newest start first.

---

## Dashboard (Feature 13)

### `GET /admin/stats/overview` · admin

```jsonc
{
  "kpis": {
    "newThisWeek": 6,          // leads created in the last 7 days
    "newLastWeek": 4,          // 7–14 days ago
    "hot": 5,                  // open hot leads (status not won/lost)
    "callsBooked": 3,          // bookings with status scheduled, starting in the last 30 days or in the future
    "conversionRate": 0.24,    // won / (leads from the last 90 days); a 0–1 number
    "pipelineInr": 182500000   // paise: open leads' budget-tier midpoint (USD leads converted at ₹85)
  },
  "leadsPerWeek": [ { "weekStart": "2026-11-02", "hot": 2, "other": 3 } ],   // 8 weeks, oldest → newest, weeks start Monday (IST)
  "sources": [ { "source": "linkedin", "count": 7 }, { "source": "direct", "count": 5 } ],   // last 90 days, top 6; "direct" when no utmSource or referrer
  "byStatus": { "new": 3, "contacted": 5, "call_booked": 1, "proposal_sent": 2, "won": 4, "lost": 1 },
  "recentLeads": [ /* 5 newest Lead objects */ ],
  "upcomingCalls": [ /* next 3 Booking objects */ ]
}
```

**Δ** `recentLeads`, `upcomingCalls` and `byStatus` were added so the dashboard can load in one request.

---

## Audit log (Feature 14) · **Δ** added

### `GET /admin/audit-logs?entity=&page&limit` · owner · paginated

- Every successful admin `POST`, `PUT`, `PATCH` or `DELETE` under `/admin/*` is recorded. `entity` is the path segment after `/admin/`, e.g. `leads`.
- The request body is never stored. Entries expire after 12 months. Newest first.

```ts
{ id: string; admin: { id: string; name: string } | null; action: 'create' | 'update' | 'delete'; method: string; path: string; entity: string; entityId: string | null; requestId: string; at: string }
```

---

## Caching and hardening (Feature 14)

- **Public cache.** Public content GETs are cached in memory for 60 s, keyed by the full URL. Covered: settings/public, projects, services, plans, testimonials, faqs, technologies, ship-logs, posts and lab-projects.
  - The response header `X-Cache: HIT|MISS` shows which you got.
  - Any successful admin write clears the whole cache, so edits show up straight away.
- **Sanitising.** Keys that start with `$` or contain `.` are removed from bodies and queries before validation, so `{"email":{"$gt":""}}` returns 400 `VALIDATION_ERROR`.
- **Swagger** is at `/docs`:
  - open in development
  - in production, only when `SWAGGER_USER` and `SWAGGER_PASSWORD` are set (HTTP basic auth); otherwise off


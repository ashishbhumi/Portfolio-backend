# Build plan: feature by feature

> Master plan for both repos. Backend: https://github.com/ashishbhumi/Portfolio-backend · Frontend: https://github.com/ashishbhumi/Ashish-portfolio-fe. The two copies of this file are kept in step by hand.

This is the **master order** for the whole project. Build one feature at a time, end to end: backend, then frontend, then check the whole feature in the browser. Only after that move to the next feature.

- Detailed backend tasks: [backend/TASKS.md](https://github.com/ashishbhumi/Portfolio-backend/blob/main/TASKS.md)
- Detailed frontend tasks: [frontend/TASKS.md](https://github.com/ashishbhumi/Ashish-portfolio-fe/blob/main/TASKS.md)
- Designs: `../all-screens.html`

---

## How to use this file

1. Pick the next feature that isn't ticked.
2. Read the **Contract**: the endpoints and shapes both sides agree on.
3. Do the **BE tasks** in order. Check each endpoint in Swagger (`/docs`).
4. Do the **FE tasks** in order, against the real local API.
5. Run the **Feature demo**. If it works, tick the feature and commit.

**IDs match across files.** `BE-3.4` and `FE-3.4` both belong to Feature 3, so you always know which frontend work goes with which backend work.

**Size:** 🟢 ≤ 30 min · 🟡 ≤ 1 h · 🔴 more than an hour (split it)

**One repo, two deploys.** Keep `frontend/` and `backend/` in one git repo, in this `code/` folder. Vercel and Render both let you set a "root directory", so each project still deploys on its own.

**Local setup:**
- backend: `http://localhost:4000/api/v1`
- frontend: `http://localhost:5173`, with `VITE_API_URL` pointing at the backend

---

## Overview

| # | Feature | What you can see when it's done | BE | FE | Status |
|---|---|---|---|---|---|
| 0 | Project setup | Both projects start locally | 4 | 5 | ✅ |
| 1 | App shell and health | Site shell with theme. Footer shows "API online" | 7 | 11 | ✅ |
| 2 | API conventions | Every response and error has the same shape, and the FE shows them nicely | 16 | 4 | ✅ |
| 3 | **Lead capture** (Start a project) | The form saves a real lead, and emails go out | 13 | 11 | ✅ |
| 4 | Admin login | Login with 2FA. Refreshing the page keeps you logged in | 10 | 8 | ✅ |
| 5 | Lead inbox | Admin can see, filter, update and note leads | 3 | 9 | ✅ |
| 6 | Site settings and availability | The availability badge and contact details come from admin | 3 | 5 | ✅ |
| 7 | Uploads | Admin can upload images | 2 | 2 | ✅ |
| 8 | Work and case studies | Work page, case studies, and the admin project editor | 4 | 8 | ✅ |
| 9 | Services and pricing | Services, Process and plans, with ₹/$ prices from the DB | 3 | 6 | ✅ |
| 10 | Trust content | Testimonials, FAQs, tech stack, ship log | 5 | 6 | ✅ |
| 11 | Writing and Lab | Article and Lab pages | 3 | 4 | ✅ |
| 12 | Discovery calls | Cal.com booking after the form, shown in admin | 4 | 3 | ✅ |
| 13 | Dashboard | Admin KPIs and charts | 2 | 5 | ✅ |
| 14 | Polish and hardening | SEO, pre-render, ⌘K, accessibility, security, cache | 6 | 7 | ✅ |
| 15 | Ship | Live on `yourname.dev` + `api.yourname.dev` | 4 | 5 | 🟡 config done, deploy pending |

> 🎯 **First real milestone: Feature 3.** After features 0–3, the site already gets real leads. Everything after that is the admin side and content.

---

## Feature 0 · Project setup ✅

Two empty projects that start, lint and test.

| BE | FE |
|---|---|
| BE-0.1 Create the Nest project | FE-0.1 Create the Vite + React + TS project |
| BE-0.2 Lint and format | FE-0.2 Lint, format, `@/` alias |
| BE-0.3 Path aliases and folder skeleton | FE-0.3 Folder skeleton |
| BE-0.4 `.env.example` and config files | FE-0.4 `.env.example` and typed env |
| | FE-0.5 Vitest, Testing Library, MSW |

**Root:** at the `code/` level, run `git init`, add a `.gitignore` covering both `node_modules` folders and `.env`, and make the first commit.

**Feature demo:**
- `npm run start:dev` in `backend/` starts on port 4000.
- `npm run dev` in `frontend/` opens on 5173.
- Lint and tests pass in both.

---

## Feature 1 · App shell and health ✅

The design becomes React components, and the FE talks to the BE for the first time.

**Contract**

```
GET /api/v1/health   →   { status: "ok", info: { mongodb: { status: "up" } } }
```

| BE | FE |
|---|---|
| BE-1.1 Config module with env validation | FE-1.1 Design tokens and global styles |
| BE-1.2 Logger (Pino) | FE-1.2 Icon component |
| BE-1.3 Mongo connection | FE-1.3 UI kit 1: Button, Pill, Tag, Card, Kbd |
| BE-1.4 Bootstrap: prefix, versioning, helmet, CORS | FE-1.4 UI kit 2: Input, Select, Switch, Chip, Toast, Sheet, Drawer |
| BE-1.5 Health endpoint | FE-1.5 Theme (dark/light, no flash) |
| BE-1.6 Swagger | FE-1.6 Store, typed hooks, providers |
| BE-1.7 Events module | FE-1.7 Router, PublicLayout, AdminLayout stub |
| | FE-1.8 `baseApi` + health check in the footer |
| | FE-1.9 Reveal, SectionHead, useful hooks |
| | FE-1.10 Home page, static parts |
| | FE-1.11 404 page |

**Feature demo:**
- The home hero matches `home-design.html` in both themes.
- The footer shows a green "API online" dot (dev only).
- When you stop the backend, the dot turns grey.

---

## Feature 2 · API conventions ✅

The rules every later feature follows: one response shape, one error shape, validation, pagination.

**Contract**

```jsonc
// success
{ "success": true, "message": "…", "data": {}, "meta": { "page": 1, "limit": 20, "total": 42 }, "requestId": "01J…", "timestamp": "…" }
// error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "fields": { "contact.email": "Invalid email" } }, "requestId": "01J…", "timestamp": "…" }
```

| BE | FE |
|---|---|
| BE-2.1 Enums and budget bands | FE-2.1 Unwrap the envelope in `baseApi` |
| BE-2.2 Request id middleware | FE-2.2 Error helpers: message, field errors, request id |
| BE-2.3 Error codes and `AppException` | FE-2.3 Global error toast |
| BE-2.4 Response interfaces | FE-2.4 Mirror enums, budget bands, ₹/$ formatting |
| BE-2.5 `@ResponseMessage` and `@SkipTransform` | |
| BE-2.6 Transform response interceptor | |
| BE-2.7 Global validation pipe → `fields` | |
| BE-2.8 All-exceptions filter | |
| BE-2.9 Mongo exception filter | |
| BE-2.10 Logging and timeout interceptors | |
| BE-2.11 `ParseObjectIdPipe` | |
| BE-2.12 Pagination DTO | |
| BE-2.13 Base repository | |
| BE-2.14 `@Serialize` and utils | |
| BE-2.15 Test app helper (in-memory Mongo) | |
| BE-2.16 Sample route + e2e test for the conventions | |

**Feature demo:**
- Calling an unknown route from the FE shows a toast: "Not found · ref 01J…".
- `formatInr(25000000)` prints `₹2,50,000`.

---

## Feature 3 · Lead capture (Start a project) 🎯 ✅

This is why the site exists. It's the 3-step form from `start-design.html`.

**Contract**

```jsonc
POST /api/v1/leads            // public, Turnstile, 5 requests per hour per IP
{
  "brief":   { "projectTypes": ["saas"], "budget": { "tier": "m", "currency": "INR" }, "message": "…" },
  "contact": { "name": "Riya", "email": "riya@acme.in", "phone": "+9198…", "timezone": "Asia/Kolkata" },
  "source":  { "utmSource": "linkedin", "referrer": "…", "landingPage": "/services" },
  "turnstileToken": "…",
  "website_url": ""                       // honeypot, must stay empty
}
→ 201 { "success": true, "message": "Lead created", "data": { "reference": "BRF-2026-0142" } }
```

| BE | FE |
|---|---|
| BE-3.1 Lead schema (+ TTL index) | FE-3.1 `leadsApi.createLead` + types |
| BE-3.2 `CreateLeadDto` | FE-3.2 `startFormSlice` + saved draft |
| BE-3.3 Lead score (pure function) | FE-3.3 Start page shell: progress, steps, trust panel |
| BE-3.4 Reference id generator | FE-3.4 Step 1: project type cards |
| BE-3.5 Leads repository | FE-3.5 Step 2: budget chips + ₹/$ switch |
| BE-3.6 `LeadsService.create()` | FE-3.6 Step 3: contact fields + validation |
| BE-3.7 Turnstile guard and honeypot | FE-3.7 Turnstile widget |
| BE-3.8 Public `POST /leads` | FE-3.8 UTM and referrer capture |
| BE-3.9 `lead.created` event | FE-3.9 Submit: loading, success, error fallback |
| BE-3.10 Mail service (Resend + console) | FE-3.10 Point every CTA at `/start` |
| BE-3.11 Email templates | FE-3.11 Tests for the form |
| BE-3.12 Lead-created listener | |
| BE-3.13 Public leads e2e test | |

**Feature demo:**
1. Open `/start?type=saas`, pick a budget, fill in your name and email, and send.
2. The success screen shows `BRF-2026-0001`.
3. The lead is in MongoDB with the right score.
4. The backend console prints the 2 emails.
5. Refreshing in the middle of the form keeps the draft.

---

## Feature 4 · Admin login ✅

**Contract**

```
POST /auth/login          { email, password }  → { accessToken } + httpOnly refresh cookie
                                                  or { requires2fa: true, tempToken }
POST /auth/2fa/verify     { tempToken, code }   → { accessToken } + cookie
POST /auth/refresh        (cookie)              → { accessToken } + rotated cookie
POST /auth/logout
GET  /auth/me                                   → { id, name, email, role, twoFactorEnabled }
POST /auth/2fa/setup  →  { qrDataUrl }   ·   POST /auth/2fa/enable { code }
```

| BE | FE |
|---|---|
| BE-4.1 Admin schema | FE-4.1 `authApi` + `authSlice` (token kept in memory) |
| BE-4.2 Seed the owner account | FE-4.2 Re-auth `baseQuery` (refresh once on a 401) |
| BE-4.3 Login endpoint | FE-4.3 Restore the session on load |
| BE-4.4 JWT strategy + global guard | FE-4.4 Login page |
| BE-4.5 `@Public()`, applied to health and `POST /leads` | FE-4.5 2FA code step |
| BE-4.6 `@CurrentUser()` + `/auth/me` | FE-4.6 `RequireAuth` / `RequireRole` routes |
| BE-4.7 Roles guard + `@Roles()` | FE-4.7 AdminLayout: sidebar, tab bar, logout |
| BE-4.8 Refresh rotation + logout | FE-4.8 2FA setup screen |
| BE-4.9 Two-factor (TOTP) | |
| BE-4.10 Rate limiting | |

**Feature demo:**
- Log in at `/admin/login`, enter the 2FA code, and the admin shell opens.
- Press F5 and you're still logged in.
- Log out, then visit `/admin` and you're sent back to login.
- After 6 wrong passwords you see "Too many attempts".

---

## Feature 5 · Lead inbox ✅

**Contract**

```
GET    /admin/leads?status=&score=&tier=&currency=&q=&page=&limit=&sort=   → data[] + meta
GET    /admin/leads/counts                                                → { new: 3, contacted: 5, … }
GET    /admin/leads/:id
PATCH  /admin/leads/:id/status     { status }
POST   /admin/leads/:id/notes      { body }
DELETE /admin/leads/:id            (owner only)
```

| BE | FE |
|---|---|
| BE-5.1 Admin list, detail, counts | FE-5.1 Admin endpoints + cache tags |
| BE-5.2 Status, notes, delete | FE-5.2 Leads table + pagination |
| BE-5.3 Admin leads e2e test | FE-5.3 Filters + search in the URL |
| | FE-5.4 Lead drawer |
| | FE-5.5 Status change (optimistic) + notes |
| | FE-5.6 Board layout |
| | FE-5.7 Unread badge in the sidebar |
| | FE-5.8 Delete lead (owner) |
| | FE-5.9 Tests with MSW |

**Feature demo:**
- Send a lead from `/start`. It appears in `/admin/leads` with a "new" badge.
- Open it and move it to "contacted". The change shows in the history.
- Filter `?score=hot` and switch to the board view.

---

## Feature 6 · Site settings and availability ✅

**Contract**

```
GET   /settings/public   → { availability: { status, nextSlot, note }, contact: { email, whatsapp }, socials, priceBands }
GET   /admin/settings · PATCH /admin/settings
```

| BE | FE |
|---|---|
| BE-6.1 Settings schema (singleton) | FE-6.1 `settingsApi` |
| BE-6.2 Public settings endpoint | FE-6.2 Availability badge from the API |
| BE-6.3 Admin settings endpoints | FE-6.3 Footer contact, WhatsApp, socials |
| | FE-6.4 Admin Settings page |
| | FE-6.5 Start form price bands from settings |

**Feature demo:** set availability to "Booked till March" in admin. The home badge changes after a reload.

---

## Feature 7 · Uploads ✅

**Contract**

```
POST /admin/uploads { fileName, mimeType, size }  →  { uploadUrl, publicUrl, key }
then the browser sends: PUT uploadUrl (the file)
```

| BE | FE |
|---|---|
| BE-7.1 Storage service (presigned URLs) | FE-7.1 `useUpload` hook (with progress) |
| BE-7.2 Uploads endpoint | FE-7.2 `ImageUpload` component |

**Feature demo:** upload an image in admin. A preview appears, and `publicUrl` opens the image.

---

## Feature 8 · Work and case studies ✅

**Contract**

```
GET /projects?type=        · GET /projects/:slug               (published only)
GET /admin/projects        · POST · PATCH /:id · DELETE /:id
PATCH /admin/projects/:id/publish · PATCH /admin/projects/reorder { ids: [] }
```

| BE | FE |
|---|---|
| BE-8.1 Project schema + admin CRUD | FE-8.1 `projectsApi` |
| BE-8.2 Public project routes | FE-8.2 CaseCard + CaseCover |
| BE-8.3 Publish + reorder | FE-8.3 Work page with filters |
| BE-8.4 Seed script + sample projects | FE-8.4 Case study page with scroll-spy |
| | FE-8.5 Home: featured work |
| | FE-8.6 Admin projects list + reorder |
| | FE-8.7 Project editor |
| | FE-8.8 Loading, empty and not-found states |

**Feature demo:**
- Create a draft in admin. It doesn't show on `/work`.
- Publish it. It shows on `/work` and on home (if featured).
- `/work/fleetpilot` renders the full case study.

---

## Feature 9 · Services and pricing ✅

**Contract**

```
GET /services · GET /plans          GET/POST/PATCH/DELETE /admin/services · /admin/plans
Prices are stored in paise (fromPriceInr: 4000000 = ₹40,000) + priceUsd
```

| BE | FE |
|---|---|
| BE-9.1 Services module | FE-9.1 `servicesApi` + `plansApi` |
| BE-9.2 Plans module | FE-9.2 PriceTag + ₹/$ preference |
| BE-9.3 Seed services + plans | FE-9.3 Services page with sticky tabs |
| | FE-9.4 Process page: steps + plans |
| | FE-9.5 Home: services section |
| | FE-9.6 Admin Services & pricing page |

**Feature demo:** change the "Websites from" price in admin. `/services` and home update, and the ₹/$ toggle still works.

---

## Feature 10 · Trust content ✅

Testimonials, FAQs, tech stack, ship log.

| BE | FE |
|---|---|
| BE-10.1 Testimonials module | FE-10.1 APIs for the four content types |
| BE-10.2 FAQs module | FE-10.2 Home: testimonials, stack, recently shipped |
| BE-10.3 Technologies module | FE-10.3 Process page: FAQ accordion |
| BE-10.4 Ship logs module | FE-10.4 About page |
| BE-10.5 Seed trust content | FE-10.5 Admin Testimonials page |
| | FE-10.6 Admin Ship log page |

> FAQs and technologies have no admin screen in the design. Manage them through Swagger and the seed script for now.

**Feature demo:** add a ship log entry in admin. It shows on About and in the home "Recently shipped" list.

---

## Feature 11 · Writing and Lab ✅

| BE | FE |
|---|---|
| BE-11.1 Posts module | FE-11.1 `postsApi` + `labApi` |
| BE-11.2 Lab projects module | FE-11.2 Markdown renderer (safe) |
| BE-11.3 Seed posts + lab | FE-11.3 Article page |
| | FE-11.4 Lab page with filters |

> Posts have no admin screen in the design. Write them through Swagger first, and add an admin editor later if you need one.

**Feature demo:** `/lab` lists the projects, the filter works, and `/writing/<slug>` renders markdown with code blocks.

---

## Feature 12 · Discovery calls (Cal.com) ✅

**Contract**

```
POST /webhooks/cal        (signed by Cal.com, idempotent)  → creates a booking, sets the lead to call_booked
GET  /admin/bookings?upcoming=true
GET  /admin/leads/:id     → now also includes bookings[]
```

| BE | FE |
|---|---|
| BE-12.1 Webhook signature guard | FE-12.1 Cal.com embed on the Start success screen |
| BE-12.2 Cal.com bookings webhook | FE-12.2 Booked call shown in the lead drawer |
| BE-12.3 Admin bookings list | FE-12.3 `UpcomingCalls` card |
| BE-12.4 Bookings in lead detail | |

**Feature demo:**
1. Send the form, then book a slot on the success screen.
2. The lead becomes "call booked", and the drawer shows the time in IST.
3. Sending the same webhook again doesn't create a second booking.

---

## Feature 13 · Dashboard ✅

**Contract**

```
GET /admin/stats/overview → { kpis: { newThisWeek, hot, callsBooked, conversion, pipelineInr }, leadsPerWeek: [...], sources: [...] }
```

| BE | FE |
|---|---|
| BE-13.1 Stats aggregation | FE-13.1 `statsApi` |
| BE-13.2 Stats e2e with seeded leads | FE-13.2 KPI cards + count-up |
| | FE-13.3 Bar chart (leads per week) |
| | FE-13.4 Dashboard page |
| | FE-13.5 Empty and loading states |

**Feature demo:** the KPI numbers match a manual count of seeded leads.

---

## Feature 14 · Polish and hardening ✅

| BE | FE |
|---|---|
| BE-14.1 Cache public GETs | FE-14.1 SEO: meta, OG, sitemap, robots |
| BE-14.2 Audit log | FE-14.2 Pre-render public pages |
| BE-14.3 Input sanitising | FE-14.3 Command palette ⌘K |
| BE-14.4 Production CORS and cookies | FE-14.4 Accessibility pass |
| BE-14.5 Protect Swagger | FE-14.5 Performance (Lighthouse ≥ 90) |
| BE-14.6 Graceful shutdown | FE-14.6 Analytics + form funnel events |
| | FE-14.7 Error boundary and API-down states |

**Feature demo:**
- Lighthouse scores 90+ on home, work and start.
- "View source" on `/work` shows real HTML.
- `{"email":{"$gt":""}}` is rejected.

---

## Feature 15 · Ship

| BE | FE |
|---|---|
| BE-15.1 CI (GitHub Actions) | FE-15.1 CI: lint, typecheck, test, build |
| BE-15.2 Dockerfile | FE-15.2 Deploy to Vercel (SPA fallback, env) |
| BE-15.3 Deploy: Atlas Mumbai + Render | FE-15.3 Domain + HTTPS |
| BE-15.4 Domain `api.yourname.dev` + seed the owner | FE-15.4 Real content, images, OG, favicon |
| | FE-15.5 Launch checklist |

**Feature demo (the final one):**
1. Open `https://yourname.dev` on your phone and send a real brief.
2. The lead shows up in admin, both emails arrive, and Cal.com booking works.

---

## Rules for every feature

- **BE first, then FE.** The contract is decided before UI work starts. If it has to change, update this file.
- **Enums change in two places:** `backend/src/common/constants` and `frontend/src/constants`.
- **One commit per task:** `feat(leads): add create lead endpoint (BE-3.8)`
- **A feature is done** only when its demo works end to end on localhost.

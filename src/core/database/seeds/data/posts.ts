/**
 * Posts from lab.html; the first carries the full article from article.html.
 * readMinutes is computed from the body on save, so short placeholder bodies read as 1 min.
 */
export const POSTS: {
  slug: string;
  title: string;
  dek: string;
  tags: string[];
  publishedAt: string;
  body: string;
}[] = [
  {
    slug: 'how-i-scope-an-mvp-in-one-week',
    title: 'How I scope an MVP in one week',
    dek: 'The five-day process I use with founders before writing a line of code, and the one-page document that comes out of it.',
    tags: ['process', 'founders', 'mvp'],
    publishedAt: '2026-11-18',
    body: `Most failed MVPs don't fail because of bad code. They fail because nobody agreed, in writing, on what "done" meant. Three months later the founder has spent ₹6 lakh, the app does twelve things badly, and launch is "two more weeks" away. Again.

So before I write any code, I spend one focused week with the founder. At the end of it we both sign a single page that says what we're building, what we're not, how long it takes and what it costs. Here's exactly how that week goes.

## Why a week, not a month

A month of discovery sounds thorough. In practice it turns into meetings about meetings. A week is long enough to understand the business and short enough that we stay focused on decisions, not documents.

It also keeps the cost small. If we discover in the scope week that the idea needs a different approach, or no app at all, you've spent a week, not a quarter.

## Monday · Listen

A 90-minute call, recorded with permission. I ask a lot of questions and talk very little. The most useful ones:

- **Who is the first user, by name?** Not "SMBs". An actual person or business you can call.
- **What do they do today instead?** WhatsApp groups and Excel are the most common answer in India, and that's fine. It's our real competitor.
- **What has to be true in 90 days for this to be worth it?** Ten paying clinics? A demo for investors? This decides everything else.

## Tuesday · Map the journey

I turn Monday's notes into one user journey, start to finish, for the first user only. Sign up, do the one core thing, get value, pay. Every step is a box. Anything that isn't on that path is parked for later.

> If a feature isn't on the path from "first visit" to "first payment", it isn't in the MVP.

### The parking lot

Founders worry that parked ideas will be lost. So they go into a visible list called the parking lot. It usually holds 15 to 30 items by Wednesday. Most of them never come back, and that's a good thing.

## Wednesday · Cut ruthlessly

This is the hardest day. We go through every box on the journey and ask: can we fake it, buy it, or skip it for launch?

**Fake it, buy it, skip it.** Admin approvals can be a WhatsApp message to you. Payments can be a Razorpay link before they're a full checkout. Analytics can be a weekly spreadsheet. Build only what makes the product yours.

A typical MVP shrinks by 40% on Wednesday. That's the single biggest saving in the whole project.

## Thursday · Sketch and stack

I sketch the five to eight key screens in low fidelity, enough to click through on a phone. At the same time I pick the stack and write down the data model, because data mistakes are the expensive ones to fix later.

\`\`\`js
// The whole data model for a clinic booking MVP
clinics  { name, city, slots[], razorpayAccountId }
patients { name, phone, clinicId }
bookings { patientId, clinicId, startsAt, status, paymentId }
\`\`\`

Three collections. If the data model for your MVP doesn't fit on one screen, the scope probably isn't small enough yet.

## Friday · Commit on paper

Everything goes into one page. Not a 40-page spec that nobody reads. One page you could stick on a wall.

| | |
|---|---|
| **For** | Physiotherapy clinics in Pune with 1–3 doctors |
| **Goal** | 10 clinics taking paid bookings in 90 days |
| **In** | Clinic signup, slot setup, patient booking, UPI payment, SMS reminder |
| **Out** | Reports · Multi-branch · Patient app (parking lot) |
| **Time** | 6 weeks, weekly demo every Friday |
| **Price** | ₹3,20,000 fixed · 30 / 40 / 30 milestones |

Once it's signed, changes still happen, and that's normal. But every change is now a conscious trade: add this, remove that, or move the date. No more silent scope creep.

## What it costs

I charge the scope week as a small fixed fee, and it's credited against the build if we go ahead. If we don't, you keep the scope document, the screen sketches and the data model. Any good developer can build from them.

In seven years, this one week has saved my clients more money than any technology choice I've made. If you're about to start an MVP, steal the process, with or without me.`,
  },
  {
    slug: 'what-a-3-lakh-mvp-actually-includes',
    title: 'What a ₹3 lakh MVP actually includes',
    dek: 'A line-by-line breakdown, so you can compare quotes fairly.',
    tags: ['pricing', 'founders', 'mvp'],
    publishedAt: '2026-10-22',
    body: 'A line-by-line breakdown of a typical ₹3 lakh MVP: discovery, design, build, launch and the first 30 days of fixes, so you can compare quotes fairly.',
  },
  {
    slug: 'adding-ai-to-an-existing-product',
    title: 'Adding AI to an existing product without breaking it',
    dek: 'Start with one boring, high-value workflow. Measure it. Then expand.',
    tags: ['ai', 'product'],
    publishedAt: '2026-09-30',
    body: 'Start with one boring, high-value workflow. Measure it with a small evaluation set. Only then expand to the next one.',
  },
  {
    slug: 'upi-razorpay-and-the-checkout-that-converts',
    title: 'UPI, Razorpay and the checkout that converts',
    dek: 'Small details that lifted payment success from 71% to 89%.',
    tags: ['payments', 'india'],
    publishedAt: '2026-08-14',
    body: 'Small checkout details, from UPI intent links to retry screens, that lifted payment success from 71% to 89%.',
  },
  {
    slug: 'why-i-send-a-demo-link-every-friday',
    title: 'Why I send a demo link every Friday',
    dek: 'The cheapest way to kill surprises on a software project.',
    tags: ['process', 'founders'],
    publishedAt: '2026-07-02',
    body: 'A five-minute Loom, a staging link and a short written note every Friday. The cheapest way to kill surprises on a software project.',
  },
  {
    slug: 'react-native-or-native-2026',
    title: 'React Native or native? An honest answer for 2026',
    dek: 'When cross-platform is right, and the two cases where it isn’t.',
    tags: ['mobile'],
    publishedAt: '2026-05-19',
    body: 'When cross-platform is the right call, and the two cases where going native still wins.',
  },
];

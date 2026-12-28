/**
 * The 8 projects from work.html (same order). Fleetpilot carries the full case study
 * from case-study.html; the others have a short story until real write-ups exist.
 */
export const PROJECTS = [
  {
    slug: 'fleetpilot',
    title: 'Fleetpilot',
    client: 'Fleetpilot Logistics',
    type: 'saas',
    year: 2026,
    summary:
      'A dispatch platform for a regional logistics company, from idea to 400 daily drivers in 10 weeks.',
    role: 'Design, build, launch',
    duration: '10 weeks',
    liveUrl: 'https://fleetpilot.app',
    accent: '#3ddc97',
    coverAlt: 'Fleetpilot dispatch board with live routes and on-time stats',
    featured: true,
    metrics: [
      { value: '−41%', label: 'dispatch time' },
      { value: '3.2×', label: 'faster quotes' },
      { value: '99.9%', label: 'uptime' },
      { value: '10wk', label: 'first call to launch' },
    ],
    stack: [
      'Next.js',
      'TypeScript',
      'Node.js',
      'MongoDB Atlas',
      'BullMQ + Redis',
      'React Native',
      'Google Maps API',
      'AWS',
      'Sentry',
    ],
    testimonial: 'fleetpilot',
    seo: {
      title: 'Fleetpilot case study: dispatch in minutes, not hours',
      description:
        'How a regional logistics company replaced spreadsheets and WhatsApp groups with one dispatch platform, and cut dispatch time by 41%.',
    },
    sections: {
      problem: `## 400 drivers, run from a spreadsheet.

Fleetpilot moves goods for manufacturers across six cities. In 2025 their whole dispatch ran on a shared spreadsheet, three WhatsApp groups and a lot of phone calls.

Every morning, two dispatchers matched orders to trucks by hand. A single change, like a truck breaking down, meant calling drivers one by one. Customers waited hours for a quote because nobody could see which trucks were free.

Off-the-shelf fleet tools didn't fit. They were built for courier networks, priced per vehicle, and couldn't handle Fleetpilot's mix of full-truck and part-load orders.

> "We were growing, but every new truck made the morning harder, not easier."

The goal was clear: one place to see every truck, assign work in minutes, and quote customers while they're still on the phone.`,
      approach: `## Sit with the dispatchers first.

I spent the first week in discovery: two mornings watching dispatchers work, then a written scope with a fixed price. We agreed to ship the smallest version that would replace the spreadsheet, then grow it.

- **One screen for the morning rush.** Orders on the left, trucks on the right, drag to assign.
- **Suggest, don't decide.** The system proposes the best truck; a person confirms it.
- **Drivers stay on their phones.** A simple app replaces the WhatsApp groups.

| Before · 22 min | After · 13 min |
|---|---|
| Shared spreadsheet, edited by two people at once | One live dispatch board |
| Three WhatsApp groups for updates | Driver app with stops and proof of delivery |
| Quotes took 2–4 hours | Quotes in under an hour |
| No record of who changed what | Full history for every order |`,
      build: `## Boring tech, shipped every week.

The build ran in weekly sprints with a live staging link and a written update every Friday. Dispatchers tested each week's changes on real orders, which caught problems early.

Two apps, one API. Slow work (route suggestions, notifications) runs in a queue so the board never waits.

MongoDB fit well because orders change shape a lot: part-loads, multi-drop routes, special handling notes. Every change is stored as an event, so the team can see exactly what happened to any order.`,
      results: `## Calmer mornings, faster quotes.

The platform went live in week 10, with both dispatchers trained in a single afternoon. Within the first month, the spreadsheet was retired.

- Average dispatch time fell from 22 to 13 minutes (−41%).
- Quotes now go out 3.2× faster, often while the customer is still on the call.
- Fleetpilot added 60 trucks without hiring another dispatcher.

### What I'd do again

- **Watch the work before designing it.** Two mornings with the dispatchers shaped the board more than any spec.
- **Let people confirm, not the algorithm.** Suggestions built trust fast. Full automation would have been rejected.
- **Ship to real users every week.** Weekly testing on live orders caught the edge cases early, and cheaply.`,
    },
  },
  {
    slug: 'ledgerly-ai',
    title: 'Ledgerly AI',
    client: 'Ledgerly',
    type: 'ai',
    year: 2026,
    summary: 'A finance assistant that answers questions from company ledgers, with sources.',
    accent: '#8b9cff',
    metrics: [{ value: '12k', label: 'questions / month' }],
    stack: ['Claude API', 'MongoDB Atlas Vector Search', 'Node.js', 'Next.js'],
    testimonial: 'ledgerly',
  },
  {
    slug: 'kinfit',
    title: 'Kinfit',
    client: 'Kinfit',
    type: 'mobile',
    year: 2025,
    summary: 'A fitness app built with React Native, with offline workouts and health sync.',
    accent: '#f5a524',
    metrics: [{ value: '4.8★', label: 'store rating' }],
    stack: ['React Native', 'Expo', 'Node.js', 'MongoDB'],
    testimonial: 'kinfit',
  },
  {
    slug: 'clinicdesk',
    title: 'ClinicDesk',
    client: 'ClinicDesk',
    type: 'saas',
    year: 2025,
    summary: 'Online booking, UPI payments and WhatsApp reminders for physio clinics in Pune.',
    accent: '#2fb6d6',
    metrics: [{ value: '−38%', label: 'no-shows' }],
    stack: ['Next.js', 'Node.js', 'MongoDB', 'Razorpay', 'WhatsApp Cloud API'],
    testimonial: 'clinicdesk',
  },
  {
    slug: 'northfield-studio',
    title: 'Northfield Studio',
    client: 'Northfield',
    type: 'website',
    year: 2025,
    summary: 'A marketing site for an architecture studio that the team can edit themselves.',
    accent: '#e2725b',
    metrics: [{ value: '+63%', label: 'enquiries' }],
    stack: ['Next.js', 'Headless CMS', 'Vercel'],
    testimonial: 'northfield',
  },
  {
    slug: 'mandi-connect',
    title: 'Mandi Connect',
    client: 'Mandi Connect',
    type: 'mobile',
    year: 2025,
    summary:
      'A B2B marketplace app connecting traders and farmer groups, built for low-end Android phones.',
    accent: '#9bd34a',
    metrics: [{ value: '₹2.4 Cr', label: 'trade in 6 months' }],
    stack: ['React Native', 'Node.js', 'MongoDB', 'MSG91'],
    testimonial: 'mandi-connect',
  },
  {
    slug: 'documind',
    title: 'DocuMind',
    client: 'DocuMind',
    type: 'ai',
    year: 2026,
    summary: 'Private AI search over 40,000 documents for a chartered accountancy firm.',
    accent: '#c084fc',
    metrics: [{ value: '6 hrs', label: 'saved per person / week' }],
    stack: ['Claude API', 'MongoDB Atlas Vector Search', 'AWS Mumbai'],
  },
  {
    slug: 'saffron-and-co',
    title: 'Saffron & Co',
    client: 'Saffron & Co',
    type: 'website',
    year: 2024,
    summary:
      'A restaurant website with direct online orders, so fewer orders go through aggregators.',
    accent: '#f59e0b',
    metrics: [{ value: '+52%', label: 'direct orders' }],
    stack: ['Next.js', 'Razorpay', 'Vercel'],
  },
] as const;

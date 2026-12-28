/** From work.html, home-design.html and about.html. `key` links projects to their quote. */
export const TESTIMONIALS = [
  {
    key: 'fleetpilot',
    quote:
      'We went from a napkin sketch to paying customers in ten weeks. It felt like having a CTO on the team.',
    name: 'Maya Chen',
    role: 'Founder',
    company: 'Fleetpilot',
    featured: true,
  },
  {
    key: 'ledgerly',
    quote:
      'The AI assistant actually works in production. Clear thinking, clean code, and every decision written down.',
    name: 'Daniel Okafor',
    role: 'Head of Product',
    company: 'Ledgerly',
    featured: true,
  },
  {
    key: 'northfield',
    quote:
      'Fast, calm and honest about trade-offs. Our new site doubled demo requests in the first month.',
    name: 'Sofia Martins',
    role: 'Marketing Lead',
    company: 'Northfield',
    featured: true,
  },
  {
    key: 'clinicdesk',
    quote:
      'Patients book and pay on their own now. My front desk finally has time for the people in the clinic.',
    name: 'Dr. Neha Kulkarni',
    role: 'Founder',
    company: 'ClinicDesk',
    featured: false,
  },
  {
    key: 'mandi-connect',
    quote:
      'The app works on the cheapest phones our traders use. That one decision made the whole thing work.',
    name: 'Rajesh Patil',
    role: 'Director',
    company: 'Mandi Connect',
    featured: false,
  },
  {
    key: 'kinfit',
    quote:
      'No drama, no excuses. Fixed price, delivered early, and the handover docs were the best we’ve seen.',
    name: 'Priya R.',
    role: 'Product lead',
    company: 'Kinfit',
    featured: false,
  },
] as const;

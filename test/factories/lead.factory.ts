/** A valid POST /leads body. Override any part: leadBody({ brief: { … } }). */
export function leadBody(overrides: Record<string, unknown> = {}) {
  return {
    brief: {
      projectTypes: ['saas'],
      budget: { tier: 'm', currency: 'INR' },
      message: 'We need a dispatch dashboard for 40 trucks.',
    },
    contact: {
      name: 'Riya Sharma',
      email: 'Riya@Acme.in',
      phone: '+91 98765 43210',
      company: 'Acme',
      timezone: 'Asia/Kolkata',
    },
    source: { utmSource: 'linkedin', landingPage: '/services' },
    turnstileToken: 'test-token',
    ...overrides,
  };
}

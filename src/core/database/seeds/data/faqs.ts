import type { FaqPage } from '@/common/constants/enums';

type Faq = { question: string; answer: string };

const HOME: Faq[] = [
  {
    question: 'Do you work alone?',
    answer:
      'Yes. You work directly with me. On larger projects I bring in trusted specialists, such as a designer, and I stay accountable for everything.',
  },
  {
    question: 'Who owns the code?',
    answer: 'You do. All code, designs and accounts are in your name and handed over at the end.',
  },
  {
    question: 'How do you price projects?',
    answer:
      'A fixed price after a scoping call, so you know the cost up front. Retainers are a fixed monthly fee.',
  },
  {
    question: 'How will I know how it’s going?',
    answer:
      'A written update every Friday, a live staging link you can click through, and a shared task board.',
  },
  {
    question: 'What happens after launch?',
    answer: '30 days of free fixes, then optional maintenance or a monthly retainer.',
  },
  {
    question: 'Will you sign an NDA?',
    answer: 'Yes, before we discuss any details, if you prefer.',
  },
];

const PROCESS: Faq[] = [
  {
    question: 'Do your prices include GST?',
    answer:
      'No, prices shown exclude 18% GST. You get a proper GST invoice for every payment, so a registered business can claim input credit.',
  },
  {
    question: 'How do I pay?',
    answer:
      'UPI, bank transfer (NEFT, IMPS or RTGS) or a Razorpay link for cards and netbanking. International clients can pay in USD by Wise or PayPal.',
  },
  {
    question: 'Do I pay everything up front?',
    answer:
      'No. 40% to start, 40% at the halfway demo and 20% at launch. Each payment matches progress you can see on staging.',
  },
  {
    question: 'How long will my project take?',
    answer:
      'Websites usually take 2–4 weeks, apps 6–14 weeks. Your proposal has a week-by-week timeline before you pay anything.',
  },
  {
    question: 'What if I want changes mid-way?',
    answer:
      'Small tweaks are included. For bigger changes I send a short change note with the cost and time impact, and nothing changes until you approve it.',
  },
  {
    question: 'What happens after launch?',
    answer:
      '30 days of free bug fixes. After that, choose a monthly retainer or pay-as-you-go support. You’re never locked in.',
  },
  {
    question: 'Can we talk in Hindi?',
    answer:
      'Yes. Calls and messages in Hindi or English, whichever you prefer. Docs and code comments are in English.',
  },
  {
    question: 'Will you sign an NDA?',
    answer: 'Yes, before you share any details. I can sign yours or send a simple one-page NDA.',
  },
];

export const FAQS: { page: FaqPage; items: Faq[] }[] = [
  { page: 'home', items: HOME },
  { page: 'process', items: PROCESS },
];

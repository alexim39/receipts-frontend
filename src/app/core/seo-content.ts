import { HELP_TUTORIAL, youtubePosterUrls, youtubeVideoId, youtubeWatchUrl } from '../features/help/help-tutorial';
import { PricingTier } from './models';
import { DEFAULT_OG_IMAGE, NOINDEX_ROBOTS, SeoConfig, SITE_NAME, SITE_URL } from './seo.service';

/**
 * Single source of truth for public marketing copy used by both the pages and their
 * structured data / meta tags. Keep FAQ strings identical to what the page renders.
 */

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const APP_ID = `${SITE_URL}/#software`;

export const FALLBACK_TRIAL_DAYS = 14;
export const FALLBACK_FREE_LIMIT = 10;

/** Used during prerender and as the first paint while /public/pricing is loading. */
export const FALLBACK_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Perfect for trying it out with your first customers.',
    priceNgn: 0,
    priceMinor: 0,
    annualPriceNgn: 0,
    annualPriceMinor: 0,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: 10,
    features: [
      'Up to 10 invoices or receipts each month',
      'All 3 base receipt designs',
      'Share by WhatsApp, email or link',
      'Public customer view with PDF download',
    ],
    onlineFeeBps: 125,
    reminderSmsPerMonth: 0,
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For a growing shop that invoices every week.',
    priceNgn: 1000,
    priceMinor: 100000,
    annualPriceNgn: 10000,
    annualPriceMinor: 1000000,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: 50,
    features: [
      'All free tier features',
      'Up to 50 invoices or receipts each month',
      'Share by SMS too',
      'Your custom logo, stamp or signature image',
      'Automatic payment reminders by email & SMS',
      'Online payments on invoice links (1% fee)',
    ],
    onlineFeeBps: 100,
    reminderSmsPerMonth: 30,
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For busy businesses that invoice every day.',
    priceNgn: 2500,
    priceMinor: 250000,
    annualPriceNgn: 25000,
    annualPriceMinor: 2500000,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: null,
    features: [
      'All free tier features',
      'Unlimited invoices & receipts',
      '8 receipt designs incl. Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice & Studio Serif',
      'Share by SMS too',
      'Your custom logo, stamp or signature image',
      'Payment reminders',
      'Priority WhatsApp support',
      'No “Powered by Receipts.online” footer on your receipts',
      'Lower online payment fee (0.75%)',
    ],
    onlineFeeBps: 75,
    reminderSmsPerMonth: 100,
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'For teams & multi-location businesses.',
    priceNgn: 7500,
    priceMinor: 750000,
    annualPriceNgn: 75000,
    annualPriceMinor: 7500000,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: null,
    features: [
      'All Pro features',
      'Team & locations: staff logins & multiple branches (up to 5 staff, 3 locations)',
      'All 10 receipt designs incl. exclusive Heritage Booklet & Noir Prestige',
      'CSV export of invoices & payments',
      'Higher reminder SMS allowance (300 a month)',
      'Lowest online payment fee (0.55%)',
      'Priority WhatsApp support',
    ],
    onlineFeeBps: 55,
    reminderSmsPerMonth: 300,
  },
];

export function landingFaqs(trialDays: number = FALLBACK_TRIAL_DAYS, freeLimit: number = FALLBACK_FREE_LIMIT): { q: string; a: string }[] {
  return [
    {
      q: 'How does the free trial work?',
      a: `Every new account gets full Pro access free for ${trialDays} days — it starts the moment you create your account. No card is needed. That includes every Pro feature plus Team & locations (up to 5 receptionist logins across 3 branches). When it ends you move to the Free plan automatically and everything stays available.`,
    },
    {
      q: 'Can I add staff logins and multiple office locations?',
      a: 'Yes — on the Business plan and during the 14-day Pro trial. Add up to 3 office locations and 5 receptionist logins from Account → Team & locations. Each staff member signs in with their own email and temporary password, chooses their own password on first login, and can issue receipts, invoices and record payments at their assigned location. Every receipt stays in your account with who issued it and from which branch.',
    },
    {
      q: 'Do my customers need an account or an app?',
      a: 'No. They just tap the link you send and view the receipt in their phone browser. They can download the PDF, print it or copy your account number.',
    },
    {
      q: 'What happens after 10 free invoices?',
      a: `On the Free plan you can create up to ${freeLimit} invoices each month. When you reach the limit, your existing invoices stay available — upgrade to Starter or Pro for more, or wait until the 1st of next month.`,
    },
    {
      q: 'Can I keep my current receipt design?',
      a: 'Yes — that is the whole point. Every plan includes 3 base layouts, Pro adds Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio Serif (8 in total), and Business adds the exclusive Heritage Booklet and Noir Prestige (10 in total). Choose your colour and a layout that suits your business — and add your logo, stamp or signature.',
    },
    {
      q: 'Can my customers pay me online?',
      a: 'Yes. Connect your bank account once in Account → Get paid online. Every unpaid Naira invoice then shows a “Pay online” button (card, bank transfer, USSD or QR via Paystack). The money settles straight to your bank account and the receipt updates to PAID automatically. A small platform fee applies per online payment: 1.25% on Free, 1% on Starter, 0.75% on Pro, 0.55% on Business.',
    },
    {
      q: 'How do plan payments work?',
      a: 'Plans are billed in Naira through Paystack (monthly or yearly — yearly gives you 2 months free). Upgrading is prorated: unused time on your current plan becomes credit toward the new plan, so you only pay the difference today (or ₦0 if your credit covers it), and your new plan starts immediately. If card payment is unavailable, our support team on WhatsApp can activate your plan.',
    },
  ];
}

export const PRICING_FAQS: { q: string; a: string }[] = [
  {
    q: 'Is there a free plan?',
    a: 'Yes. The Free plan lets you create up to 10 invoices or receipts each month, with all 3 base receipt designs and sharing by WhatsApp, email or link — no card needed.',
  },
  {
    q: 'How does the 14-day Pro trial work?',
    a: 'Every new account gets full Pro access free for 14 days from sign-up — no card needed. It unlocks unlimited invoices, your custom logo & stamp, 8 receipt designs (including Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio Serif), SMS sharing, automatic reminders, no footer, and team & locations (up to 5 staff logins across 3 branches). When it ends you move to Free automatically unless you choose a paid plan.',
  },
  {
    q: 'Which receipt designs can I use on each plan?',
    a: 'Free and Starter include 3 base designs: Classic receipt booklet, Modern corporate and Shop slip (thermal). Pro (and the 14-day Pro trial) adds 5 premium designs: Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio Serif — 8 in total. Business adds the exclusive Heritage Booklet and Noir Prestige for 10 designs in total. You can preview any premium design before upgrading.',
  },
  {
    q: 'Can I add staff logins and multiple office locations?',
    a: 'Yes — on the Business plan and during the 14-day Pro trial. Add up to 3 office locations and 5 receptionist logins from Account → Team & locations. Each staff member signs in with their own email and temporary password, chooses their own password on first login, and can issue receipts/invoices and record payments at their assigned location. Every receipt stays in your account with who issued it and from which branch; only the owner can edit, delete, void, export or change business settings.',
  },
  {
    q: 'What payment methods can I use?',
    a: 'Plans are billed in Naira (₦) through Paystack — card, bank transfer, USSD or QR. If card payment is unavailable, our support team on WhatsApp can activate your plan manually.',
  },
  {
    q: 'Can I pay yearly?',
    a: 'Yes. Annual billing gives you 2 months free: Starter ₦10,000/year, Pro ₦25,000/year and Business ₦75,000/year.',
  },
  {
    q: 'What happens if I do not renew?',
    a: 'Your account returns to the Free plan and all your invoices, receipts and links stay available — nothing is deleted.',
  },
  {
    q: 'Can I switch plans later? What happens to unused time?',
    a: 'Yes. Upgrades are fair: if you move to a higher plan (or switch monthly → annual) while you still have paid time left, the unused days on your current plan become credit toward the new plan, so you only pay the difference today. If your credit is larger than the new plan price, you pay ₦0 today and the full credit converts into extra days on the new plan. Extending your current plan adds another full period on top of your renewal date. Downgrades and annual → monthly switches can be made when your current plan ends, so prepaid time is never lost. If you are on the free trial, paying starts your paid plan after the trial ends.',
  },
  {
    q: 'What are the online payment fees?',
    a: 'When customers pay an invoice online, a small platform fee applies per payment: 1.25% on Free, 1% on Starter, 0.75% on Pro and 0.55% on Business. Paystack’s fee comes out of your share.',
  },
];

/** Rows for the pricing comparison table: [feature, free, starter, pro, business]. */
export const PRICING_COMPARISON: { feature: string; values: [string, string, string, string] }[] = [
  { feature: 'Invoices / receipts per month', values: ['10', '50', 'Unlimited', 'Unlimited'] },
  { feature: 'Receipt designs included', values: ['3', '3', '8', '10'] },
  { feature: 'Pro designs: Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice, Studio Serif', values: ['—', '—', '✓', '✓'] },
  { feature: 'Exclusive Business designs: Heritage Booklet, Noir Prestige', values: ['—', '—', '—', '✓'] },
  { feature: 'Share by WhatsApp, email or link', values: ['✓', '✓', '✓', '✓'] },
  { feature: 'Share by SMS', values: ['—', '✓', '✓', '✓'] },
  { feature: 'Custom logo, stamp or signature image', values: ['—', '✓', '✓', '✓'] },
  { feature: 'Automatic payment reminders', values: ['—', '✓', '✓', '✓'] },
  { feature: 'Reminder SMS allowance', values: ['—', '30 / month', '100 / month', '300 / month'] },
  { feature: 'Remove “Powered by Receipts.online” footer', values: ['—', '—', '✓', '✓'] },
  { feature: 'Online payments on invoice links', values: ['1.25% fee', '1% fee', '0.75% fee', '0.55% fee'] },
  { feature: 'CSV export of invoices & payments', values: ['—', '—', '—', '✓'] },
  { feature: 'Team & locations: staff logins & multiple branches (5 staff, 3 locations)', values: ['—', '—', '—', '✓'] },
  { feature: 'Priority WhatsApp support', values: ['—', '—', '✓', '✓'] },
];

export const HELP_FAQS: { q: string; a: string }[] = [
  {
    q: 'The customer says the link is not opening',
    a: 'Ask them to tap ⋮ in WhatsApp and choose “Open in browser”. The link works on any phone browser without an account.',
  },
  {
    q: 'My OTP code did not arrive',
    a: 'Wait 30 seconds and tap “Resend code”. In local development mode the code is shown on screen instead of being sent by SMS.',
  },
  {
    q: 'How do I stop a link from working?',
    a: 'Open the invoice from the dashboard and choose “Stop sharing link”. The old link will show “This link is no longer available”. You can regenerate a fresh link at any time.',
  },
  {
    q: 'Can I edit an invoice after sharing it?',
    a: 'Yes — open it from the dashboard, make your changes and save. The customer link stays the same and shows the updated details.',
  },
  {
    q: 'My customer paid in two parts',
    a: 'Record the first amount as a partial payment. The balance due updates automatically. Record the rest later and the invoice becomes a receipt.',
  },
  {
    q: 'Can I add my own logo, stamp or signature?',
    a: 'Yes — custom logo, stamp and signature uploads are available on Starter, Pro and Business. Every new account also gets full Pro access free for 14 days from sign-up, so you can upload both right away in Receipt style & business profile → Logo & stamp. On the Free plan your receipts show a neat monogram with your business initials, and paid receipts get an automatic “PAID — your business name” stamp. Upgrade to Starter anytime to add your custom branding.',
  },
  {
    q: 'How do I use a Pro or Business receipt design?',
    a: 'Open Account → Receipt style & business profile → Template & bank. Pro designs (Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio Serif) are included on Pro, Business and during your 14-day Pro trial; Heritage Booklet and Noir Prestige are exclusive to Business. On Free or Starter you can tap any premium design to preview it, then upgrade to save and use it. If your plan later ends, new invoices fall back to Classic booklet while your saved design comes back when you upgrade.',
  },
  {
    q: 'Can I share receipts by SMS?',
    a: 'Sharing by WhatsApp, email or link is free. SMS sharing, automatic payment reminders and your custom logo & stamp are available from the Starter plan; Pro adds unlimited invoices, no footer and priority support.',
  },
  {
    q: 'Can I add staff logins and multiple office locations?',
    a: 'Yes — on the Business plan and during the 14-day Pro trial. Open Account → Team & locations to add up to 3 locations and 5 receptionist logins. Each staff member signs in with their own email and temporary password, chooses a new password on first login, and can issue receipts/invoices, record payments and share receipts at their assigned location. Every receipt stays in your account with who issued it and from which branch; only the owner can edit, delete, void, export or change business settings.',
  },
  {
    q: 'Who built Receipts.online?',
    a: 'Receipts.online is powered by Async Solutions.',
  },
];

/* ------------------------------ JSON-LD builders ------------------------------ */

export function organizationNode(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE_NAME,
    alternateName: 'Receipts Online',
    url: `${SITE_URL}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/logo.png`,
      width: 811,
      height: 146,
    },
    description:
      'Receipts.online is a Nigerian digital invoicing and receipt platform that turns paper receipt booklets into branded links businesses share on WhatsApp.',
    parentOrganization: {
      '@type': 'Organization',
      name: 'Async Solutions',
      url: `${SITE_URL}/about`,
    },
    areaServed: {
      '@type': 'Country',
      name: 'Nigeria',
    },
    knowsLanguage: ['en', 'en-NG'],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        url: `${SITE_URL}/help`,
        availableLanguage: ['English'],
      },
    ],
  };
}

export function websiteNode(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE_NAME,
    alternateName: 'Receipts Online',
    url: `${SITE_URL}/`,
    inLanguage: 'en-NG',
    publisher: { '@id': ORG_ID },
  };
}

export function softwareApplicationNode(tiers: PricingTier[] = FALLBACK_TIERS): Record<string, unknown> {
  const offers: Record<string, unknown>[] = [];
  for (const tier of tiers) {
    offers.push({
      '@type': 'Offer',
      name: `${tier.name} plan (monthly)`,
      description: tier.tagline,
      price: tier.priceNgn,
      priceCurrency: 'NGN',
      url: `${SITE_URL}/pricing`,
      availability: 'https://schema.org/InStock',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: tier.priceNgn,
        priceCurrency: 'NGN',
        billingDuration: 'P1M',
        unitCode: 'MON',
      },
    });
    if (tier.id !== 'free') {
      offers.push({
        '@type': 'Offer',
        name: `${tier.name} plan (annual)`,
        description: `${tier.name} plan billed yearly — 2 months free.`,
        price: tier.annualPriceNgn,
        priceCurrency: 'NGN',
        url: `${SITE_URL}/pricing`,
        availability: 'https://schema.org/InStock',
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: tier.annualPriceNgn,
          priceCurrency: 'NGN',
          billingDuration: 'P1Y',
          unitCode: 'ANN',
        },
      });
    }
  }
  return {
    '@type': 'SoftwareApplication',
    '@id': APP_ID,
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Invoicing and receipt software',
    operatingSystem: 'Web, Android, iOS (PWA)',
    browserRequirements: 'Works in any modern mobile or desktop browser. No app download required.',
    url: `${SITE_URL}/`,
    description:
      'Create branded digital invoices and receipts for your Nigerian business. Share on WhatsApp in seconds, calculate VAT and amount in words automatically, get paid online and track payments.',
    image: [
      `${SITE_URL}/og/home.png`,
      `${SITE_URL}/images/sample-receipt.webp`,
      `${SITE_URL}/images/invoice-editor.webp`,
      `${SITE_URL}/images/dashboard.webp`,
    ],
    screenshot: [
      `${SITE_URL}/images/sample-receipt.webp`,
      `${SITE_URL}/images/invoice-editor.webp`,
      `${SITE_URL}/images/dashboard.webp`,
    ],
    featureList: [
      'Digital invoices and receipts that mirror your paper booklet',
      '10 receipt designs: 3 base (Classic booklet, Modern corporate, Shop slip thermal), 5 Pro (Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice, Studio Serif) and 2 exclusive Business designs (Heritage Booklet, Noir Prestige)',
      'Share by WhatsApp, email or link (SMS on paid plans)',
      'Automatic VAT (7.5%) and amount in words in 6 currencies',
      'Custom logo, stamp or signature image (Starter and above)',
      'Team & locations: receptionist logins and multiple office branches (Business plan and 14-day Pro trial)',
      'Online payments on invoice links via Paystack',
      'Automatic payment reminders by email and SMS',
      'Partial payments, reversals and automatic receipt conversion',
      'Works on any phone as an installable web app',
    ],
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-NG',
    offers,
  };
}

export function faqPageNode(faqs: { q: string; a: string }[], path: string): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE_URL}${path === '/' ? '/' : path}#faq`,
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  };
}

export function breadcrumbNode(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${item.path}`,
    })),
  };
}

export function webPageNode(opts: {
  type?: string;
  path: string;
  title: string;
  description: string;
  image?: string;
  modified?: string;
}): Record<string, unknown> {
  const url = opts.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${opts.path}`;
  return {
    '@type': opts.type || 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: opts.title,
    description: opts.description,
    inLanguage: 'en-NG',
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: `${SITE_URL}${opts.image || DEFAULT_OG_IMAGE}`,
    },
    ...(opts.modified ? { dateModified: opts.modified } : {}),
  };
}

export function videoObjectNode(opts: {
  name: string;
  description: string;
  watchUrl: string;
  uploadDate?: string;
  duration?: string;
}): Record<string, unknown> | null {
  const videoId = youtubeVideoId(opts.watchUrl);
  if (!videoId) return null;
  const watchUrl = youtubeWatchUrl(opts.watchUrl);
  return {
    '@type': 'VideoObject',
    '@id': `${watchUrl}#video`,
    name: opts.name,
    description: opts.description,
    thumbnailUrl: youtubePosterUrls(opts.watchUrl),
    ...(opts.uploadDate ? { uploadDate: opts.uploadDate } : {}),
    ...(opts.duration ? { duration: opts.duration } : {}),
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    url: watchUrl,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-NG',
  };
}

/* ------------------------------ Page SEO configs ------------------------------ */

export function homeSeo(
  tiers: PricingTier[] = FALLBACK_TIERS,
  trialDays: number = FALLBACK_TRIAL_DAYS,
  freeLimit: number = FALLBACK_FREE_LIMIT
): SeoConfig {
  return {
    title: 'Receipts.online — Digital Invoices & Receipts for Nigerian Businesses',
    description:
      'Create branded digital invoices and receipts for your Nigerian business. Share on WhatsApp in seconds, get paid online and track payments — free to start.',
    path: '/',
    image: '/og/home.png',
    imageAlt: 'Receipts.online — digital invoices and receipts for Nigerian businesses',
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    jsonLd: [organizationNode(), websiteNode(), softwareApplicationNode(tiers), faqPageNode(landingFaqs(trialDays, freeLimit), '/')],
  };
}

export function pricingSeo(tiers: PricingTier[] = FALLBACK_TIERS): SeoConfig {
  const title = 'Pricing — Free, Starter, Pro & Business Plans | Receipts.online';
  const description =
    'Simple Naira pricing for Nigerian businesses: Free up to 10 invoices a month, Starter ₦1,000, Pro ₦2,500, Business ₦7,500. 14-day Pro trial at sign-up.';
  return {
    title,
    description,
    path: '/pricing',
    image: '/og/pricing.png',
    imageAlt: 'Receipts.online pricing — Free, Starter, Pro and Business plans in Naira',
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    jsonLd: [
      webPageNode({ type: 'WebPage', path: '/pricing', title, description, image: '/og/pricing.png' }),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Pricing', path: '/pricing' },
      ]),
      softwareApplicationNode(tiers),
      faqPageNode(PRICING_FAQS, '/pricing'),
    ],
  };
}

export function aboutSeo(): SeoConfig {
  const title = 'About Receipts.online — Built by Async Solutions for Nigerian Businesses';
  const description =
    'Receipts.online is a Nigerian invoicing and receipt platform by Async Solutions, helping shops, traders and service providers invoice and get paid on WhatsApp.';
  return {
    title,
    description,
    path: '/about',
    image: '/og/about.png',
    imageAlt: 'About Receipts.online — powered by Async Solutions',
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    jsonLd: [
      organizationNode(),
      webPageNode({ type: 'AboutPage', path: '/about', title, description, image: '/og/about.png' }),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'About', path: '/about' },
      ]),
    ],
  };
}

export function helpSeo(): SeoConfig {
  const title = 'Help & FAQ — Using Receipts.online';
  const description =
    'Video tutorial and answers to common questions about Receipts.online: receipt styles, sharing invoices on WhatsApp, recording payments, logos and plans.';
  const videoNode = videoObjectNode({
    name: HELP_TUTORIAL.videoTitle,
    description: HELP_TUTORIAL.description,
    watchUrl: HELP_TUTORIAL.watchUrl,
    uploadDate: HELP_TUTORIAL.uploadDate,
    duration: HELP_TUTORIAL.durationIso,
  });
  return {
    title,
    description,
    path: '/help',
    image: '/og/help.png',
    imageAlt: 'Receipts.online Help & FAQ',
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    jsonLd: [
      webPageNode({ type: 'WebPage', path: '/help', title, description, image: '/og/help.png' }),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Help & FAQ', path: '/help' },
      ]),
      faqPageNode(HELP_FAQS, '/help'),
      ...(videoNode ? [videoNode] : []),
    ],
  };
}

export function privacySeo(): SeoConfig {
  const title = 'Privacy Policy — Receipts.online';
  const description =
    'How Receipts.online collects, uses, shares and protects your data — including what customers see on public invoice links, retention and your privacy rights.';
  return {
    title,
    description,
    path: '/privacy',
    image: '/og/page.png',
    imageAlt: 'Receipts.online Privacy Policy',
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    jsonLd: [
      webPageNode({ type: 'WebPage', path: '/privacy', title, description, image: '/og/page.png' }),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Privacy Policy', path: '/privacy' },
      ]),
    ],
  };
}

export function termsSeo(): SeoConfig {
  const title = 'Terms of Service — Receipts.online';
  const description =
    'The terms for using Receipts.online: your responsibilities, Pro billing and renewal, availability, data and how to reach support.';
  return {
    title,
    description,
    path: '/terms',
    image: '/og/page.png',
    imageAlt: 'Receipts.online Terms of Service',
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    jsonLd: [
      webPageNode({ type: 'WebPage', path: '/terms', title, description, image: '/og/page.png' }),
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Terms of Service', path: '/terms' },
      ]),
    ],
  };
}

export function authSeo(): SeoConfig {
  return {
    title: 'Login or create your free account — Receipts.online',
    description:
      'Log in to Receipts.online or create a free account to start sending branded invoices and receipts on WhatsApp. Every new account gets a 14-day Pro trial.',
    path: '/auth',
    robots: NOINDEX_ROBOTS,
  };
}

export function privateSeo(title: string, path: string): SeoConfig {
  return {
    title,
    description: 'Sign in to your Receipts.online account to manage invoices, receipts, customers and settings.',
    path,
    robots: NOINDEX_ROBOTS,
  };
}

export function notFoundSeo(): SeoConfig {
  return {
    title: 'Page not found — Receipts.online',
    description: 'The page you are looking for could not be found. Return to Receipts.online to create and share invoices and receipts.',
    robots: NOINDEX_ROBOTS,
  };
}

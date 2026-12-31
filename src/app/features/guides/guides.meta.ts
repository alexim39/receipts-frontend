import { SeoConfig, SITE_URL } from '../../core/seo.service';
import { breadcrumbNode, webPageNode } from '../../core/seo-content';

/**
 * Lightweight guide metadata used by the home page teasers, the /guides hub and route SEO.
 * Kept separate from guides.data.ts so the full guide article content is only loaded on
 * /guides/:slug (keeps the initial bundle small). Keep in sync with guides.data.ts.
 */
export interface GuideMeta {
  slug: string;
  title: string;
  h1: string;
  description: string;
  category: string;
  readingMinutes: number;
  published: string;
  updated: string;
  ogImage: string;
}

export const GUIDE_META: GuideMeta[] = [
  {
    slug: 'how-to-create-an-invoice-in-nigeria',
    title: 'How to Create a Professional Invoice in Nigeria (2026 Guide)',
    h1: 'How to Create a Professional Invoice in Nigeria (2026 Guide)',
    description: 'What a Nigerian invoice must include, a step-by-step guide to creating one on your phone, a worked example with 7.5% VAT, and common mistakes to avoid.',
    category: 'Invoicing',
    readingMinutes: 7,
    published: '2026-12-18',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-create-an-invoice-in-nigeria.png'
  },
  {
    slug: 'invoice-vs-receipt',
    title: 'Invoice vs Receipt: What’s the Difference and When to Use Each',
    h1: 'Invoice vs Receipt: What’s the Difference and When to Use Each',
    description: 'An invoice requests payment; a receipt proves payment was received. See the key differences, when to use each document, and how an invoice becomes a receipt.',
    category: 'Basics',
    readingMinutes: 5,
    published: '2026-12-19',
    updated: '2026-12-30',
    ogImage: '/og/guide-invoice-vs-receipt.png'
  },
  {
    slug: 'how-to-calculate-vat-on-invoices-in-nigeria',
    title: 'How to Calculate 7.5% VAT on Invoices in Nigeria (With Examples)',
    h1: 'How to Calculate 7.5% VAT on Invoices in Nigeria (With Examples)',
    description: 'Nigeria’s standard VAT rate is 7.5%. Learn how to add VAT to invoices, remove VAT from a total, handle discounts, and show VAT correctly — with worked examples.',
    category: 'Tax & VAT',
    readingMinutes: 6,
    published: '2026-12-21',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-calculate-vat-on-invoices-in-nigeria.png'
  },
  {
    slug: 'how-to-write-amount-in-words-on-nigerian-receipts',
    title: 'How to Write Amount in Words on Nigerian Receipts and Invoices',
    h1: 'How to Write Amount in Words on Nigerian Receipts and Invoices',
    description: 'Rules and examples for writing Naira amounts in words on receipts and invoices — including hyphenation, kobo and the “Only” ending — plus common mistakes.',
    category: 'Basics',
    readingMinutes: 4,
    published: '2026-12-22',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-write-amount-in-words-on-nigerian-receipts.png'
  },
  {
    slug: 'how-to-send-an-invoice-on-whatsapp',
    title: 'How to Send an Invoice on WhatsApp (So Customers Actually Pay)',
    h1: 'How to Send an Invoice on WhatsApp (So Customers Actually Pay)',
    description: 'Step-by-step guide to sending an invoice on WhatsApp: why a link beats a PDF, ready-to-use message templates, follow-up reminders and how customers can pay online.',
    category: 'Getting paid',
    readingMinutes: 5,
    published: '2026-12-23',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-send-an-invoice-on-whatsapp.png'
  },
  {
    slug: 'best-invoice-and-receipt-apps-for-small-businesses-in-nigeria',
    title: 'Best Invoice and Receipt Apps for Small Businesses in Nigeria (Buyer’s Guide)',
    h1: 'Best Invoice and Receipt Apps for Small Businesses in Nigeria (Buyer’s Guide)',
    description: 'How to choose an invoicing and receipt app in Nigeria: Naira pricing, 7.5% VAT, amount in words, WhatsApp sharing, online payments and pricing compared.',
    category: 'Guides',
    readingMinutes: 6,
    published: '2026-12-26',
    updated: '2026-12-30',
    ogImage: '/og/guide-best-invoice-and-receipt-apps-for-small-businesses-in-nigeria.png'
  },
  {
    slug: 'free-receipt-templates-for-nigerian-shops',
    title: 'Free Receipt Templates for Nigerian Shops (Booklet, Modern & Thermal)',
    h1: 'Free Receipt Templates for Nigerian Shops (Booklet, Modern & Thermal)',
    description: 'Compare free and premium receipt templates for businesses anywhere — Classic booklet, Modern corporate and Thermal POS — plus Pro designs Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio Serif, and Business-exclusive Heritage Booklet and Noir Prestige.',
    category: 'Templates',
    readingMinutes: 6,
    published: '2026-12-27',
    updated: '2026-12-31',
    ogImage: '/og/guide-free-receipt-templates-for-nigerian-shops.png'
  },
  {
    slug: 'how-to-get-paid-online-without-a-website-in-nigeria',
    title: 'How to Get Paid Online in Nigeria Without a Website',
    h1: 'How to Get Paid Online in Nigeria Without a Website',
    description: 'You do not need a website to accept online payments in Nigeria. Learn how payment-enabled invoice links work with Paystack, what fees apply, and how to set it up.',
    category: 'Getting paid',
    readingMinutes: 6,
    published: '2026-12-28',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-get-paid-online-without-a-website-in-nigeria.png'
  }
];

export function guideUrlPath(slug: string): string {
  return `/guides/${slug}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Deterministic date label (safe for prerender and every browser). */
export function formatGuideDate(iso: string): string {
  const parts = String(iso || '').split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day || month < 1 || month > 12) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function guidesHubSeo(): SeoConfig {
  const title = 'Guides & Resources for Nigerian Businesses | Receipts.online';
  const description =
    'Practical guides on invoicing, receipts, 7.5% VAT, amount in words and getting paid online in Nigeria — written for shops, traders and service providers.';
  const base = SITE_URL;
  return {
    title,
    description,
    path: '/guides',
    image: '/og/guides.png',
    imageAlt: 'Receipts.online guides and resources for Nigerian businesses',
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    jsonLd: [
      webPageNode({ type: 'CollectionPage', path: '/guides', title, description, image: '/og/guides.png' }),
      {
        '@type': 'CollectionPage',
        '@id': `${base}/guides#collection`,
        name: title,
        description,
        url: `${base}/guides`,
        inLanguage: 'en-NG',
        isPartOf: { '@id': `${base}/#website` },
        hasPart: GUIDE_META.map((guide) => ({
          '@type': 'Article',
          '@id': `${base}/guides/${guide.slug}#article`,
          headline: guide.h1,
          description: guide.description,
          url: `${base}/guides/${guide.slug}`,
          datePublished: guide.published,
          dateModified: guide.updated,
          image: `${base}${guide.ogImage}`,
        })),
      },
      breadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Guides', path: '/guides' },
      ]),
      {
        '@type': 'ItemList',
        '@id': `${base}/guides#list`,
        itemListElement: GUIDE_META.map((guide, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: `${base}/guides/${guide.slug}`,
          name: guide.h1,
        })),
      },
    ],
  };
}

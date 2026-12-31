import { SeoConfig, SITE_URL } from '../../core/seo.service';
import { breadcrumbNode, faqPageNode, ORG_ID, webPageNode } from '../../core/seo-content';

export interface GuideTable {
  headers: string[];
  rows: string[][];
}

export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  steps?: string[];
  table?: GuideTable;
  callout?: string;
}

export interface GuideFaq {
  q: string;
  a: string;
}

export interface Guide {
  slug: string;
  title: string;
  h1: string;
  description: string;
  category: string;
  readingMinutes: number;
  published: string;
  updated: string;
  ogImage: string;
  tldr: string;
  sections: GuideSection[];
  faqs: GuideFaq[];
  related: string[];
  howToSteps?: { name: string; text: string }[];
}

/** Metadata mirrors guides.meta.ts (keep the two in sync when editing titles/dates). */
export const GUIDES: Guide[] = [
  {
    slug: 'how-to-create-an-invoice-in-nigeria',
    title: 'How to Create a Professional Invoice in Nigeria (2026 Guide)',
    h1: 'How to Create a Professional Invoice in Nigeria (2026 Guide)',
    description:
      'What a Nigerian invoice must include, a step-by-step guide to creating one on your phone, a worked example with 7.5% VAT, and common mistakes to avoid.',
    category: 'Invoicing',
    readingMinutes: 7,
    published: '2026-12-18',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-create-an-invoice-in-nigeria.png',
    tldr:
      'A professional invoice in Nigeria includes your business name and contact details, a unique invoice number, issue and due dates, the customer’s name, an itemised list of goods or services with quantity and unit price, any discount, 7.5% VAT if your business is VAT-registered, the total, and your payment details. Send it as a link or PDF and keep a copy for your records.',
    sections: [
      {
        heading: 'What must be on a Nigerian invoice?',
        paragraphs: [
          'An invoice is a formal request for payment. Whether you run a shop in Aba, a salon in Lagos or a consulting practice in Abuja, a clear invoice helps you get paid faster and keeps your records straight.',
        ],
        bullets: [
          'Your business name (and RC number if your business is registered with the CAC)',
          'Business address, phone number and email address',
          'A unique invoice number (for example INV-0001) and the invoice date',
          'A due date or payment terms (for example “Payment due within 7 days”)',
          'The customer’s name, phone number and address',
          'An itemised description of each product or service, with quantity and unit price',
          'Subtotal, any discount, VAT (7.5% if you are VAT-registered) and the grand total',
          'Your payment details — bank name, account name and account number — or a “Pay online” link',
          'Notes or terms such as delivery details or a thank-you line',
        ],
      },
      {
        heading: 'How to create an invoice step by step',
        steps: [
          'Choose the document type: an Invoice (a request for payment) or a Receipt (proof that payment has already been made).',
          'Add your business details once — name, address, phone numbers, logo, bank details and receipt design. They are reused on every invoice.',
          'Add the customer: type their name and phone number, or pick a saved customer.',
          'Add line items: pick a saved product or service, or enter a description, quantity and unit price. Totals, discount, VAT and amount in words update automatically.',
          'Set the issue date and due date, check the totals, and add any notes or payment terms.',
          'Save the invoice and share it: send the link on WhatsApp, by email, or download the PDF.',
        ],
      },
      {
        heading: 'Worked example: a simple invoice with VAT',
        paragraphs: [
          'Suppose a building materials shop sells 10 bags of cement at ₦9,500 each and 5 PVC pipes at ₦3,200 each, and gives a ₦1,000 discount. Here is what the invoice totals look like:',
        ],
        table: {
          headers: ['Item', 'Qty', 'Unit price', 'Amount'],
          rows: [
            ['Cement (50kg bag)', '10', '₦9,500.00', '₦95,000.00'],
            ['PVC Pipe 1 inch', '5', '₦3,200.00', '₦16,000.00'],
            ['Subtotal', '', '', '₦111,000.00'],
            ['Discount', '', '', '−₦1,000.00'],
            ['VAT (7.5% on ₦110,000.00)', '', '', '₦8,250.00'],
            ['Grand total', '', '', '₦118,250.00'],
          ],
        },
        callout:
          'Amount in words: One Hundred and Eighteen Thousand, Two Hundred and Fifty Naira Only. Receipts.online writes this for you automatically as you type.',
      },
      {
        heading: 'Common invoice mistakes to avoid',
        bullets: [
          'Skipping invoice numbers — they make it easy to track payments and follow up on overdue bills.',
          'Vague line items like “goods” or “services” — describe what was supplied so the customer can approve payment quickly.',
          'Charging VAT when your business is not VAT-registered — only VAT-registered businesses should add VAT to invoices.',
          'Leaving out payment details or a due date — the customer has to ask, which delays payment.',
          'Not recording payments — mark invoices as paid or partially paid so your records match your bank account.',
          'Using your personal name for business sales — use your business or trading name consistently.',
        ],
      },
      {
        heading: 'How long should you keep invoices?',
        paragraphs: [
          'Keep copies of invoices, receipts and payment records for at least six years, and longer if your accountant or a contract requires it. Digital copies stored online are easier to find when you need to prove a sale, file taxes or resolve a dispute.',
        ],
      },
      {
        heading: 'How Receipts.online makes invoicing easier',
        paragraphs: [
          'Receipts.online is built for Nigerian shops, traders and service providers. Create an invoice on your phone in under a minute, calculate VAT and amount in words automatically, and send a branded link on WhatsApp that your customer can view, download as a PDF and pay online. Every new account gets full Pro access free for 14 days — no card needed.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need a registered company to issue an invoice in Nigeria?',
        a: 'No. Sole traders and freelancers can issue invoices using their business or trading name. If your business is registered with the CAC, add your RC number to look more professional and to meet customer requirements.',
      },
      {
        q: 'Is an invoice the same as a receipt?',
        a: 'No. An invoice requests payment and is issued before or when goods or services are delivered. A receipt confirms that payment has been received. When an invoice is fully paid, Receipts.online converts it into a numbered receipt automatically.',
      },
      {
        q: 'Do I have to add VAT to my invoices?',
        a: 'Only if your business is VAT-registered. Nigeria’s standard VAT rate is 7.5%, and small businesses below the VAT registration threshold are not required to charge VAT. Speak to your accountant or check the current FIRS guidance for your situation.',
      },
      {
        q: 'Can I create an invoice on my phone?',
        a: 'Yes. Receipts.online works in any mobile browser and can be installed like an app. You can create, save and share an invoice without a laptop or accounting software.',
      },
    ],
    related: ['invoice-vs-receipt', 'how-to-calculate-vat-on-invoices-in-nigeria', 'how-to-send-an-invoice-on-whatsapp'],
    howToSteps: [
      { name: 'Choose invoice or receipt', text: 'Decide whether you are requesting payment (invoice) or confirming payment (receipt).' },
      { name: 'Add your business details', text: 'Enter your business name, address, phone numbers, logo and bank details once.' },
      { name: 'Add the customer', text: 'Enter the customer’s name and phone number or pick a saved customer.' },
      { name: 'Add line items', text: 'Add each product or service with quantity and unit price; totals, VAT and amount in words calculate automatically.' },
      { name: 'Save and share', text: 'Save the invoice and send the link on WhatsApp, by email, or download the PDF.' },
    ],
  },
  {
    slug: 'invoice-vs-receipt',
    title: 'Invoice vs Receipt: What’s the Difference and When to Use Each',
    h1: 'Invoice vs Receipt: What’s the Difference and When to Use Each',
    description:
      'An invoice requests payment; a receipt proves payment was received. See the key differences, when to use each document, and how an invoice becomes a receipt.',
    category: 'Basics',
    readingMinutes: 5,
    published: '2026-12-19',
    updated: '2026-12-30',
    ogImage: '/og/guide-invoice-vs-receipt.png',
    tldr:
      'An invoice is a request for payment issued before or when goods or services are delivered. A receipt is proof that payment has been received. An invoice becomes a receipt once the customer pays in full — the customer gets one document for what they owe and another confirming they have paid.',
    sections: [
      {
        heading: 'What is an invoice?',
        paragraphs: [
          'An invoice is a bill you send to a customer asking to be paid for goods or services. It lists what was supplied, how much it costs and when payment is due. In Nigeria, invoices usually show the business name, invoice number, date, customer details, line items, VAT (if applicable) and bank details.',
          'Invoices are issued for credit sales, deposits, project milestones, or simply to make a payment request official. They also help you track who owes you money.',
        ],
      },
      {
        heading: 'What is a receipt?',
        paragraphs: [
          'A receipt is proof that a payment has been made. It shows the amount received, the date, the payment method and what the payment was for. Customers need receipts for their own records, for expense claims and for warranty or return claims.',
          'A receipt is issued after payment — not before. If a customer pays in two parts, you can record each partial payment and issue a receipt when the balance reaches zero.',
        ],
      },
      {
        heading: 'Invoice vs receipt at a glance',
        table: {
          headers: ['', 'Invoice', 'Receipt'],
          rows: [
            ['Purpose', 'Requests payment', 'Confirms payment was received'],
            ['When issued', 'Before or when goods/services are delivered', 'After payment is made'],
            ['Shows', 'What is owed, due date, payment details', 'What was paid, when and how'],
            ['Typical numbering', 'INV-0001, INV-0002 …', 'RCT-0001, RCT-0002 …'],
            ['Status', 'Unpaid, partially paid or paid', 'Always paid'],
            ['Used for', 'Getting paid, chasing debts', 'Proof of payment, bookkeeping'],
          ],
        },
      },
      {
        heading: 'When should you use each?',
        bullets: [
          'Use an invoice when a customer will pay later, by bank transfer, or in instalments.',
          'Use an invoice when a customer needs a formal payment request or a document to approve payment in their company.',
          'Use a receipt when a customer pays immediately, or once the final payment on an invoice is received.',
          'Issue a receipt for every payment you collect — it protects both you and your customer.',
        ],
      },
      {
        heading: 'How an invoice becomes a receipt',
        paragraphs: [
          'With Receipts.online, you issue an invoice and share the link. When the customer pays — in full or in part — you record the payment or they pay online. The balance updates automatically, and once the invoice is fully paid it converts into an official receipt with a receipt number (for example RCT-0001) while keeping its invoice number and share link. The customer sees the same link showing “PAID”.',
        ],
        callout: 'One link, one history: invoice first, receipt after payment — no need to create a second document from scratch.',
      },
    ],
    faqs: [
      { q: 'Is a receipt proof of payment?', a: 'Yes. A receipt shows that payment was received, including the amount, date and payment method. Keep it for your records and give your customer a copy.' },
      { q: 'What if a customer pays part of an invoice?', a: 'Record the partial payment against the invoice. The balance due updates automatically and the document remains an invoice until the full amount is paid, at which point it becomes a receipt.' },
      { q: 'Can an invoice also be used as a receipt?', a: 'Not usually. An invoice requests payment; a receipt confirms it. In Receipts.online the same document converts from invoice to receipt automatically when it is fully paid.' },
    ],
    related: ['how-to-create-an-invoice-in-nigeria', 'how-to-send-an-invoice-on-whatsapp', 'how-to-get-paid-online-without-a-website-in-nigeria'],
  },
  {
    slug: 'how-to-calculate-vat-on-invoices-in-nigeria',
    title: 'How to Calculate 7.5% VAT on Invoices in Nigeria (With Examples)',
    h1: 'How to Calculate 7.5% VAT on Invoices in Nigeria (With Examples)',
    description:
      'Nigeria’s standard VAT rate is 7.5%. Learn how to add VAT to invoices, remove VAT from a total, handle discounts, and show VAT correctly — with worked examples.',
    category: 'Tax & VAT',
    readingMinutes: 6,
    published: '2026-12-21',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-calculate-vat-on-invoices-in-nigeria.png',
    tldr:
      'Nigeria’s standard VAT rate is 7.5%. To add VAT to a taxable invoice, multiply the taxable amount (subtotal after discounts) by 0.075. For example, ₦100,000 becomes ₦107,500. To remove VAT from a VAT-inclusive total, divide by 1.075. Only VAT-registered businesses should charge VAT.',
    sections: [
      {
        heading: 'What is VAT?',
        paragraphs: [
          'Value Added Tax (VAT) is a consumption tax charged on the supply of goods and services. VAT-registered businesses collect it from customers on behalf of the Federal Inland Revenue Service (FIRS) and remit it to the government.',
          'In Nigeria, the standard VAT rate is 7.5%, introduced by the Finance Act 2019 and effective from February 2020. Some goods and services are exempt or zero-rated — for example certain basic food items, medical and pharmaceutical products, and exported services.',
        ],
        callout: 'Only charge VAT if your business is registered for VAT. If you are unsure whether your business should be VAT-registered, ask your accountant or check current FIRS guidance.',
      },
      {
        heading: 'How to add VAT to an invoice (VAT-exclusive prices)',
        paragraphs: [
          'When your prices do not include VAT, calculate VAT on the taxable amount and add it to the total. The formula is simple:',
        ],
        bullets: ['VAT = Taxable amount × 0.075', 'Grand total = Taxable amount + VAT'],
        table: {
          headers: ['Taxable amount', 'VAT at 7.5%', 'Grand total'],
          rows: [
            ['₦50,000.00', '₦3,750.00', '₦53,750.00'],
            ['₦110,000.00', '₦8,250.00', '₦118,250.00'],
            ['₦1,250,000.00', '₦93,750.00', '₦1,343,750.00'],
          ],
        },
      },
      {
        heading: 'How to remove VAT from a total (VAT-inclusive prices)',
        paragraphs: [
          'Sometimes a customer gives you a budget that already includes VAT, or a supplier quotes a VAT-inclusive price. To find the VAT portion, divide the total by 1.075 and subtract the result from the total:',
        ],
        bullets: ['Net amount = VAT-inclusive total ÷ 1.075', 'VAT = VAT-inclusive total − Net amount'],
        table: {
          headers: ['VAT-inclusive total', 'Net amount', 'VAT included'],
          rows: [
            ['₦107,500.00', '₦100,000.00', '₦7,500.00'],
            ['₦53,750.00', '₦50,000.00', '₦3,750.00'],
          ],
        },
      },
      {
        heading: 'How discounts affect VAT',
        paragraphs: [
          'Apply any discount first, then calculate VAT on the discounted amount. For example, if a ₦100,000 sale gets a ₦5,000 discount, VAT is 7.5% of ₦95,000 = ₦7,125, giving a total of ₦102,125.',
        ],
      },
      {
        heading: 'How to show VAT on an invoice',
        bullets: [
          'Show the subtotal before VAT.',
          'Show any discount as a separate line.',
          'Show “VAT (7.5%)” with the VAT amount.',
          'Show the grand total including VAT.',
          'Add your VAT registration number if you have one.',
          'Write the total in words — it helps prevent alteration and matches bank and legal expectations.',
        ],
        paragraphs: [
          'Receipts.online lets you set VAT (including 7.5%) on each invoice. The VAT, grand total and amount in words are calculated automatically from your line items and discount.',
        ],
      },
      {
        heading: 'Common VAT mistakes',
        bullets: [
          'Charging VAT on top of a discount instead of applying the discount first.',
          'Forgetting to show VAT separately on the invoice.',
          'Charging VAT when the business is not VAT-registered.',
          'Mixing up VAT-exclusive and VAT-inclusive pricing.',
          'Not keeping invoices and receipts for VAT records.',
        ],
      },
    ],
    faqs: [
      { q: 'What is the VAT rate in Nigeria?', a: 'The standard VAT rate is 7.5%. Some goods and services are exempt or zero-rated. Confirm your specific products or services with FIRS or your tax adviser.' },
      { q: 'How do I calculate VAT on ₦100,000?', a: 'If ₦100,000 is VAT-exclusive, VAT is ₦100,000 × 7.5% = ₦7,500, so the grand total is ₦107,500.' },
      { q: 'How do I remove VAT from a total?', a: 'Divide the VAT-inclusive total by 1.075 to get the net amount, then subtract the net from the total to get the VAT. For example, ₦107,500 ÷ 1.075 = ₦100,000, so VAT is ₦7,500.' },
      { q: 'Do small businesses have to charge VAT?', a: 'Small businesses below the VAT registration threshold are not required to charge VAT. Under the Finance Act, companies with taxable turnover of ₦25 million or less may be exempt — confirm with FIRS or your accountant.' },
    ],
    related: ['how-to-create-an-invoice-in-nigeria', 'how-to-write-amount-in-words-on-nigerian-receipts', 'invoice-vs-receipt'],
  },
  {
    slug: 'how-to-write-amount-in-words-on-nigerian-receipts',
    title: 'How to Write Amount in Words on Nigerian Receipts and Invoices',
    h1: 'How to Write Amount in Words on Nigerian Receipts and Invoices',
    description:
      'Rules and examples for writing Naira amounts in words on receipts and invoices — including hyphenation, kobo and the “Only” ending — plus common mistakes.',
    category: 'Basics',
    readingMinutes: 4,
    published: '2026-12-22',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-write-amount-in-words-on-nigerian-receipts.png',
    tldr:
      'Write the amount in words exactly as it appears in figures, using “Naira” and “Kobo” and ending with “Only” — for example, ₦53,750.00 becomes “Fifty-Three Thousand, Seven Hundred and Fifty Naira Only”. Hyphenate compound numbers like twenty-one and write kobo only when the amount includes kobo.',
    sections: [
      {
        heading: 'Why amount in words matters',
        paragraphs: [
          'Writing the amount in words next to the figures is a long-standing practice on Nigerian receipts and invoices. It makes it much harder for someone to alter the figures after the document is issued, and it is expected by many banks, auditors, corporate customers and government agencies.',
        ],
      },
      {
        heading: 'Rules for writing Naira amounts in words',
        bullets: [
          'Start with the largest unit and work down: millions, thousands, hundreds.',
          'Hyphenate compound numbers from twenty-one to ninety-nine (for example, “Twenty-One”).',
          'Use commas to separate groups in long amounts (optional but easier to read).',
          'Write “Naira” after the naira amount and “Kobo” after the kobo amount.',
          'Include kobo only when the amount has kobo; write “Fifty Kobo”, not “.50”.',
          'End with “Only” to show the amount is complete.',
          'Keep the words consistent with the figures — if they differ, the words usually prevail.',
        ],
      },
      {
        heading: 'Examples: Naira amounts in words',
        table: {
          headers: ['Amount in figures', 'Amount in words'],
          rows: [
            ['₦1,250.00', 'One Thousand, Two Hundred and Fifty Naira Only'],
            ['₦15,075.00', 'Fifteen Thousand and Seventy-Five Naira Only'],
            ['₦53,750.00', 'Fifty-Three Thousand, Seven Hundred and Fifty Naira Only'],
            ['₦107,500.50', 'One Hundred and Seven Thousand, Five Hundred Naira, Fifty Kobo Only'],
            ['₦1,000,000.00', 'One Million Naira Only'],
          ],
        },
      },
      {
        heading: 'Common mistakes to avoid',
        bullets: [
          'Forgetting “Only” at the end of the amount.',
          'Writing kobo as a decimal (“.50”) instead of words.',
          'Mismatching the words and the figures.',
          'Writing “Naira” twice, or omitting it altogether.',
          'Leaving out the word “and” where it helps readability (for example, “Two Hundred and Fifty”).',
        ],
      },
      {
        heading: 'How Receipts.online writes it for you',
        paragraphs: [
          'When you create an invoice or receipt on Receipts.online, the amount in words is generated automatically as you type — in Naira and five other currencies (US Dollar, Pound Sterling, Euro, Ghana Cedi and Kenyan Shilling). You never have to count zeros or worry about a mismatch between the figures and the words.',
        ],
      },
    ],
    faqs: [
      { q: 'How do you write ₦50,000 in words?', a: '₦50,000.00 is written as “Fifty Thousand Naira Only”.' },
      { q: 'Do I need to include kobo?', a: 'Only when the amount includes kobo. For example, ₦10,500.25 is “Ten Thousand, Five Hundred Naira, Twenty-Five Kobo Only”.' },
      { q: 'Should I end the amount in words with “Only”?', a: 'Yes. Ending with “Only” is standard practice on Nigerian receipts and invoices and shows the amount is complete.' },
    ],
    related: ['how-to-calculate-vat-on-invoices-in-nigeria', 'how-to-create-an-invoice-in-nigeria', 'free-receipt-templates-for-nigerian-shops'],
  },
  {
    slug: 'how-to-send-an-invoice-on-whatsapp',
    title: 'How to Send an Invoice on WhatsApp (So Customers Actually Pay)',
    h1: 'How to Send an Invoice on WhatsApp (So Customers Actually Pay)',
    description:
      'Step-by-step guide to sending an invoice on WhatsApp: why a link beats a PDF, ready-to-use message templates, follow-up reminders and how customers can pay online.',
    category: 'Getting paid',
    readingMinutes: 5,
    published: '2026-12-23',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-send-an-invoice-on-whatsapp.png',
    tldr:
      'Create the invoice, save it, tap “Send via WhatsApp”, pick the customer’s chat and send. A link (not just a PDF) lets your customer view the receipt in their browser, download the PDF, copy your account number and pay online — and it shows a rich preview with your business name and amount.',
    sections: [
      {
        heading: 'Why send invoices on WhatsApp?',
        paragraphs: [
          'WhatsApp is where most Nigerian customers already spend their time. Sending an invoice there means it is seen quickly, the customer can reply with questions, and there is no app for them to download or account to create.',
          'A link also looks more professional than a blurry photo of a paper booklet. The preview shows your business name, invoice number and amount before the customer even opens it.',
        ],
      },
      {
        heading: 'What you need',
        bullets: [
          'Your business details set up once (name, phone, bank details, logo and receipt design).',
          'The customer’s name and WhatsApp phone number.',
          'The items or services you supplied and their prices.',
          'A due date and your payment details — or online payments enabled on your account.',
        ],
      },
      {
        heading: 'Step by step: sending an invoice on WhatsApp',
        steps: [
          'Create the invoice: choose Invoice (request for payment) or Receipt (proof of payment).',
          'Add the customer and line items; check totals, VAT and amount in words.',
          'Save the invoice. It gets a unique invoice number and a shareable link.',
          'Tap “Share” then “Send via WhatsApp”. A ready-to-send message with the link opens in WhatsApp.',
          'Choose the customer’s chat and send. Ask them to confirm once they have paid.',
          'When payment arrives, record it (or let online payment update it automatically) and share the receipt.',
        ],
      },
      {
        heading: 'Invoice link vs PDF attachment',
        table: {
          headers: ['', 'Invoice link', 'PDF attachment'],
          rows: [
            ['Opens instantly on any phone', '✓', 'Needs a PDF viewer'],
            ['Shows rich preview in WhatsApp', '✓', 'Sometimes'],
            ['Customer can pay online', '✓', '—'],
            ['Updates when you record payment', '✓', '—'],
            ['Customer can download PDF', '✓', '✓'],
            ['Shows “PAID” when settled', '✓', '—'],
          ],
        },
      },
      {
        heading: 'WhatsApp message templates you can copy',
        bullets: [
          'New invoice: “Hello [Customer name], here is your invoice INV-0001 from [Business name] for ₦[amount]. You can view it and pay here: [link]. Thank you!”',
          'Due soon: “Hi [Customer name], a friendly reminder that invoice INV-0001 for ₦[amount] is due on [date]. You can view and pay here: [link].”',
          'Overdue: “Hello [Customer name], invoice INV-0001 for ₦[amount] is now overdue. Please pay here: [link], or reply if you have any questions.”',
          'Payment received: “Thank you! We received your payment of ₦[amount]. Here is your receipt: [link].”',
        ],
      },
      {
        heading: 'Tips to get paid faster',
        bullets: [
          'Send the invoice immediately after delivering the goods or service, while the purchase is fresh.',
          'Always include a due date — “within 7 days” is clearer than “later”.',
          'Follow up two to three days before the due date and again once it is overdue.',
          'Offer online payment on the invoice link so customers can pay by card, transfer, USSD or QR without asking for your account number.',
          'Send a receipt once payment is confirmed — it builds trust and helps the customer keep records.',
        ],
      },
    ],
    faqs: [
      { q: 'Does my customer need an app or account to view the invoice?', a: 'No. They tap the link and the receipt opens in their phone browser. They can download the PDF, print it or copy your account number without signing up.' },
      { q: 'Can I send the invoice as a PDF too?', a: 'Yes. Open the invoice and download or share the PDF. Sending the link as well is better because the customer can also pay online and you can track when it is paid.' },
      { q: 'The customer says the link is not opening. What should I do?', a: 'Ask them to tap the three dots in WhatsApp and choose “Open in browser”. The link works on any phone browser.' },
      { q: 'Can customers pay directly from the WhatsApp link?', a: 'Yes, when online payments are enabled on your account. The unpaid Naira invoice shows a “Pay online” button for card, bank transfer, USSD or QR via Paystack, and the receipt marks itself PAID.' },
    ],
    related: ['how-to-create-an-invoice-in-nigeria', 'how-to-get-paid-online-without-a-website-in-nigeria', 'invoice-vs-receipt'],
  },
  {
    slug: 'best-invoice-and-receipt-apps-for-small-businesses-in-nigeria',
    title: 'Best Invoice and Receipt Apps for Small Businesses in Nigeria (Buyer’s Guide)',
    h1: 'Best Invoice and Receipt Apps for Small Businesses in Nigeria (Buyer’s Guide)',
    description:
      'How to choose an invoicing and receipt app in Nigeria: Naira pricing, 7.5% VAT, amount in words, WhatsApp sharing, online payments and pricing compared.',
    category: 'Guides',
    readingMinutes: 6,
    published: '2026-12-26',
    updated: '2026-12-30',
    ogImage: '/og/guide-best-invoice-and-receipt-apps-for-small-businesses-in-nigeria.png',
    tldr:
      'The best invoicing app for a Nigerian small business should handle Naira pricing, 7.5% VAT, amount in words, WhatsApp sharing and payment tracking without a monthly fee that outweighs your margins. Compare accounting suites, bank-provided tools and lightweight receipt apps like Receipts.online based on your volume and how you get paid.',
    sections: [
      {
        heading: 'What to look for in an invoice and receipt app',
        bullets: [
          'Naira-first pricing and formatting — ₦ symbol, Naira amounts in words, local bank details.',
          'VAT support — 7.5% VAT calculated correctly on discounted amounts, shown separately.',
          'WhatsApp sharing — a ready-to-send message and a link that shows a rich preview.',
          'Receipt designs that look like what your customers already trust, such as a booklet-style receipt.',
          'Online payments — customers can pay the balance from the invoice link by card, transfer, USSD or QR.',
          'Payment tracking — partial payments, receipts, reminders and a clear unpaid/paid status.',
          'Custom branding — your logo, stamp or signature image on receipts.',
          'Fair Naira pricing — a useful free tier and paid plans priced for small businesses.',
          'Works on any phone — no laptop or download required, and drafts stay safe when the network drops.',
          'Support you can actually reach — WhatsApp support in your time zone.',
        ],
      },
      {
        heading: 'The three main types of tools in Nigeria',
        table: {
          headers: ['Type', 'Strengths', 'Trade-offs', 'Best for'],
          rows: [
            ['Full accounting suites', 'Bookkeeping, payroll, tax reports, inventory', 'Monthly cost, learning curve, overkill for simple sales', 'Businesses with staff, inventory and accountants'],
            ['Bank & payment provider tools', 'Instant payment links, settlements to your account', 'Limited receipt design and branding, tied to one provider', 'Businesses that mainly need to collect payments'],
            ['Lightweight invoice & receipt apps', 'Fast receipt-style invoices, WhatsApp sharing, custom branding, low or no monthly cost', 'Fewer accounting features', 'Shops, traders, artisans and service providers'],
          ],
        },
      },
      {
        heading: 'How Receipts.online fits',
        paragraphs: [
          'Receipts.online is a lightweight invoicing and receipt app designed for Nigerian shops, traders, freelancers and service providers. It focuses on the documents your customers already recognise — classic booklet, modern corporate and thermal POS receipts, plus premium designs such as Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice, Studio Serif, Heritage Booklet and Noir Prestige — and on sharing them the way customers actually receive them: on WhatsApp.',
          'Key features include automatic VAT and amount in words, partial payments, automatic conversion from invoice to receipt when fully paid, custom logo and stamp on Starter and above, Team & locations on Business and during the 14-day Pro trial (up to 5 receptionist logins across 3 branches), automated payment reminders, and online payments on invoice links through Paystack. Every new account gets full Pro access free for 14 days from sign-up, and the Free plan allows up to 10 invoices or receipts each month.',
        ],
      },
      {
        heading: 'Questions to ask before choosing',
        bullets: [
          'Can I try the paid features before paying? (Receipts.online gives a 14-day Pro trial at sign-up — no card needed.)',
          'What happens when I hit the free limit? (On Receipts.online, existing invoices stay available; you can upgrade or wait until the 1st of next month.)',
          'Can my customer pay from the link? (Look for card, bank transfer, USSD and QR support that settles to your bank account.)',
          'Will my receipts look like my business? (Check logo, stamp/signature, colours, watermark and bank details.)',
          'Is my data safe if I stop paying? (Your invoices and links should remain accessible.)',
          'Do I have staff at different branches? (Look for staff logins with per-branch receipt attribution — on Receipts.online this is included on Business and during the 14-day Pro trial.)',
        ],
      },
      {
        heading: 'Bottom line',
        paragraphs: [
          'If you mainly need professional invoices and receipts you can send on WhatsApp and get paid quickly, a focused receipt and invoice app will serve you better than a full accounting suite. Start with a free plan, test the workflow on your next sale, and upgrade only when the volume justifies it.',
        ],
      },
    ],
    faqs: [
      { q: 'Is there a free invoice and receipt app in Nigeria?', a: 'Yes. Receipts.online has a free plan that lets you create up to 10 invoices or receipts each month with all 3 base receipt designs and sharing by WhatsApp, email or link.' },
      { q: 'Do I need accounting software to invoice customers?', a: 'No. If you mainly issue invoices and receipts and collect payments, a lightweight invoicing app is enough. You can add accounting software later as your business grows.' },
      { q: 'Can I accept online payments without a website?', a: 'Yes. Share a payment-enabled invoice link on WhatsApp. Customers pay by card, bank transfer, USSD or QR through Paystack and the money settles to your bank account.' },
      { q: 'Can my staff issue receipts from different branches?', a: 'Yes — on Receipts.online’s Business plan and during the 14-day Pro trial. Add up to 3 locations and 5 receptionist logins in Account → Team & locations. Each staff member signs in with their own email and temporary password, sets their own password on first login, and can issue receipts/record payments at their assigned branch; every receipt stays in your account showing who issued it and from which branch.' },
    ],
    related: ['how-to-create-an-invoice-in-nigeria', 'free-receipt-templates-for-nigerian-shops', 'how-to-get-paid-online-without-a-website-in-nigeria'],
  },
  {
    slug: 'free-receipt-templates-for-nigerian-shops',
    title: 'Free Receipt Templates for Nigerian Shops (Booklet, Modern & Thermal)',
    h1: 'Free Receipt Templates for Nigerian Shops (Booklet, Modern & Thermal)',
    description:
      'Compare free and premium receipt templates for businesses anywhere — Classic booklet, Modern corporate and Thermal POS — plus Pro designs Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio Serif, and Business-exclusive Heritage Booklet and Noir Prestige.',
    category: 'Templates',
    readingMinutes: 6,
    published: '2026-12-27',
    updated: '2026-12-31',
    ogImage: '/og/guide-free-receipt-templates-for-nigerian-shops.png',
    tldr:
      'Start with one of the 3 free receipt layouts: Classic booklet for shops and traders, Modern corporate for service providers and consultants, or Thermal POS for quick counter sales. Pro, Business and the 14-day Pro trial add Metro Minimal, Emerald Bold (built for electronics and retail counters), Executive Letterhead, Global Invoice and Studio Serif — 8 designs in total. Business adds the exclusive Heritage Booklet and Noir Prestige for 10 designs. Every design works on any phone, anywhere in the world, and can include your logo, stamp and bank details.',
    sections: [
      {
        heading: 'What makes a good receipt template?',
        bullets: [
          'A clear header with your business name, logo and contact details.',
          'Receipt or invoice number and date near the top.',
          'An itemised table with description, quantity, unit price and amount.',
          'Subtotal, discount, VAT (if applicable), grand total and amount in words.',
          'Payment details — bank name, account name and account number — or a “Pay online” button.',
          'A signature and stamp area that looks familiar to your customers.',
          'A short footer note such as your return policy or a thank-you line.',
        ],
      },
      {
        heading: 'The 3 free receipt layouts compared',
        table: {
          headers: ['Template', 'Looks like', 'Best for'],
          rows: [
            ['Classic booklet', 'Refined traditional booklet with double rules, clean ruled tables and signature boxes', 'Shops, traders, building materials, provisions, electronics dealers, tailors'],
            ['Modern corporate', 'Crisp corporate invoice with a brand accent bar, dark document strip and sleek summary box', 'Consultants, agencies, service providers, contractors, B2B suppliers'],
            ['Thermal POS', 'Clean narrow shop slip with clear totals and roomy item lines for 80mm printers or phones', 'Counter sales, quick-service food, pharmacies, phone accessories'],
          ],
        },
      },
      {
        heading: 'Pro & Business designs for every kind of business',
        paragraphs: [
          'Pro, Business and the 14-day Pro trial unlock five premium designs built for modern shops, global trade and professional services — especially electronics, appliance and gadget sellers who hand receipts over the counter for phones, chargers, TVs, laptops and home appliances. Business adds two exclusive designs for established retailers, high-volume dealers and premium brands.',
        ],
        table: {
          headers: ['Template', 'Looks like', 'Best for'],
          rows: [
            ['Metro Minimal (Pro)', 'Airy gallery-style layout with fine rules, a framed customer block and a large, clean total', 'Gadget shops, salons, barbers, consultants, agencies'],
            ['Emerald Bold (Pro)', 'Full-colour brand header band with a bold total block and clear item table', 'Electronics, appliance and retail counters — phones, chargers, TVs, appliances'],
            ['Executive Letterhead (Pro)', 'Formal serif letterhead with double rules and a boxed summary', 'Corporate suppliers, contractors, B2B service firms'],
            ['Global Invoice (Pro)', 'Structured international invoice with a document panel, headline amount and tax summary', 'Import/export, wholesale, cross-border and B2B billing anywhere in the world'],
            ['Studio Serif (Pro)', 'Editorial serif layout with elegant typography, fine rules and a statement total', 'Boutiques, creative studios, hospitality and premium services'],
            ['Heritage Booklet (Business)', 'Ornamental double-rule booklet with an embossed monogram and premium summary', 'Established electronics dealers and high-volume retailers'],
            ['Noir Prestige (Business)', 'Luxury dark-panel design with serif accents and a dark statement total box', 'High-end retail, hospitality, private practices and premium brands'],
          ],
        },
      },
      {
        heading: 'How to customise your receipt in Receipts.online',
        steps: [
          'Open Receipt style & business profile from your dashboard or Account.',
          'Enter your business name, tagline, address, phone numbers and bank details — or pick a business type preset (such as Electronics or General Retail) to fill in an example.',
          'Upload your logo and stamp or signature image (Starter and above, or during the 14-day Pro trial).',
          'Pick a design: the 3 base layouts are included on every plan. On Free or Starter, tap a Pro or Business design to preview it on the right, then upgrade (or use your 14-day Pro trial) to save and use it.',
          'Choose your brand colour and check the live preview, then save. Every new invoice or receipt uses your design.',
        ],
      },
      {
        heading: 'What to include on every receipt',
        bullets: [
          'Business name and contact details',
          'Receipt number and date',
          'Customer name',
          'Itemised description of goods or services',
          'Total amount and amount in words',
          'Payment method (cash, transfer, POS, online)',
          'Your stamp, signature or the automatic “PAID” stamp',
        ],
      },
      {
        heading: 'One link, your design',
        paragraphs: [
          'With Receipts.online, your receipt design is applied automatically to every invoice and receipt you create — on the public link, the PDF and the print view. Existing receipts keep the design they were issued with, so your records stay consistent even if you change your branding later.',
          'If a plan ends and your saved design needs Pro or Business, new invoices use Classic booklet so you can keep selling without interruption. Your saved design choice is kept and returns as soon as you upgrade again.',
        ],
      },
    ],
    faqs: [
      { q: 'Can I change my receipt template later?', a: 'Yes. Open Receipt style & business profile, pick a new design and save. New invoices and receipts use the new design; receipts you already issued keep their original design.' },
      { q: 'Can I add my logo and stamp to receipts?', a: 'Yes. Custom logo, stamp and signature uploads are available on Starter and above, and every new account gets full Pro access free for 14 days from sign-up.' },
      { q: 'Are the templates free to use?', a: 'The 3 base receipt designs (Classic booklet, Modern corporate and Thermal POS) are free on every plan, up to 10 invoices or receipts each month on Free. Pro, Business and the 14-day Pro trial add Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio Serif (8 designs in total). Business adds the exclusive Heritage Booklet and Noir Prestige for 10 designs.' },
      { q: 'Which design is best for an electronics or gadget shop?', a: 'Emerald Bold is made for electronics, appliance and retail counters: it has a strong brand-colour header, a clear product table and a bold total block. Metro Minimal suits smaller gadget shops, Studio Serif works for premium boutiques, and Business adds Heritage Booklet and Noir Prestige for established dealers. If you are on Free or Starter, tap any premium design in Receipt style & business profile to preview it live before upgrading.' },
    ],
    related: ['how-to-create-an-invoice-in-nigeria', 'how-to-write-amount-in-words-on-nigerian-receipts', 'best-invoice-and-receipt-apps-for-small-businesses-in-nigeria'],
  },
  {
    slug: 'how-to-get-paid-online-without-a-website-in-nigeria',
    title: 'How to Get Paid Online in Nigeria Without a Website',
    h1: 'How to Get Paid Online in Nigeria Without a Website',
    description:
      'You do not need a website to accept online payments in Nigeria. Learn how payment-enabled invoice links work with Paystack, what fees apply, and how to set it up.',
    category: 'Getting paid',
    readingMinutes: 6,
    published: '2026-12-28',
    updated: '2026-12-30',
    ogImage: '/og/guide-how-to-get-paid-online-without-a-website-in-nigeria.png',
    tldr:
      'You don’t need a website to get paid online in Nigeria. Share a payment-enabled invoice link on WhatsApp; your customer pays with card, bank transfer, USSD or QR through Paystack, the money settles to your bank account, and the receipt marks itself PAID automatically.',
    sections: [
      {
        heading: 'What you need to get paid online',
        bullets: [
          'A Nigerian bank account that can receive settlements.',
          'A Paystack-supported payout account connected in Receipts.online (Account → Get paid online).',
          'A way to send the invoice link — WhatsApp, SMS, email or any chat app.',
          'An unpaid Naira invoice of at least ₦100.',
        ],
      },
      {
        heading: 'How it works, step by step',
        steps: [
          'Connect your bank account once in Account → Get paid online. Receipts.online verifies the account name with Paystack and sets up a payout subaccount for your business.',
          'Turn on “Show a Pay online button on my unpaid invoice links”.',
          'Create an invoice and share the link with your customer on WhatsApp or any channel.',
          'The customer opens the link and taps “Pay online”, then pays by card, bank transfer, USSD or QR through Paystack.',
          'The money settles directly to your bank account, and the receipt updates to PAID automatically — no manual recording needed.',
        ],
      },
      {
        heading: 'What fees apply?',
        paragraphs: [
          'Receipts.online charges a small platform fee per successful online payment, and Paystack’s transaction fee comes out of your share. The platform fee depends on your plan:',
        ],
        table: {
          headers: ['Plan', 'Platform fee per online payment'],
          rows: [
            ['Free', '1.25%'],
            ['Starter', '1%'],
            ['Pro', '0.75%'],
            ['Business', '0.55%'],
          ],
        },
        callout: 'Example: on a ₦50,000 invoice paid online on the Pro plan, the platform fee is 0.75% (₦375) and Paystack’s fee is deducted from your share before settlement.',
      },
      {
        heading: 'If your customer prefers bank transfer',
        paragraphs: [
          'Not every customer wants to pay online. Your invoice link shows your bank details, and the customer can copy your account number in one tap. Once they have paid, they can tap “I’ve sent payment” so you are notified, then you record the payment and the invoice becomes a receipt. Both routes end with the same result: a numbered receipt and an updated balance.',
        ],
      },
      {
        heading: 'Staying safe and keeping good records',
        bullets: [
          'Always confirm payment in your bank account or on the invoice before releasing goods.',
          'Use a business bank account where possible to keep business and personal money separate.',
          'Record cash and transfer payments too, so every invoice shows the correct balance.',
          'Share the receipt after every payment — it is proof for both you and your customer.',
          'If a customer pays twice or pays the wrong invoice, use the payment log and reversal option to correct it.',
        ],
      },
      {
        heading: 'Do it all from your phone',
        paragraphs: [
          'Receipts.online works in any phone browser — no website, no app download and no card reader needed. Every new account gets full Pro access free for 14 days from sign-up, so you can test online payments on your next invoice.',
        ],
      },
    ],
    faqs: [
      { q: 'Do I need a registered company to accept online payments?', a: 'You need a bank account that can receive settlements. Paystack may request business details depending on your account type — check Paystack’s current requirements when connecting your payout account.' },
      { q: 'Is paying online safe for my customers?', a: 'Payments are processed by Paystack, a licensed Nigerian payment provider, using card, bank transfer, USSD or QR. Receipts.online never holds your money — Paystack splits each payment directly to your bank account.' },
      { q: 'Can customers still pay by cash or bank transfer?', a: 'Yes. Your invoice link shows your bank details and you can record cash or transfer payments manually. Online payment is an extra option for customers who prefer to pay immediately.' },
    ],
    related: ['how-to-send-an-invoice-on-whatsapp', 'how-to-create-an-invoice-in-nigeria', 'invoice-vs-receipt'],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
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

export function guidePath(guide: Guide): string {
  return `/guides/${guide.slug}`;
}

export function guideUrl(guide: Guide): string {
  return `${SITE_URL}${guidePath(guide)}`;
}

/** JSON-LD graph for a guide article (Article + BreadcrumbList + FAQPage + optional HowTo). */
export function guideJsonLd(guide: Guide): Record<string, unknown>[] {
  const url = guideUrl(guide);
  const article: Record<string, unknown> = {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: guide.h1,
    description: guide.description,
    inLanguage: 'en-NG',
    datePublished: guide.published,
    dateModified: guide.updated,
    articleSection: guide.category,
    wordCount: guide.sections.reduce((count, s) => {
      const text = [...(s.paragraphs || []), ...(s.bullets || []), ...(s.steps || []), s.callout || '', ...(s.table ? s.table.rows.flat() : [])].join(' ');
      return count + text.split(/\s+/).filter(Boolean).length;
    }, guide.tldr.split(/\s+/).length),
    image: [`${SITE_URL}${guide.ogImage}`, `${SITE_URL}/images/sample-receipt.webp`],
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    mainEntityOfPage: { '@id': `${url}#webpage` },
    isPartOf: { '@id': `${SITE_URL}/guides#collection` },
  };
  const nodes: Record<string, unknown>[] = [
    webPageNode({
      type: 'WebPage',
      path: guidePath(guide),
      title: guide.title,
      description: guide.description,
      image: guide.ogImage,
      modified: guide.updated,
    }),
    article,
    breadcrumbNode([
      { name: 'Home', path: '/' },
      { name: 'Guides', path: '/guides' },
      { name: guide.h1, path: guidePath(guide) },
    ]),
    faqPageNode(guide.faqs, guidePath(guide)),
  ];
  if (guide.howToSteps && guide.howToSteps.length) {
    nodes.push({
      '@type': 'HowTo',
      '@id': `${url}#howto`,
      name: guide.h1,
      description: guide.description,
      inLanguage: 'en-NG',
      step: guide.howToSteps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.name,
        text: step.text,
      })),
    });
  }
  return nodes;
}

export function guideSeo(guide: Guide): SeoConfig {
  return {
    title: `${guide.title} | Receipts.online`,
    description: guide.description,
    path: guidePath(guide),
    image: guide.ogImage,
    imageAlt: guide.h1,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: 'image/png',
    type: 'article',
    publishedTime: guide.published,
    modifiedTime: guide.updated,
    articleSection: guide.category,
    articleAuthor: 'Async Solutions',
    jsonLd: guideJsonLd(guide),
  };
}

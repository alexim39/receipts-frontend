import { SavedItem, TemplateConfig } from './models';

export interface BusinessPreset {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  items: SavedItem[];
  template: Partial<TemplateConfig>;
}

export const PRESETS: BusinessPreset[] = [
  {
    id: 'building-materials',
    name: 'Building Materials',
    emoji: '🧱',
    tagline: 'Dealers in all kinds of building & plumbing materials',
    items: [
      { description: 'Cement (50kg bag)', defaultUnitPriceMinor: 950000 },
      { description: 'PVC Pipe 1 inch', defaultUnitPriceMinor: 320000 },
      { description: 'Electric Cable 2.5mm (roll)', defaultUnitPriceMinor: 1850000 },
      { description: 'Pop ceiling nail', defaultUnitPriceMinor: 150000 },
    ],
    template: { layoutStyle: 'classic-booklet', primaryColor: '#008751', showBorderGrid: true },
  },
  {
    id: 'fashion',
    name: 'Fashion & Tailoring',
    emoji: '✂️',
    tagline: 'Bespoke tailoring & ready-to-wear',
    items: [
      { description: 'Ankara fabric (yard)', defaultUnitPriceMinor: 350000 },
      { description: 'Sewing — native wear', defaultUnitPriceMinor: 1500000 },
      { description: 'Sewing — English wear', defaultUnitPriceMinor: 2000000 },
    ],
    template: { layoutStyle: 'modern-corporate', primaryColor: '#BE185D', showBorderGrid: false },
  },
  {
    id: 'food',
    name: 'Food & Drinks',
    emoji: '🍲',
    tagline: 'Fresh food, small chops & drinks',
    items: [
      { description: 'Jollof rice (plate)', defaultUnitPriceMinor: 250000 },
      { description: 'Chicken (piece)', defaultUnitPriceMinor: 350000 },
      { description: 'Bottled water', defaultUnitPriceMinor: 50000 },
      { description: 'Soft drink', defaultUnitPriceMinor: 100000 },
    ],
    template: { layoutStyle: 'thermal-pos', primaryColor: '#B45309', showBorderGrid: true },
  },
  {
    id: 'electronics',
    name: 'Electronics',
    emoji: '🔌',
    tagline: 'Phones, chargers, TVs, appliances & repairs',
    items: [
      { description: 'Android smartphone (128GB)', defaultUnitPriceMinor: 18500000 },
      { description: 'Phone charger (fast charge)', defaultUnitPriceMinor: 450000 },
      { description: 'Earphones', defaultUnitPriceMinor: 300000 },
      { description: 'Screen protector', defaultUnitPriceMinor: 200000 },
      { description: 'Phone repair labour', defaultUnitPriceMinor: 500000 },
    ],
    template: {
      layoutStyle: 'emerald-bold',
      primaryColor: '#1D4ED8',
      showBorderGrid: false,
      footerNote: 'Warranty claims require this receipt. Goods sold in good condition are not returnable. Thank you for your patronage!',
    },
  },
  {
    id: 'retail',
    name: 'General Retail',
    emoji: '🛍️',
    tagline: 'Provisions & everyday essentials',
    items: [
      { description: 'Bag of rice (5kg)', defaultUnitPriceMinor: 750000 },
      { description: 'Cooking oil (1 litre)', defaultUnitPriceMinor: 220000 },
      { description: 'Detergent (small)', defaultUnitPriceMinor: 90000 },
    ],
    template: { layoutStyle: 'classic-booklet', primaryColor: '#7C3AED', showBorderGrid: true },
  },
  // ---- Service-provider presets (the app bills services as easily as products) ----
  {
    id: 'services',
    name: 'Services & Consulting',
    emoji: '💼',
    tagline: 'Professional services, consulting & training',
    items: [
      { description: 'Consultation (per hour)', defaultUnitPriceMinor: 1000000 },
      { description: 'Service retainer (monthly)', defaultUnitPriceMinor: 15000000 },
      { description: 'Training session', defaultUnitPriceMinor: 7500000 },
      { description: 'Project fee', defaultUnitPriceMinor: 25000000 },
    ],
    template: {
      layoutStyle: 'modern-corporate',
      primaryColor: '#1D4ED8',
      showBorderGrid: false,
      footerNote: 'Payment is due within 7 days of invoice. Thank you for your business!',
    },
  },
  {
    id: 'repairs',
    name: 'Repairs & Technical',
    emoji: '🔧',
    tagline: 'Phone, gadget & equipment repairs',
    items: [
      { description: 'Diagnosis / inspection', defaultUnitPriceMinor: 300000 },
      { description: 'Screen replacement', defaultUnitPriceMinor: 2500000 },
      { description: 'Battery replacement', defaultUnitPriceMinor: 1200000 },
      { description: 'Workmanship / labour', defaultUnitPriceMinor: 500000 },
    ],
    template: {
      layoutStyle: 'modern-corporate',
      primaryColor: '#0E7490',
      showBorderGrid: false,
      footerNote: 'Repairs are guaranteed for 30 days. Thank you for your patronage!',
    },
  },
  {
    id: 'beauty',
    name: 'Salon & Beauty',
    emoji: '💇🏾',
    tagline: 'Hair, nails & beauty services',
    items: [
      { description: 'Haircut & styling', defaultUnitPriceMinor: 500000 },
      { description: 'Hair treatment', defaultUnitPriceMinor: 800000 },
      { description: 'Manicure & pedicure', defaultUnitPriceMinor: 600000 },
      { description: 'Make-up session', defaultUnitPriceMinor: 1000000 },
    ],
    template: {
      layoutStyle: 'classic-booklet',
      primaryColor: '#BE185D',
      showBorderGrid: true,
      footerNote: 'Thank you for choosing us — we look forward to seeing you again!',
    },
  },
  {
    id: 'home-services',
    name: 'Home & Trade Services',
    emoji: '🛠️',
    tagline: 'Plumbing, electrical, AC & home repairs',
    items: [
      { description: 'Call-out / inspection fee', defaultUnitPriceMinor: 500000 },
      { description: 'Plumbing repair (per job)', defaultUnitPriceMinor: 800000 },
      { description: 'Electrical work (per point)', defaultUnitPriceMinor: 450000 },
      { description: 'AC servicing', defaultUnitPriceMinor: 1200000 },
      { description: 'Workmanship (per day)', defaultUnitPriceMinor: 1500000 },
    ],
    template: {
      layoutStyle: 'classic-booklet',
      primaryColor: '#B45309',
      showBorderGrid: true,
      footerNote: 'Workmanship guaranteed for 14 days. Thank you for your patronage!',
    },
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    emoji: '🩺',
    tagline: 'Clinic, pharmacy & healthcare services',
    items: [
      { description: 'Consultation', defaultUnitPriceMinor: 500000 },
      { description: 'Medication / prescription', defaultUnitPriceMinor: 350000 },
      { description: 'Lab test', defaultUnitPriceMinor: 800000 },
      { description: 'Dressing / procedure', defaultUnitPriceMinor: 1200000 },
    ],
    template: {
      layoutStyle: 'modern-corporate',
      primaryColor: '#0E7490',
      showBorderGrid: true,
      footerNote: 'Thank you for trusting us with your care!',
    },
  },
  {
    id: 'agriculture',
    name: 'Agriculture',
    emoji: '🌾',
    tagline: 'Farm produce, agro-inputs & livestock',
    items: [
      { description: 'Maize (50kg bag)', defaultUnitPriceMinor: 5500000 },
      { description: 'Fertiliser (25kg bag)', defaultUnitPriceMinor: 2800000 },
      { description: 'Seedlings / feeds', defaultUnitPriceMinor: 1500000 },
      { description: 'Farm labour (per day)', defaultUnitPriceMinor: 500000 },
    ],
    template: {
      layoutStyle: 'classic-booklet',
      primaryColor: '#15803D',
      showBorderGrid: true,
      footerNote: 'Thank you for your patronage!',
    },
  },
  {
    id: 'transportation',
    name: 'Transportation',
    emoji: '🚚',
    tagline: 'Logistics, haulage & transport services',
    items: [
      { description: 'Delivery / haulage trip', defaultUnitPriceMinor: 1500000 },
      { description: 'Bus / shuttle fare', defaultUnitPriceMinor: 300000 },
      { description: 'Loading & offloading', defaultUnitPriceMinor: 500000 },
      { description: 'Mileage / fuel charge', defaultUnitPriceMinor: 800000 },
    ],
    template: {
      layoutStyle: 'modern-corporate',
      primaryColor: '#B45309',
      showBorderGrid: false,
      footerNote: 'Thank you for choosing us for your transport needs!',
    },
  },
  {
    id: 'others',
    name: 'Others',
    emoji: '✨',
    tagline: '',
    items: [{ description: 'Product / service', defaultUnitPriceMinor: 0 }],
    template: {},
  },
];

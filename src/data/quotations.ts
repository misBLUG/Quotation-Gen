export interface QuotationLine {
  sku: string;
  type: string;
  itemLabel: string;
  name: string;
  description: string;
  image?: string;
  secondaryImage?: string;
  unit: string;
  qty: number;
  rate: number;
}

export interface Quotation {
  id: string;
  company: string;
  attention: string;
  clientEmail: string;
  clientPhone: string;
  customerTrn: string;
  project: string;
  scopeOfWork: string;
  statusLabel: string;
  date: string;
  validUntil: string;
  validityDays: number;
  discountPct: number;
  vatPct: number;
  brandOrigin: string;
  paymentTerms: string;
  leadTime: string;
  deliveryTerms: string;
  salesPersonName: string;
  salesPersonTitle: string;
  salesPersonPhone: string;
  salesPersonEmail: string;
  terms: string;
  lines: QuotationLine[];
  status: 'DRAFT' | 'SAVED';
}

export interface SalesPersonProfile {
  id: string;
  name: string;
  title: string;
  phone: string;
  email: string;
}

export const SALES_PERSONS: SalesPersonProfile[] = [
  {
    id: 'vishnu',
    name: 'Vishnu Ravi',
    title: 'Senior Sales Engineer',
    phone: '+971 55 342 1381',
    email: 'vishnu@bluestreamme.com',
  },
  {
    id: 'sudeesh',
    name: 'Sudeesh Kumar',
    title: 'Product Consultant',
    phone: '+971 552219564',
    email: 'sudeesh@bluestreamme.com',
  },
  {
    id: 'arun',
    name: 'Arun Kumar',
    title: 'Customer Support Associate',
    phone: '+97155 221 9561',
    email: 'arun@bluestreamme.com',
  },
];

export const BLUESTREAM_COMPANY_INFO = {
  name: 'BLUESTREAM ENVIRONMENTAL TECHNOLOGY LLC',
  chequePayee: 'BLUE STREAM ENVIRONMENTAL TECHNOLOGY LLC.',
  addressLine1: 'TP 040101, National Industries Park',
  addressLine2: 'PO Box 120507, Dubai, UAE',
  trn: '100482910000003',
  logoPath: '/assets/branding/bluestream_logo.png',
};

export const QUOTATION_NOTES_BULLETS = [
  'Quotation validity: {VALIDITY} days from date of quotation',
  'All the prices are in AED',
  'Terms & Conditions are mentioned on the next page',
  'An LPO from the client is considered as an acceptance to all Terms & Conditions including the attached addendum',
  '100% of the material will remain under the property of Bluestream, until the final payment has been settled by the client.',
];

export const STANDARD_TERMS_ITEMS = [
  'Prices shown are only for the above discussed quantities ordered as a single consignment. Any variation in quantities might affect offered price.',
  "Prices are subject to change as per manufacturer's price increase and also exchange rate fluctuations.",
  "The purchase order raised should be for all line items in the quotation. Should a purchase order be raised for only specific line items, a new quotation will be sent for the client's review.",
  'All prices offered are including delivery to one (1) location excluding distribution of material depending on agreed terms but without any civil works such as excavation, concreting, barricading etc unless specifically agreed upon.',
  'Any kind of anchoring accessories or other relevant products will not be supplied unless specifically agreed upon.',
  'All installations must be done as mandated by installation manuals provided by us unless otherwise agreed upon.',
  'Before placing an order, the client is responsible to check & re-confirm all details. Inform BLUESTREAM ENVIRONMENTAL TECHNOLOGY LLC if any additional accessories are required to be supplied, which is not included in the price of the material.',
  'Client(s)/associated party(ies) is responsible for confirmation of final materials, finish and relevant details in order to ensure appropriate material delivery as well as timely execution of the order.',
  'Prices provided are for fixed arrays of materials, colors, finishes, textures etc. - any option not part of our standard palette of material, colors, finishes, textures etc. might be charged as extra.',
  'Bluestream has made the proposal studying the drawings from the contractor, in case any aspect of the product cannot be realized as per drawings then we reserve the right to make variations and in case this causes a variation in the budget the same shall be informed.',
  'All procurement process and set delivery timelines only commence on advance receipt.',
  'In case of cancellation, the advanced payment is not refundable.',
  'In case of additional, or variation on the specification of the project a variation order will be issued including new duration to handover the project.',
  'All required permissions are to be provided by Main Contractor / Client.',
  'VAT additional where applicable at 5% as per government norms.',
  'Inform BLUESTREAM ENVIRONMENTAL TECHNOLOGY LLC if any additional accessories are required to be supplied, which is not included in the price of the material.',
];

export const STANDARD_GENERAL_TERMS = [
  'The material remains the property of BLUESTREAM ENVIRONMENTAL TECHNOLOGY LLC until the final payment agreed on is 100% settled.',
  'BLUESTREAM ENVIRONMENTAL TECHNOLOGY LLC has the right to stop works or the order process if there are over-due payments.',
  'If the order is cancelled upon receiving an advance, a cancellation fee of 100% paid up advance will apply.',
];

export const DEFAULT_PAYMENT_TERMS = '30 Days';

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function fmtNum(n: number): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function fmtAED(n: number): string {
  return 'AED ' + fmtNum(n);
}

export function fmtAEDCompact(n: number): string {
  return 'AED' + fmtNum(n);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIsoDate(isoDate: string, days: number): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const base = match
    ? new Date(
        parseInt(match[1], 10),
        parseInt(match[2], 10) - 1,
        parseInt(match[3], 10),
      )
    : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatFormalDate(isoDate: string): string {
  if (!isoDate) return '—';
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const year = parseInt(match[1], 10);
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const suffix =
    day % 10 === 1 && day !== 11
      ? 'st'
      : day % 10 === 2 && day !== 12
        ? 'nd'
        : day % 10 === 3 && day !== 13
          ? 'rd'
          : 'th';
  return `${day}${suffix} ${months[monthIdx] || 'Jan'} ${year}`;
}

export function calcQuotationTotals(
  q: Pick<Quotation, 'lines' | 'discountPct' | 'vatPct'>,
) {
  const subtotal = q.lines.reduce((sum, l) => sum + l.qty * l.rate, 0);
  const discountAmt = subtotal * ((q.discountPct || 0) / 100);
  const afterDiscount = subtotal - discountAmt;
  const vatAmt = afterDiscount * ((q.vatPct || 0) / 100);
  const grandTotal = afterDiscount + vatAmt;
  return {
    subtotal: round2(subtotal),
    discountAmt: round2(discountAmt),
    afterDiscount: round2(afterDiscount),
    vatAmt: round2(vatAmt),
    grandTotal: round2(grandTotal),
  };
}

export function formatPointWiseSpecs(specs: {
  material?: string;
  size?: string;
  capacity?: string;
}): string {
  const points: string[] = [];

  if (specs.material) {
    const rawMat = specs.material.trim();
    const linerMatch = rawMat.match(/^(.*?)\s*\|\s*Liner:\s*(.+)$/i);
    if (linerMatch) {
      const matBody = linerMatch[1].trim();
      const linerBody = linerMatch[2].trim();
      if (matBody) points.push(`• Material: ${matBody}`);
      if (linerBody) points.push(`• Liner: ${linerBody}`);
    } else {
      points.push(`• Material: ${rawMat}`);
    }
  }

  if (specs.size && specs.size.trim()) {
    points.push(`• Size: ${specs.size.trim()}`);
  }

  if (specs.capacity && specs.capacity.trim()) {
    points.push(`• Capacity: ${specs.capacity.trim()}`);
  }

  return points.join('\n');
}

export function formatDescriptionPointWise(rawDesc: string): string {
  const trimmed = (rawDesc || '').trim();
  if (!trimmed) return '';
  // Convert legacy pipe-separated specs like "Material: X | Liner: Y | Size: Z | Capacity: C"
  if (
    trimmed.includes(' | ') &&
    /(Material:|Liner:|Size:|Capacity:)/i.test(trimmed)
  ) {
    return trimmed
      .split(/\s*\|\s*/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => (part.startsWith('•') ? part : `• ${part}`))
      .join('\n');
  }
  return trimmed;
}

export function normalizeQuotation(raw: Partial<Quotation>): Quotation {
  const today = getTodayIsoDate();
  const validityDays = typeof raw.validityDays === 'number' ? raw.validityDays : 15;
  const lines: QuotationLine[] = Array.isArray(raw.lines)
    ? raw.lines.map((l) => ({
        sku: l.sku || 'BS-CUSTOM',
        type: l.type || 'Street Furniture',
        itemLabel: l.itemLabel || l.sku || 'Catalog Item',
        name: l.name || 'Product Item',
        description: formatDescriptionPointWise(l.description || l.name || ''),
        image: l.image,
        secondaryImage: l.secondaryImage,
        unit: l.unit || 'Nos',
        qty: typeof l.qty === 'number' && l.qty > 0 ? l.qty : 1,
        rate: typeof l.rate === 'number' && l.rate >= 0 ? l.rate : 0,
      }))
    : [];

  return {
    id: raw.id !== undefined ? raw.id : 'BS-QT-25-26-00',
    company: raw.company ?? '',
    attention: raw.attention ?? '',
    clientEmail: raw.clientEmail ?? '',
    clientPhone: raw.clientPhone ?? '',
    customerTrn: raw.customerTrn ?? '',
    project: raw.project ?? '',
    scopeOfWork: raw.scopeOfWork || 'SCOPE OF WORK: SUPPLY OF URBAN STREET FURNITURE',
    statusLabel: raw.statusLabel || 'Job in hand',
    date: today,
    validUntil: addDaysIsoDate(today, validityDays),
    validityDays,
    discountPct: typeof raw.discountPct === 'number' ? raw.discountPct : 0,
    vatPct: typeof raw.vatPct === 'number' ? raw.vatPct : 5,
    brandOrigin: raw.brandOrigin || '"BLUESTREAM"',
    paymentTerms: raw.paymentTerms || DEFAULT_PAYMENT_TERMS,
    leadTime: raw.leadTime || 'To be discussed',
    deliveryTerms: raw.deliveryTerms || 'To be discussed',
    salesPersonName: raw.salesPersonName || 'Vishnu Ravi',
    salesPersonTitle: raw.salesPersonTitle || 'Senior Sales Engineer',
    salesPersonPhone: raw.salesPersonPhone || '+971 55 342 1381',
    salesPersonEmail: raw.salesPersonEmail || 'vishnu@bluestreamme.com',
    terms: raw.terms || STANDARD_TERMS_ITEMS.join('\n'),
    lines,
    status: raw.status === 'SAVED' ? 'SAVED' : 'DRAFT',
  };
}

export const SEED_QUOTATIONS: Quotation[] = [
  {
    id: 'BS-QT-25-26-00',
    company: 'Al Futtaim Engineering & Facilities LLC',
    attention: 'Tariq Al Mansoori',
    clientEmail: 't.mansoori@alfuttaim.com',
    clientPhone: '+971 50 482 1190',
    customerTrn: '100394810200003',
    project: 'Dubai Festival City Promenade',
    scopeOfWork: 'SCOPE OF WORK: SUPPLY OF OUTDOOR WASTE BINS & PARK BENCHES',
    statusLabel: 'Draft',
    date: getTodayIsoDate(),
    validUntil: addDaysIsoDate(getTodayIsoDate(), 15),
    validityDays: 15,
    discountPct: 0,
    vatPct: 5,
    brandOrigin: '"BLUESTREAM"',
    paymentTerms: '30 Days',
    leadTime: '3-4 Weeks',
    deliveryTerms: 'Dubai Site Delivery Included',
    salesPersonName: 'Vishnu Ravi',
    salesPersonTitle: 'Senior Sales Engineer',
    salesPersonPhone: '+971 55 342 1381',
    salesPersonEmail: 'vishnu@bluestreamme.com',
    terms: STANDARD_TERMS_ITEMS.join('\n'),
    status: 'DRAFT',
    lines: [
      {
        sku: 'BS-BIN-006',
        type: 'Outdoor Waste Bins',
        itemLabel: 'BS-BIN-006',
        name: 'Timber-Slatted Waste Bin 42 L (L350 × W350 × H800 mm)',
        description:
          '• Material: Galvanized steel + WPC\n• Liner: Galvanized steel\n• Size: L350 × W350 × H800 mm\n• Capacity: 42 L',
        image: '/assets/catalog-images/v1_seed_item_6.png',
        unit: 'Nos',
        qty: 6,
        rate: 615.0,
      },
      {
        sku: 'BS-BNC-062',
        type: 'Park Benches',
        itemLabel: 'BS-BNC-062',
        name: 'Architectural Park Bench (L1500 × W600 × H800 mm)',
        description:
          '• Material: Galvanized steel frame with treated hardwood slats\n• Size: L1500 × W600 × H800 mm',
        image: '/assets/catalog-images/v1_seed_item_62.png',
        unit: 'Nos',
        qty: 4,
        rate: 1710.0,
      },
    ],
  },
  {
    id: 'BS-QT-25-26-00061',
    company: 'ARADA DEVELOPMENTS LLC',
    attention: 'Mr. Midhun Tomy',
    clientEmail: 'm.tomy@arada.com',
    clientPhone: '+971 4 607 3300',
    customerTrn: '100394810200003',
    project: '',
    scopeOfWork: 'SCOPE OF WORK: SUPPLY OF STONE BOLLARDS',
    statusLabel: 'Job in hand',
    date: getTodayIsoDate(),
    validUntil: addDaysIsoDate(getTodayIsoDate(), 15),
    validityDays: 15,
    discountPct: 0,
    vatPct: 5,
    brandOrigin: '"BLUESTREAM"',
    paymentTerms: '30 Days',
    leadTime: 'To be discussed',
    deliveryTerms: 'To be discussed',
    salesPersonName: 'Vishnu Ravi',
    salesPersonTitle: 'Senior Sales Engineer',
    salesPersonPhone: '+971 55 342 1381',
    salesPersonEmail: 'vishnu@bluestreamme.com',
    terms: STANDARD_TERMS_ITEMS.join('\n'),
    status: 'SAVED',
    lines: [
      {
        sku: 'BS-BLD-336',
        type: 'Street Furniture',
        itemLabel: 'SS Bollards',
        name: 'Stainless Steel Bollard:',
        description:
          '• Material: Stainless steel in 316 Grade Brush finish with 10mm Grooves (2 Nos), Hooks and reflective sticker\n• Size: Dia.114.3mm x1100 Above FFL + 300mm below FFL',
        image: '/assets/branding/sample_bollard_1.png',
        secondaryImage: '/assets/branding/sample_bollard_2.png',
        unit: 'Nos',
        qty: 20,
        rate: 2490.0,
      },
    ],
  },

  {
    id: 'BS-QT-25-26-00059',
    company: 'Jebel Ali Logistics Hub FZCO',
    attention: 'Rashida Al Hashimi',
    clientEmail: 'r.hashimi@jafzalogistics.ae',
    clientPhone: '+971 4 881 2200',
    customerTrn: '100284759100003',
    project: 'South Gate Logistics Yard',
    scopeOfWork: 'SCOPE OF WORK: SUPPLY OF HDPE CONTAINERS & BOLLARDS',
    statusLabel: 'Job in hand',
    date: '2026-12-02',
    validUntil: '2026-12-17',
    validityDays: 15,
    discountPct: 0,
    vatPct: 5,
    brandOrigin: '"BLUESTREAM"',
    paymentTerms: '30 Days',
    leadTime: '2 Weeks',
    deliveryTerms: 'Ex-Works / Dubai Delivery',
    salesPersonName: 'Vishnu Ravi',
    salesPersonTitle: 'Senior Sales Engineer',
    salesPersonPhone: '+971 55 342 1381',
    salesPersonEmail: 'vishnu@bluestreamme.com',
    terms: STANDARD_TERMS_ITEMS.join('\n'),
    status: 'SAVED',
    lines: [
      {
        sku: 'BS-HDP-197',
        type: 'Waste Management',
        itemLabel: 'HDPE Container 660L',
        name: 'HDPE Waste Container 660 L',
        description:
          '• Material: UV-stabilized Virgin HDPE 4-wheel waste container\n• Size: L1400 × W780 × H1210 mm\n• Capacity: 660 L',
        image: '/assets/catalog-images/v1_seed_item_197.png',
        unit: 'Nos',
        qty: 10,
        rate: 1100.0,
      },
      {
        sku: 'BS-BLD-336',
        type: 'Street Furniture',
        itemLabel: 'SS Bollards',
        name: 'Stainless Steel Bollard (Ø114 × 1000 mm)',
        description:
          '• Material: 316 Grade Stainless Steel Bollard\n• Size: Ø114 × 1000 mm',
        image: '/assets/catalog-images/v1_seed_item_336.png',
        unit: 'Nos',
        qty: 10,
        rate: 672.0,
      },
    ],
  },
];

export function nextQuotationId(existing: Quotation[]): string {
  const base = 'BS-QT-25-26-00';
  if (!existing.some((q) => q.id === base)) {
    return base;
  }
  let suffix = 1;
  while (existing.some((q) => q.id === `${base}${String(suffix).padStart(2, '0')}`)) {
    suffix++;
  }
  return `${base}${String(suffix).padStart(2, '0')}`;
}

/** Sumesh Petroleum ERP how-to catalog — real routes and workflows only (India). */

import { isIndiaHowTo } from './india-locale.js';

export type ProductGuide = {
  id: string;
  title: string;
  keywords: string[];
  href: string;
  hrefLabel: string;
  permission?: string;
  steps: string[];
  tips?: string[];
};

export const PRODUCT_GUIDES: ProductGuide[] = [
  {
    id: 'create-sales-order',
    title: 'Create a sales order',
    keywords: [
      'sales order',
      'sale order',
      'so create',
      'create so',
      'new sales',
      'make sales order',
      'generate sales order',
      'sales order kaise',
      'sale order banana',
      'so banana',
      'ऑर्डर बना',
      'सेल्स ऑर्डर',
    ],
    href: '/sales-orders/new',
    hrefLabel: 'New Sales Order',
    permission: 'sales_orders:create',
    steps: [
      'Open Sales Orders from the left menu (CRM → Sales Orders), or tap Open below to go straight to the form.',
      'Click New Sales Order (path: /sales-orders/new).',
      'Select the Customer (required). You can also link an approved Quotation — lines copy automatically.',
      'Choose vertical/type if shown (Manufacturing / Service / Rental details).',
      'Add line items: description, quantity, unit, and unit price. GST is calculated from the rate on the form.',
      'Set order date and delivery date, then Save. The order starts as Draft / Confirmed per your permissions.',
      'From an approved quotation you can also Convert → Sales Order on the quotation screen instead of typing lines again.',
    ],
    tips: [
      'Credit limit is checked when you save — clear outstanding or raise limit if blocked.',
      'Need a quotation first? Create/approve a quotation, then convert it.',
      'After SO: you can create Manufacturing Order, Invoice, Challan, Service, or Rental from the SO actions (where allowed).',
    ],
  },
  {
    id: 'create-quotation',
    title: 'Create a quotation',
    keywords: [
      'quotation',
      'quote',
      'create quotation',
      'new quotation',
      'offer',
      'quotation kaise',
      'quote banana',
      'कोटेशन',
      'क्वोटेशन',
    ],
    href: '/quotations/new',
    hrefLabel: 'New Quotation',
    permission: 'quotations:create',
    steps: [
      'Go to CRM → Quotations, or open /quotations/new.',
      'Pick Customer and/or Lead, set validity and payment terms.',
      'Add lines with description, qty, unit price, and discounts.',
      'Save as Draft, then Send. Approver can Approve or Reject.',
      'After Approve, use Convert to create a Sales Order.',
    ],
    tips: ['You can also convert a Lead → Quotation from the lead screen.', 'Edit line prices while status is Draft before approve/reject.'],
  },
  {
    id: 'create-customer',
    title: 'Create a customer',
    keywords: [
      'create customer',
      'new customer',
      'add customer',
      'customer master',
      'customer kaise',
      'customer add',
      'customer banana',
      'कस्टमर',
      'ग्राहक',
    ],
    href: '/customers/new',
    hrefLabel: 'New Customer',
    permission: 'customers:create',
    steps: [
      'Open Customers → New Customer (/customers/new).',
      'Enter company name, billing city/state, GSTIN if available, phone and email.',
      'Set payment terms and credit limit carefully (AI never invents these).',
      'Add contacts on the customer profile after save.',
      'Save — the customer appears in lookups for leads, quotations, and sales orders.',
    ],
  },
  {
    id: 'create-lead',
    title: 'Create a lead',
    keywords: ['create lead', 'new lead', 'enquiry', 'inquiry', 'crm lead'],
    href: '/leads/new',
    hrefLabel: 'New Lead',
    permission: 'leads:create',
    steps: [
      'Open CRM → Leads → New Lead.',
      'Fill company, contact person, mobile, requirement notes, and priority.',
      'Set follow-up date so it appears in your pending follow-ups.',
      'Save, then Convert to Customer and/or Convert to Quotation when ready.',
    ],
  },
  {
    id: 'create-invoice',
    title: 'Create / generate an invoice',
    keywords: [
      'invoice',
      'create invoice',
      'generate invoice',
      'billing',
      'tax invoice',
      'gst invoice',
      'bill banana',
      'invoice kaise',
      'इनवॉइस',
      'बिल बना',
    ],
    href: '/invoices',
    hrefLabel: 'Invoices',
    permission: 'finance:view',
    steps: [
      'Preferred: open a Sales Order → action Convert / Create Invoice (keeps lines linked).',
      'Or open Finance → Invoices and create from there if your role allows.',
      'Confirm customer, lines, GST amounts from the source document — do not invent tax.',
      'Issue the invoice, then allocate payments when money is received.',
    ],
    tips: ['Ask “show outstanding invoices” anytime for live balances.'],
  },
  {
    id: 'create-purchase-order',
    title: 'Create a purchase order',
    keywords: ['purchase order', 'create po', 'new po', 'purchase', 'buy material'],
    href: '/purchase',
    hrefLabel: 'Purchase',
    permission: 'purchase:view',
    steps: [
      'Typical flow: Purchase Requisition → RFQ → Vendor Quote → Purchase Order.',
      'Open Purchase module from the menu.',
      'Select vendor, add materials/qty, and save/send the PO for approval if required.',
      'After approval: receive goods with GRN, then QC as configured.',
    ],
    tips: ['AI will not create or approve a PO for you — it only guides.'],
  },
  {
    id: 'create-production-order',
    title: 'Create a production / manufacturing order',
    keywords: ['production order', 'manufacturing order', 'mo ', 'create production', 'work order production'],
    href: '/production',
    hrefLabel: 'Production',
    permission: 'production:view',
    steps: [
      'From a Sales Order, use Create Manufacturing Order when the SO is confirmed.',
      'Or open Production module and create/issue materials per BOM.',
      'Issue materials, run QC, then dispatch/challan when finished.',
    ],
  },
  {
    id: 'rental-return',
    title: 'Return rental equipment',
    keywords: ['rental return', 'return equipment', 'return machine', 'rental overdue'],
    href: '/rentals',
    hrefLabel: 'Rentals',
    permission: 'rental:view',
    steps: [
      'Open Rentals / Equipment and find the active booking.',
      'Complete return / handover and settlement steps on the booking.',
      'Check overdue returns with “show overdue rental returns” in chat.',
    ],
  },
  {
    id: 'service-job-card',
    title: 'Create a service job card',
    keywords: ['job card', 'service ticket', 'service request', 'create service', 'breakdown'],
    href: '/service-requests',
    hrefLabel: 'Service Requests',
    permission: 'service:view',
    steps: [
      'Open Service → Service Requests (or create from a Ticket).',
      'Enter customer, equipment/site, problem description, and priority.',
      'Triage/assign engineer, then create Job Card from the request.',
      'Complete report and raise service invoice when work is done.',
    ],
  },
  {
    id: 'record-payment',
    title: 'Record a customer payment',
    keywords: ['payment', 'record payment', 'allocate payment', 'receipt'],
    href: '/invoices',
    hrefLabel: 'Invoices / Payments',
    permission: 'finance:view',
    steps: [
      'Open the Invoice that was paid.',
      'Use payment / allocation action to enter amount, method, and reference.',
      'Allocate against the invoice — balances update from live invoice paid amounts.',
    ],
  },
  {
    id: 'convert-quotation-so',
    title: 'Convert quotation to sales order',
    keywords: ['convert quotation', 'quotation to sales', 'quote to so', 'convert to sales order'],
    href: '/quotations',
    hrefLabel: 'Quotations',
    permission: 'quotations:view',
    steps: [
      'Open the approved Quotation.',
      'Use Convert → Sales Order (lines and customer copy over).',
      'Review prices/qty on the new SO, then save.',
    ],
  },
  {
    id: 'gst-india',
    title: 'GST in Sumesh Petroleum ERP (India)',
    keywords: [
      'gst',
      'gstin',
      'cgst',
      'sgst',
      'igst',
      'tax',
      'e-invoice',
      'einvoice',
      'eway',
      'e-way',
      'जीएसटी',
    ],
    href: '/invoices',
    hrefLabel: 'Invoices',
    permission: 'finance:view',
    steps: [
      'Sumesh ERP is built for India: amounts show in ₹; customer GSTIN is stored on the customer master.',
      'On quotations, sales orders, and invoices, GST rate fields calculate tax from line values — never invent GST; use what the form shows.',
      'CGST/SGST vs IGST follows your document/customer state setup; verify on the invoice before issue.',
      'E-invoice / e-way fields exist on invoices for when your GSP is connected — fill only real IRN/e-way values.',
      'For customer GSTIN or outstanding tax invoices, ask “insights for <customer>” or “show outstanding invoices”.',
    ],
    tips: [
      'AI never invents GSTIN, tax %, or invoice totals — only live ERP figures.',
      'Correct GSTIN on Customers first so documents pick it up.',
    ],
  },
  {
    id: 'software-tour',
    title: 'How to use Sumesh Petroleum ERP (full software tour)',
    keywords: [
      'software',
      'use software',
      'use the software',
      'how to use',
      'teach me',
      'sikhvado',
      'sikhavo',
      'sikhavado',
      'sikhao',
      'kevi rite',
      'kevireete',
      'use karu',
      'use karvanu',
      'software kevi',
      'erp use',
      'system kaise',
      'whole software',
      'full software',
      'start using',
      'getting started',
      'tour',
      'orientation',
    ],
    href: '/workspace',
    hrefLabel: 'Workspace',
    steps: [
      'Login with your company email. Left menu has all modules (CRM, Sales, Purchase, Production, Rental, Service, Finance, HR).',
      'Top search ⌘K / Ctrl+K finds any screen or record quickly.',
      'Typical sales flow: Customers → Leads → Quotation → Sales Order → Invoice → Payment.',
      'Purchase flow: Requisition → RFQ → PO → GRN → QC.',
      'Service: Service Requests → Job Card → report / service invoice.',
      'Rental: Equipment → Booking → dispatch/return → settlement.',
      'Ask this AI anytime in English / Hindi / Gujarati: “sales order kaise banaye?”, “Vadodara ke customers”, “insights for GPTL”.',
      'How-to answers stay in chat. When ready say “open sales order” (or tap Open) to jump to the form.',
      'AI never invents ₹/GST/stock and never approves documents for you.',
    ],
    tips: [
      'Help Centre: /help · AI Settings (admin): /settings/ai',
      'Next ask one topic, e.g. “quotation kaise banavu?” or “invoice kevi rite banavu?”',
    ],
  },
  {
    id: 'ai-voice-help',
    title: 'Use this AI assistant (India)',
    keywords: [
      'beginner',
      'how to use ai',
      'what can you do',
      'personal ai',
      'i am new',
      "i'm new",
      'im beginner',
      "i'm beginner",
      'madad',
      'madat',
      'mane madad',
      'hindi mein',
      'gujarati ma',
      'gujararti',
      'भारत',
      'india ai',
    ],
    href: '/help',
    hrefLabel: 'Help Centre',
    steps: [
      'I am your personal Sumesh Petroleum ERP AI for India — English, Hindi, or Gujarati (incl. Romanized).',
      'Tap the sparkles button. Use mic (en-IN / hi-IN / gu-IN) or type freely.',
      'Data: “Vadodara ke customers”, “insights for GPTL”, “outstanding invoices”.',
      'How-to: “sales order kaise banaye?”, “quotation kevi rite banavu?”.',
      'Screens open only when you say “open …” or tap Open — guides stay in chat first.',
      'Guide tab + Help Centre /help + global search ⌘K.',
    ],
  },
];

export function matchProductGuide(message: string): ProductGuide | null {
  const q = message.toLowerCase();
  let best: { guide: ProductGuide; score: number } | null = null;
  for (const guide of PRODUCT_GUIDES) {
    // Meta “how to use AI” only wins when nothing task-specific matched
    if (guide.id === 'ai-voice-help') continue;
    let score = 0;
    for (const kw of guide.keywords) {
      if (q.includes(kw.toLowerCase())) score += kw.length * 2;
    }
    if (score > 0 && /how (do i|to)|create|make|generate|steps|explain|tell me/.test(q)) {
      score += 30;
    }
    // Extra boost when create/make + module noun both present
    if (score > 0 && /create|make|generate|new/.test(q)) score += 15;
    if (score > 0 && (!best || score > best.score)) best = { guide, score };
  }
  if (best) return best.guide;

  // Fallback: beginner / what can you do
  const meta = PRODUCT_GUIDES.find((g) => g.id === 'ai-voice-help');
  if (meta && meta.keywords.some((kw) => q.includes(kw.toLowerCase()))) return meta;
  return null;
}

export function isHowToQuestion(message: string): boolean {
  const q = message.toLowerCase();
  if (isIndiaHowTo(message)) return true;
  // Avoid matching chatty “what can you help me with?” as a how-to command
  if (/\bwhat can you help\b|\bhelp me with\b/i.test(q) && !/\b(create|banaye|kaise|kevi|use software)\b/i.test(q)) {
    return false;
  }
  return /how (do i|to|can i)|beginner|i('m| am) new|im beginner|help me (create|make|use|open)|explain how|steps to|guide me|teach me|create a |make a |generate a |what is the (way|process)|kaise banaye|banana hai|use (the )?software|software (kevi|kaise)|sikhvado|sikhavo/.test(
    q,
  );
}

/** Deterministic employee-facing guide text — never model chain-of-thought. */
export function formatGuideReply(
  locale: 'en' | 'hi' | 'gu',
  guide: {
    title: string;
    steps: string[];
    tips?: string[];
    hrefLabel?: string;
  },
): string {
  const steps = guide.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  const tips = (guide.tips || []).map((t) => `• ${t}`).join('\n');
  const openHintEn =
    'Steps stay in this chat. When ready, say “open this screen” or tap Open — I will not jump until you ask.';

  if (locale === 'gu') {
    return [
      `સુમેશ પેટ્રોલિયમ ERP — ${guide.title}`,
      '',
      'આ સૉફ્ટવેર કેવી રીતે વાપરવું (સરળ પગલાં):',
      steps,
      tips ? `\nટિપ્સ:\n${tips}` : '',
      '',
      'મેનૂ / પાથના નામ અંગ્રેજીમાં જ રહેશે જેમ એપમાં દેખાય છે.',
      openHintEn,
      guide.hrefLabel ? `જ્યારે તૈયાર હો ત્યારે Open → ${guide.hrefLabel}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (locale === 'hi') {
    return [
      `सुमेश पेट्रोलियम ERP — ${guide.title}`,
      '',
      'सॉफ़्टवेयर कैसे उपयोग करें (आसान कदम):',
      steps,
      tips ? `\nटिप्स:\n${tips}` : '',
      '',
      'मेनू / पाथ नाम ऐप जैसे अंग्रेज़ी में रहेंगे।',
      openHintEn,
      guide.hrefLabel ? `जब तैयार हों तब Open → ${guide.hrefLabel}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Sumesh Petroleum ERP — ${guide.title}`,
    '',
    steps,
    tips ? `\nTips:\n${tips}` : '',
    '',
    openHintEn,
    guide.hrefLabel ? `When ready: Open → ${guide.hrefLabel}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

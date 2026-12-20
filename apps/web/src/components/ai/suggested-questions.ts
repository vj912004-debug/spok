/** Page-aware suggested prompts for Sumesh AI Assistant (guides only; never auto-posts). */

export function suggestedQuestions(pathname: string, locale: 'en' | 'hi' | 'gu' = 'en'): string[] {
  const path = pathname.toLowerCase();

  const en: Record<string, string[]> = {
    products: [
      'Help me fill this product form',
      'Explain these product fields',
      'Find similar products in the catalogue',
      'Check for missing product information',
      'Explain this product page in Gujarati',
    ],
    bom: [
      'Explain how BOM revisions work',
      'What is wastage percentage?',
      'How do I add raw material lines?',
      'Find similar BOMs for this product',
    ],
    production: [
      'Show today\'s production orders',
      'Explain material shortage on a production order',
      'What should I do after QC fail?',
      'How do I start the operator screen?',
    ],
    purchase: [
      'Show purchase orders pending approval',
      'Explain GRN quantity rules',
      'Summarize open requisitions',
    ],
    inventory: [
      'Find products with low stock',
      'How do I transfer stock between warehouses?',
      'Explain reorder level',
    ],
    rentals: [
      'Find available rental equipment for next week',
      'Show equipment returning tomorrow',
      'How do I create a rental booking?',
    ],
    equipment: [
      'Compare equipment specifications',
      'Find equipment requiring maintenance',
      'Explain availability status meanings',
    ],
    'service-requests': [
      'How do I create a service job card?',
      'Summarize open service requests',
      'Draft a customer complaint summary',
    ],
    'job-cards': [
      'Help me fill labour and parts on this job card',
      'Draft a service completion report',
      'Explain customer sign-off',
    ],
    customers: [
      'Insights for GPTL',
      'List customers in Vadodara',
      'Show outstanding invoices for this customer',
      'How do I create a customer?',
    ],
    leads: [
      'Draft a follow-up message for this lead',
      'Summarize lead requirements',
    ],
    quotations: [
      'Generate a professional quotation description',
      'Show pending quotations',
    ],
    invoices: [
      'Show customers with outstanding payments',
      'Draft a payment reminder',
      'Explain GST on this invoice',
    ],
    accounting: [
      'Explain chart of accounts types',
      'How do I post a balanced journal?',
      'What does this ledger code mean?',
    ],
    hr: [
      'How do I add a new employee?',
      'Explain leave approval steps',
      'Summarize attendance for today',
    ],
    workspace: [
      'What should I work on today?',
      'Show my pending approvals',
      'How do I restore a saved draft?',
    ],
    help: [
      'How do I create a purchase order?',
      'How do I generate an invoice?',
      'Why am I getting a validation error?',
    ],
    default: [
      'What can you help me with?',
      'Sales order kaise banaye?',
      'Insights for GPTL',
      'Why use quotation before sales order?',
      'Vadodara ke customers dikhao',
    ],
  };

  const hiDefault = [
    'इस पेज पर आप मेरी कैसे मदद कर सकते हैं?',
    'इस स्क्रीन को हिंदी में समझाएँ',
    'मुझे आज क्या करना चाहिए?',
  ];
  const guDefault = [
    'આ પેજ પર તમે મારી કેવી મદદ કરી શકો?',
    'આ સ્ક્રીન ગુજરાતીમાં સમજાવો',
    'મારે હવે શું કરવું જોઈએ?',
  ];

  if (locale === 'hi') return hiDefault.concat(en.default.slice(0, 2));
  if (locale === 'gu') return guDefault.concat(en.default.slice(0, 2));

  for (const key of Object.keys(en)) {
    if (key !== 'default' && path.includes(`/${key}`)) return en[key];
  }
  return en.default;
}

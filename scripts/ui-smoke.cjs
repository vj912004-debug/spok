#!/usr/bin/env node
/**
 * UI smoke test: signs in, opens the main screens and fails on any page error, console error or blank page.
 * Needs the API and web running and the seed loaded, plus Playwright:
 *   npm i -D playwright && npx playwright install chromium     (once)
 *   node scripts/ui-smoke.cjs http://127.0.0.1:3000 [screenshot-dir]
 */
const { chromium } = require('playwright');

const WEB = (process.argv[2] || 'http://127.0.0.1:3000').replace(/\/$/, '');
const SHOTS = process.argv[3] || '';
const PAGES = [
  ['/dashboard', /Dashboard/i],
  ['/crm/leads', /Lead/i],
  ['/sales/quotations', /Quotation/i],
  ['/sales/sales-orders', /Sales order/i],
  ['/billing/invoices', /Tax invoice/i],
  ['/purchase/purchase-orders', /Purchase order/i],
  ['/stores/stock', /Stock/i],
  ['/rental/billing', /Rent/i],
  ['/service/tickets', /Service ticket/i],
  ['/finance/ageing', /Ageing|Receivable/i],
  ['/statutory/gst', /GST/i],
  ['/hr/attendance', /Attendance/i],
  ['/notifications', /Notifications/i],
  ['/assistant', /Assistant/i],
  ['/settings/series', /Number series/i],
  ['/settings/import', /Data import/i],
  ['/masters/customers', /Customer/i],
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const problems = [];
  let where = 'login';
  page.on('pageerror', (e) => problems.push(`${where}: page error: ${e.message}`));
  page.on('console', (m) => {
    // the browser logs refused API calls (4xx) as console errors; those are business answers, not crashes
    if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) problems.push(`${where}: console: ${m.text()}`);
  });
  await page.goto(`${WEB}/login`);
  await page.fill('input[type=email]', 'admin@sumeshpetroleum.com');
  await page.fill('input[type=password]', 'Admin@123');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/dashboard', { timeout: 20000 }).catch(() => problems.push('login: did not reach the dashboard'));

  for (const [path, expect] of PAGES) {
    where = path;
    const res = await page.goto(WEB + path, { waitUntil: 'networkidle' }).catch((e) => problems.push(`${path}: ${e.message}`));
    if (res && res.status() >= 400) problems.push(`${path}: HTTP ${res.status()}`);
    const text = await page.locator('main, body').first().innerText().catch(() => '');
    if (!expect.test(text)) problems.push(`${path}: expected text ${expect} not found`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${path.replace(/\W+/g, '_')}.png` });
    console.log(`${expect.test(text) ? 'ok  ' : 'FAIL'} ${path}`);
  }

  where = 'keyboard';
  await page.goto(`${WEB}/dashboard`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Control+k');
  const search = await page.locator('input[placeholder*="document no" i]').first().isVisible().catch(() => false);
  if (!search) problems.push('Ctrl+K did not open search');
  console.log(`${search ? 'ok  ' : 'FAIL'} Ctrl+K search`);

  await browser.close();
  if (problems.length) { console.log('\nFAILED:\n  ' + problems.join('\n  ')); process.exit(1); }
  console.log('\nALL PASSED');
})();

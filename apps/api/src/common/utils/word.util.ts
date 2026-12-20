/** Simple Word-compatible HTML (.doc) — opens in Microsoft Word / LibreOffice. */

export type SimpleDocOpts = {
  title: string;
  subtitle?: string;
  lines: Array<[string, string]>;
  table?: { headers: string[]; rows: string[][] };
  footer?: string;
};

function esc(s: string) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildSimpleWordDoc(opts: SimpleDocOpts): Buffer {
  const metaRows = opts.lines
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#5b677a">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`)
    .join('');

  let tableHtml = '';
  if (opts.table?.rows.length) {
    const head = opts.table.headers
      .map((h) => `<th style="text-align:left;border-bottom:1px solid #d7dee8;padding:6px 8px;font-size:11px;color:#5b677a">${esc(h)}</th>`)
      .join('');
    const body = opts.table.rows
      .map(
        (row) =>
          `<tr>${row.map((c) => `<td style="padding:6px 8px;border-bottom:1px solid #eef2f7;font-size:12px">${esc(c)}</td>`).join('')}</tr>`,
      )
      .join('');
    tableHtml = `<table style="width:100%;border-collapse:collapse;margin-top:16px"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${esc(opts.title)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->
<style>
  body { font-family: Calibri, Arial, sans-serif; color: #1a2332; font-size: 12pt; }
  h1 { color: #123a6d; font-size: 18pt; margin: 0 0 4px; }
  .sub { color: #5b677a; font-size: 10pt; margin-bottom: 16px; }
  .foot { color: #5b677a; font-size: 9pt; margin-top: 28px; }
</style>
</head>
<body>
  <h1>Sumesh Petroleum Pvt. Ltd.</h1>
  <div class="sub">Vadodara, Gujarat, India</div>
  <h2 style="color:#1a2332;font-size:14pt;margin:0 0 4px">${esc(opts.title)}</h2>
  ${opts.subtitle ? `<div class="sub">${esc(opts.subtitle)}</div>` : ''}
  <table>${metaRows}</table>
  ${tableHtml}
  ${opts.footer ? `<p class="foot">${esc(opts.footer)}</p>` : ''}
</body>
</html>`;

  return Buffer.from(html, 'utf8');
}

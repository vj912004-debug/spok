import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';

export type ExcelColumn<T> = { header: string; key: string; width?: number; value: (row: T) => unknown };

/** Excel export for every list, and reading uploaded sheets for imports. */
@Injectable()
export class ExcelService {
  async workbook<T>(sheet: string, columns: ExcelColumn<T>[], rows: T[]): Promise<Buffer> {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Sumesh ERP';
    const ws = wb.addWorksheet(sheet.slice(0, 31));
    ws.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width ?? Math.max(12, c.header.length + 2) }));
    ws.getRow(1).font = { bold: true };
    ws.views = [{ state: 'frozen', ySplit: 1 }];
    for (const r of rows) {
      const rec: Record<string, unknown> = {};
      for (const c of columns) {
        const v = c.value(r);
        rec[c.key] = v === null || v === undefined ? '' : typeof v === 'object' && 'toFixed' in (v as object) ? Number((v as { toString(): string }).toString()) : v;
      }
      ws.addRow(rec);
    }
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  /** First sheet as rows keyed by header text (trimmed). Max 5,000 rows. */
  async readRows(buffer: Buffer): Promise<Record<string, string>[]> {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const headers: string[] = [];
    ws.getRow(1).eachCell((cell, col) => { headers[col] = String(cell.text ?? '').trim(); });
    const rows: Record<string, string>[] = [];
    ws.eachRow((row, n) => {
      if (n === 1 || rows.length >= 5000) return;
      const rec: Record<string, string> = {};
      let any = false;
      row.eachCell({ includeEmpty: false }, (cell, col) => {
        const h = headers[col];
        if (!h) return;
        const t = String(cell.text ?? '').trim();
        if (t) any = true;
        rec[h] = t;
      });
      if (any) rows.push(rec);
    });
    return rows;
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { createHash, randomInt } from 'crypto';
import { BusinessError } from '../../core/business-error.js';

export type IrnResponse = { irn: string; ackNo: string; ackDate: Date; signedQr: string; raw?: unknown };
export type EwbResponse = { ewbNo: string; ewbDate: Date; validUpto: Date; raw?: unknown };

/**
 * Gateway to the Invoice Registration Portal and e-way bill system.
 *
 * EINVOICE_MODE=sandbox (default): nothing leaves the server. The IRN is computed exactly as the
 * IRP does (SHA-256 of seller GSTIN + FY + document type + number); the acknowledgement, QR and
 * e-way bill numbers are generated locally and marked SANDBOX. Use it for training and testing.
 *
 * EINVOICE_MODE=gsp: posts the NIC JSON to the GSP named in EINVOICE_GSP_URL with the credentials
 * in EINVOICE_CLIENT_ID / EINVOICE_CLIENT_SECRET / EINVOICE_USERNAME / EINVOICE_PASSWORD / EINVOICE_GSTIN.
 * GSPs differ in authentication (token call, encryption): adapt `gspCall` to the chosen GSP's
 * documentation before going live. Credentials are read from the environment only.
 */
@Injectable()
export class EinvoiceGateway {
  private readonly log = new Logger('Einvoice');

  get mode(): 'sandbox' | 'gsp' {
    return (process.env.EINVOICE_MODE ?? 'sandbox').toLowerCase() === 'gsp' ? 'gsp' : 'sandbox';
  }

  async generateIrn(payload: Record<string, unknown>, meta: { sellerGstin: string; fy: string; typ: string; docNo: string; buyerGstin: string; docDate: string; total: string; itemCount: number; mainHsn: string }): Promise<IrnResponse> {
    if (this.mode === 'gsp') {
      const r = await this.gspCall('/eicore/v1.03/Invoice', payload) as { Irn?: string; AckNo?: string | number; AckDt?: string; SignedQRCode?: string };
      if (!r.Irn) throw new BusinessError('The IRP did not return an IRN.');
      return { irn: r.Irn, ackNo: String(r.AckNo ?? ''), ackDate: r.AckDt ? new Date(r.AckDt.replace(' ', 'T') + '+05:30') : new Date(), signedQr: r.SignedQRCode ?? '', raw: r };
    }
    const fy = `20${meta.fy.slice(0, 2)}-${meta.fy.slice(3)}`;
    const irn = createHash('sha256').update(`${meta.sellerGstin}${fy}${meta.typ}${meta.docNo}`.toUpperCase()).digest('hex');
    const ackDate = new Date();
    const ackNo = `${String(ackDate.getUTCFullYear()).slice(2)}${String(Date.now()).slice(-8)}${randomInt(10000, 99999)}`;
    // the IRP's signed QR is a JWT; the sandbox one carries the same claims, signed "SANDBOX"
    const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const claims = { data: JSON.stringify({ SellerGstin: meta.sellerGstin, BuyerGstin: meta.buyerGstin, DocNo: meta.docNo, DocTyp: meta.typ, DocDt: meta.docDate, TotInvVal: Number(meta.total), ItemCnt: meta.itemCount, MainHsnCode: meta.mainHsn, Irn: irn, IrnDt: ackDate.toISOString() }), iss: 'SANDBOX' };
    const signedQr = `${b64({ alg: 'none', typ: 'JWT', env: 'SANDBOX' })}.${b64(claims)}.SANDBOX`;
    this.log.log(`sandbox IRN for ${meta.docNo}`);
    return { irn, ackNo, ackDate, signedQr };
  }

  async cancelIrn(irn: string, reasonCode: string, remark: string): Promise<void> {
    if (this.mode === 'gsp') { await this.gspCall('/eicore/v1.03/Invoice/Cancel', { Irn: irn, CnlRsn: reasonCode, CnlRem: remark }); return; }
  }

  async generateEwb(p: { irn?: string | null; distanceKm: number; vehicleNo: string; transporterId?: string | null; validUpto: Date; payload?: Record<string, unknown> }): Promise<EwbResponse> {
    if (this.mode === 'gsp') {
      const r = await this.gspCall('/eiewb/v1.03/ewaybill', { Irn: p.irn, Distance: p.distanceKm, TransMode: '1', VehNo: p.vehicleNo, VehType: 'R', TransId: p.transporterId ?? undefined }) as { EwbNo?: string | number; EwbDt?: string; EwbValidTill?: string };
      if (!r.EwbNo) throw new BusinessError('The e-way bill system did not return a number.');
      return { ewbNo: String(r.EwbNo), ewbDate: new Date(), validUpto: r.EwbValidTill ? new Date(r.EwbValidTill.replace(' ', 'T') + '+05:30') : p.validUpto, raw: r };
    }
    return { ewbNo: `${randomInt(1, 9)}${String(Date.now()).slice(-11)}`, ewbDate: new Date(), validUpto: p.validUpto };
  }

  private async gspCall(path: string, body: unknown): Promise<unknown> {
    const url = process.env.EINVOICE_GSP_URL;
    const need = ['EINVOICE_GSP_URL', 'EINVOICE_CLIENT_ID', 'EINVOICE_CLIENT_SECRET', 'EINVOICE_USERNAME', 'EINVOICE_PASSWORD', 'EINVOICE_GSTIN'].filter((k) => !process.env[k]);
    if (need.length) throw new BusinessError(`E-invoice is set to GSP mode but ${need.join(', ')} ${need.length > 1 ? 'are' : 'is'} not configured on the server.`);
    const res = await fetch(`${url!.replace(/\/$/, '')}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', client_id: process.env.EINVOICE_CLIENT_ID!, client_secret: process.env.EINVOICE_CLIENT_SECRET!,
        user_name: process.env.EINVOICE_USERNAME!, password: process.env.EINVOICE_PASSWORD!, gstin: process.env.EINVOICE_GSTIN!,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    }).catch((e: Error) => { throw new BusinessError(`Could not reach the GSP: ${e.message}`); });
    const json = (await res.json().catch(() => ({}))) as { Status?: number | string; ErrorDetails?: { ErrorMessage?: string }[]; Data?: unknown; data?: unknown };
    if (!res.ok || String(json.Status ?? '1') === '0') {
      const msg = json.ErrorDetails?.map((e) => e.ErrorMessage).filter(Boolean).join('; ') || `HTTP ${res.status}`;
      throw new BusinessError(`The IRP refused the request: ${msg}`);
    }
    const data = json.Data ?? json.data ?? json;
    return typeof data === 'string' ? JSON.parse(data) : data;
  }
}

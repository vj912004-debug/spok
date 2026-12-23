import { Injectable } from '@nestjs/common';
import { GST_STATES, validateGstin } from '@sumesh/domain';
import { PrismaService } from '../prisma/prisma.service.js';
import { IntegrationConfigService } from '../core/integration-config.service.js';

export interface GstinLookupResult {
  valid: boolean;
  gstin?: string;
  pan?: string;
  stateCode?: string;
  stateName?: string;
  source?: 'gsp' | 'gstincheck' | 'gstinapi' | 'appyflow' | 'custom' | 'local' | 'derived';
  legalName?: string;
  tradeName?: string;
  companyName?: string;
  status?: string;
  taxpayerType?: string;
  constitution?: string;
  registrationDate?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  liveConfigured?: boolean;
  liveError?: string;
  note?: string;
  error?: string;
}

const PAN_ENTITY_TYPES: Record<string, string> = {
  C: 'Company',
  P: 'Proprietorship / Individual',
  F: 'Partnership / LLP',
  H: 'Hindu Undivided Family (HUF)',
  A: 'Association of Persons (AOP)',
  B: 'Body of Individuals (BOI)',
  T: 'Trust',
  G: 'Government',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
};

function str(v: unknown): string {
  return v === null || v === undefined ? '' : String(v).trim();
}

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function joinUnique(parts: string[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const clean = p.replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out.join(', ');
}

function normalizeProviderPayload(
  raw: unknown,
  gstin: string,
  stateName: string,
  fallbackConstitution: string,
): Partial<GstinLookupResult> | null {
  const root = asObj(raw);
  if (!root) return null;

  // Unwrap common envelope keys: taxpayerInfo, data, result
  const info = asObj(root.taxpayerInfo) ?? asObj(root.data) ?? asObj(root.result) ?? root;
  const legalName = str(info.lgnm ?? info.LegalName ?? info.legalName ?? info.legal_name ?? info.name);
  const tradeName = str(info.tradeNam ?? info.TradeName ?? info.tradeName ?? info.trade_name);
  if (!legalName && !tradeName) return null;

  const pradr = asObj(info.pradr);
  const addrObj = asObj(pradr?.addr) ?? asObj(info.addr) ?? asObj(info.address);
  let address = '';
  let city = '';
  let state = stateName;
  let pincode = '';

  if (addrObj) {
    address = joinUnique([
      str(addrObj.bno ?? addrObj.doorNo),
      str(addrObj.flno ?? addrObj.floorNo),
      str(addrObj.bnm ?? addrObj.buildingName),
      str(addrObj.st ?? addrObj.street),
      str(addrObj.loc ?? addrObj.locality),
    ]);
    city = str(addrObj.dst ?? addrObj.city ?? addrObj.loc);
    state = str(addrObj.stcd ?? addrObj.state) || stateName;
    pincode = str(addrObj.pncd ?? addrObj.pincode);
  } else {
    address = joinUnique([
      str(info.AddrBno),
      str(info.AddrFlno),
      str(info.AddrBnm),
      str(info.AddrSt),
      str(info.AddrLoc),
    ]) || str(info.address ?? info.fullAddress ?? pradr?.adr);
    city = str(info.city ?? info.AddrLoc ?? info.dst);
    const sc = str(info.StateCode);
    state = (sc && GST_STATES[sc]) || str(info.state) || stateName;
    pincode = str(info.AddrPncd ?? info.pincode ?? info.pncd);
  }

  return {
    legalName: legalName || tradeName,
    tradeName: tradeName || legalName,
    companyName: tradeName || legalName,
    status: str(info.sts ?? info.Status ?? info.status),
    taxpayerType: str(info.dty ?? info.TxpType ?? info.taxpayerType ?? info.taxpayer_type),
    constitution: str(info.ctb ?? info.constitution ?? info.constitution_of_business) || fallbackConstitution,
    registrationDate: str(info.rgdt ?? info.DtReg ?? info.registrationDate ?? info.registration_date),
    address,
    city,
    state,
    pincode,
  };
}

@Injectable()
export class GstinLookupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: IntegrationConfigService,
  ) {}

  async lookup(raw: string): Promise<GstinLookupResult> {
    const check = validateGstin(raw);
    if (!check.valid) return { valid: false, error: check.error };

    const gstin = raw.trim().toUpperCase();
    const pan = gstin.slice(2, 12);
    const stateCode = gstin.slice(0, 2);
    const stateName = GST_STATES[stateCode] ?? '';
    const constitution = PAN_ENTITY_TYPES[pan[3] ?? ''] ?? '';

    const base: GstinLookupResult = {
      valid: true,
      gstin,
      pan,
      stateCode,
      stateName,
      state: stateName,
      constitution,
    };

    const cfg = await this.config.getGstConfig();
    let provider = cfg.provider;
    if (provider === 'auto') {
      if (cfg.apiKey && cfg.apiUrl) provider = 'custom';
      else if (cfg.apiKey) provider = 'gstincheck';
      else if ((process.env.EINVOICE_MODE ?? '').toLowerCase() === 'gsp' && process.env.EINVOICE_GSP_URL) provider = 'gsp';
      else provider = 'local';
    }

    const liveConfigured = provider !== 'local';
    let liveError: string | undefined;

    if (provider !== 'local') {
      try {
        const live = await this.fetchFromProvider(provider, gstin, cfg.apiUrl, cfg.apiKey, stateName, constitution);
        if (live) {
          return {
            ...base,
            ...live,
            source: provider,
            liveConfigured: true,
          };
        }
        liveError = 'Provider returned no taxpayer details for this GSTIN.';
      } catch (e) {
        liveError = (e as Error).message.slice(0, 250);
      }
    }

    // Fallback to local ERP masters (Customer / Vendor / Company)
    const local = await this.lookupLocal(gstin, stateName, constitution);
    if (local) {
      return {
        ...base,
        ...local,
        source: 'local',
        liveConfigured,
        liveError,
      };
    }

    return {
      ...base,
      source: 'derived',
      liveConfigured,
      liveError,
      note: liveConfigured
        ? liveError
        : 'Derived PAN, state, and entity type from GSTIN. Connect a GSTIN lookup provider in Integrations for live portal details.',
    };
  }

  private async lookupLocal(gstin: string, stateName: string, constitution: string): Promise<Partial<GstinLookupResult> | null> {
    const [cust, vend, comp] = await Promise.all([
      this.prisma.customer.findFirst({
        where: { gstin },
        select: { companyName: true, tradeName: true, billingAddress: true, billingCity: true, billingState: true, billingPincode: true },
      }),
      this.prisma.vendor.findFirst({
        where: { gstin },
        select: { companyName: true, address: true, city: true, state: true, pincode: true },
      }),
      this.prisma.company.findFirst({
        where: { gstin },
        select: { legalName: true, tradeName: true, addressLine1: true, addressLine2: true, city: true, stateName: true, pincode: true },
      }),
    ]);

    if (comp) {
      return {
        legalName: comp.legalName,
        tradeName: comp.tradeName ?? comp.legalName,
        companyName: comp.tradeName ?? comp.legalName,
        constitution,
        address: [comp.addressLine1, comp.addressLine2].filter(Boolean).join(', '),
        city: comp.city,
        state: comp.stateName || stateName,
        pincode: comp.pincode,
        status: 'Active (ERP Company)',
      };
    }
    if (cust) {
      return {
        legalName: cust.companyName,
        tradeName: cust.tradeName ?? cust.companyName,
        companyName: cust.tradeName ?? cust.companyName,
        constitution,
        address: cust.billingAddress ?? '',
        city: cust.billingCity ?? '',
        state: cust.billingState ?? stateName,
        pincode: cust.billingPincode ?? '',
        status: 'Saved in ERP Customers',
      };
    }
    if (vend) {
      return {
        legalName: vend.companyName,
        tradeName: vend.companyName,
        companyName: vend.companyName,
        constitution,
        address: vend.address ?? '',
        city: vend.city ?? '',
        state: vend.state ?? stateName,
        pincode: vend.pincode ?? '',
        status: 'Saved in ERP Vendors',
      };
    }
    return null;
  }

  private async fetchFromProvider(
    provider: 'gsp' | 'gstincheck' | 'gstinapi' | 'appyflow' | 'custom',
    gstin: string,
    apiUrl: string,
    apiKey: string,
    stateName: string,
    constitution: string,
  ): Promise<Partial<GstinLookupResult> | null> {
    let url = '';
    const headers: Record<string, string> = { Accept: 'application/json' };

    if (provider === 'gstincheck') {
      if (!apiKey) throw new Error('GSTINCheck API key is not configured.');
      url = `https://sheet.gstincheck.co.in/check/${encodeURIComponent(apiKey)}/${gstin}`;
    } else if (provider === 'gstinapi') {
      if (!apiKey) throw new Error('GSTINAPI key is not configured.');
      url = `https://www.gstinapi.in/v1/gstin/${gstin}`;
      headers['x-api-key'] = apiKey;
    } else if (provider === 'appyflow') {
      if (!apiKey) throw new Error('AppyFlow key_secret is not configured.');
      url = `https://appyflow.in/api/verifyGST?gstNo=${gstin}&key_secret=${encodeURIComponent(apiKey)}`;
    } else if (provider === 'gsp') {
      const base = (apiUrl || process.env.EINVOICE_GSP_URL || '').replace(/\/$/, '');
      if (!base) throw new Error('GSP URL is not configured.');
      url = `${base}/eicore/v1.03/Master/gstin/${gstin}`;
      if (process.env.EINVOICE_CLIENT_ID) headers['client_id'] = process.env.EINVOICE_CLIENT_ID;
      if (process.env.EINVOICE_CLIENT_SECRET) headers['client_secret'] = process.env.EINVOICE_CLIENT_SECRET;
      if (process.env.EINVOICE_USERNAME) headers['user_name'] = process.env.EINVOICE_USERNAME;
      if (process.env.EINVOICE_PASSWORD) headers['password'] = process.env.EINVOICE_PASSWORD;
      if (process.env.EINVOICE_GSTIN) headers['gstin'] = process.env.EINVOICE_GSTIN;
      if (apiKey && !headers['client_id']) headers['x-api-key'] = apiKey;
    } else {
      if (!apiUrl) throw new Error('Custom GSTIN lookup URL is not configured.');
      const usedKeyInUrl = apiUrl.includes('{apiKey}');
      url = apiUrl.includes('{gstin}')
        ? apiUrl.replace(/\{gstin\}/g, gstin).replace(/\{apiKey\}/g, encodeURIComponent(apiKey))
        : `${apiUrl.replace(/\/$/, '')}/${gstin}`;
      if (apiKey && !usedKeyInUrl) headers['x-api-key'] = apiKey;
    }

    const res = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok || !json) {
      const errMsg = str(json?.message ?? json?.error ?? `HTTP ${res.status}`);
      throw new Error(errMsg || `Lookup failed (${res.status})`);
    }
    if (json.flag === false || json.error === true) {
      throw new Error(str(json.message ?? json.errorMessage ?? 'GSTIN lookup failed'));
    }
    return normalizeProviderPayload(json, gstin, stateName, constitution);
  }
}

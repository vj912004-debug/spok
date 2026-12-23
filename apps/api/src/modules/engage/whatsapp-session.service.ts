import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type Chat,
  type Contact,
  type SignalKeyStore,
  type UserFacingSocketConfig,
  type WASocket,
} from '@whiskeysockets/baileys';

type BaileysLogger = NonNullable<UserFacingSocketConfig['logger']>;

const require = createRequire(import.meta.url);
const QR = require('qrcode') as { toDataURL: (text: string, opts?: object) => Promise<string> };

export type WaSessionState = 'disconnected' | 'connecting' | 'qr' | 'connected';

export type WaContact = {
  phone: string;
  name: string;
  jid: string;
  lastChatAt?: number;
};

export type WaSessionStatus = {
  state: WaSessionState;
  connected: boolean;
  qrDataUrl: string | null;
  phone: string | null;
  name: string | null;
  error: string | null;
  updatedAt: number;
};

const silentLogger: BaileysLogger = {
  level: 'silent',
  child: () => silentLogger,
  trace: () => undefined,
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

/**
 * Manages a live WhatsApp Web Multi-Device session via Baileys so users can
 * link their WhatsApp directly by scanning a real QR code from "Linked Devices".
 */
@Injectable()
export class WhatsappSessionService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('WhatsAppSession');
  private readonly authDir = resolve(process.env.UPLOAD_DIR || './uploads', 'whatsapp-auth');

  private sock: WASocket | null = null;
  private state: WaSessionState = 'disconnected';
  private qrDataUrl: string | null = null;
  private phone: string | null = null;
  private name: string | null = null;
  private lastError: string | null = null;
  private updatedAt = Date.now();
  private connectingPromise: Promise<void> | null = null;
  private syncContactsPromise: Promise<WaContact[]> | null = null;
  private authKeys: SignalKeyStore | null = null;
  private manualClose = false;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private readonly waContacts = new Map<string, WaContact>();
  private readonly lidToPhone = new Map<string, string>();
  private saveContactsTimer: NodeJS.Timeout | null = null;

  private get contactsFile() {
    return join(this.authDir, 'wa-contacts.json');
  }

  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    this.loadSavedContacts();
    this.loadLidMappingsFromDisk();
    if (existsSync(join(this.authDir, 'creds.json'))) {
      void this.startSession(false).catch((e: Error) => {
        this.log.warn(`Saved WhatsApp session restore failed: ${e.message}`);
      });
    }
  }

  onModuleDestroy() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.saveContactsTimer) clearTimeout(this.saveContactsTimer);
    this.persistContactsNow();
    this.manualClose = true;
    try {
      void this.sock?.end(undefined)?.catch(() => undefined);
    } catch {
      // ignore socket teardown errors
    }
    this.sock = null;
    this.authKeys = null;
  }

  isConnected(): boolean {
    return this.state === 'connected' && this.sock !== null;
  }

  getContacts(): WaContact[] {
    return [...this.waContacts.values()]
      .sort((a, b) => (b.lastChatAt ?? 0) - (a.lastChatAt ?? 0) || a.name.localeCompare(b.name))
      .slice(0, 5000);
  }

  /**
   * Forces a fresh snapshot sync of WhatsApp's `critical_unblock_low` app-state collection
   * (where all saved phonebook contacts live) and waits briefly for `contacts.upsert` events.
   */
  async syncSavedContacts(forceSnapshot = true): Promise<WaContact[]> {
    if (!this.isConnected() || !this.sock) return this.getContacts();
    if (this.syncContactsPromise) return this.syncContactsPromise;
    this.syncContactsPromise = (async () => {
      try {
        this.loadLidMappingsFromDisk();
        if (forceSnapshot && this.authKeys) {
          await this.authKeys.set({ 'app-state-sync-version': { critical_unblock_low: null } });
        }
        await this.sock!.resyncAppState(['critical_unblock_low'], forceSnapshot);
        this.sock!.ev.flush?.();
        // Allow buffered contact events to finish ingesting.
        await new Promise((r) => setTimeout(r, 250));
        this.persistContactsNow();
        this.log.log(`Synced ${this.waContacts.size} WhatsApp contacts`);
      } catch (e) {
        this.log.warn(`WhatsApp contact sync failed: ${(e as Error).message}`);
      } finally {
        this.syncContactsPromise = null;
      }
      return this.getContacts();
    })();
    return this.syncContactsPromise;
  }

  getStatus(): WaSessionStatus {
    return {
      state: this.state,
      connected: this.isConnected(),
      qrDataUrl: this.qrDataUrl,
      phone: this.phone,
      name: this.name,
      error: this.lastError,
      updatedAt: this.updatedAt,
    };
  }

  async startPairing(forceRefresh = false): Promise<WaSessionStatus> {
    if (this.isConnected() && !forceRefresh) return this.getStatus();
    if (forceRefresh && this.state !== 'connected') {
      this.closeCurrentSocket();
    }
    await this.startSession(forceRefresh);
    // Give WhatsApp Web up to ~3s to emit the initial QR frame so the first response often includes it immediately.
    const deadline = Date.now() + 3000;
    while (this.state === 'connecting' && !this.qrDataUrl && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 150));
    }
    return this.getStatus();
  }

  async disconnect(): Promise<WaSessionStatus> {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.manualClose = true;
    const s = this.sock;
    this.sock = null;
    if (s) {
      await s.logout().catch(() => undefined);
      await s.end(undefined).catch(() => undefined);
    }
    try {
      rmSync(this.authDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup error
    }
    this.waContacts.clear();
    this.lidToPhone.clear();
    this.state = 'disconnected';
    this.qrDataUrl = null;
    this.phone = null;
    this.name = null;
    this.lastError = null;
    this.updatedAt = Date.now();
    return this.getStatus();
  }

  async send(
    toDigits: string,
    text: string,
    document?: { filename: string; content: Buffer; contentType?: string },
  ): Promise<{ ok: boolean; id: string | null; error?: string }> {
    if (!this.isConnected() || !this.sock) {
      return { ok: false, id: null, error: 'WhatsApp is not connected. Scan the QR code from the Dashboard first.' };
    }
    try {
      let jid = `${toDigits}@s.whatsapp.net`;
      try {
        const check = await this.sock.onWhatsApp(toDigits);
        const hit = check?.find((x) => x.exists);
        if (hit?.jid) jid = hit.jid;
      } catch {
        // fallback to standard JID
      }

      const payload = document
        ? {
            document: document.content,
            mimetype: document.contentType ?? 'application/pdf',
            fileName: document.filename,
            caption: text,
          }
        : { text };
      const sent = await this.sock.sendMessage(jid, payload);
      return { ok: true, id: sent?.key?.id ?? null };
    } catch (e) {
      return { ok: false, id: null, error: (e as Error).message.slice(0, 300) };
    }
  }

  private closeCurrentSocket() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.sock) {
      this.manualClose = true;
      try {
        void this.sock.end(undefined).catch(() => undefined);
      } catch {
        // ignore
      }
      this.sock = null;
    }
  }

  private async startSession(clearOldIfUnregistered: boolean): Promise<void> {
    if (this.connectingPromise) return this.connectingPromise;
    this.connectingPromise = (async () => {
      try {
        if (clearOldIfUnregistered && !this.isConnected() && existsSync(this.authDir)) {
          // Only clear if creds are not yet registered so a stale unpaired session gets a clean QR.
          if (!existsSync(join(this.authDir, 'creds.json'))) {
            rmSync(this.authDir, { recursive: true, force: true });
          }
        }
        mkdirSync(this.authDir, { recursive: true });
        this.manualClose = false;
        this.lastError = null;
        this.state = 'connecting';
        this.updatedAt = Date.now();

        const { state, saveCreds } = await useMultiFileAuthState(this.authDir);
        this.authKeys = state.keys;
        const verRes = await fetchLatestBaileysVersion().catch(() => null);
        const version = verRes?.version;

        const sock = makeWASocket({
          auth: state,
          ...(version ? { version } : {}),
          browser: Browsers.macOS('Sumesh ERP'),
          logger: silentLogger,
          syncFullHistory: true,
          generateHighQualityLinkPreview: false,
        });
        this.sock = sock;

        sock.ev.on('creds.update', () => {
          void saveCreds();
        });

        sock.ev.on('lid-mapping.update', (m) => {
          this.recordLidMapping(m.lid, m.pn);
        });

        sock.ev.on('messaging-history.set', ({ contacts, chats, lidPnMappings }) => {
          for (const m of lidPnMappings ?? []) this.recordLidMapping(m.lid, m.pn);
          this.ingestContacts(contacts);
          this.ingestChats(chats);
        });

        sock.ev.on('contacts.upsert', (contacts) => {
          this.ingestContacts(contacts);
        });

        sock.ev.on('contacts.update', (updates) => {
          this.ingestContacts(updates);
        });

        sock.ev.on('chats.upsert', (chats) => {
          this.ingestChats(chats);
        });

        sock.ev.on('connection.update', (update) => {
          if (this.sock !== sock) return;
          void this.handleConnectionUpdate(sock, update, Boolean(state.creds?.registered));
        });
      } catch (e) {
        this.state = 'disconnected';
        this.lastError = (e as Error).message.slice(0, 250);
        this.updatedAt = Date.now();
      } finally {
        this.connectingPromise = null;
      }
    })();
    return this.connectingPromise;
  }

  private async handleConnectionUpdate(
    sock: WASocket,
    update: { connection?: string; qr?: string; lastDisconnect?: { error?: unknown } },
    wasRegistered: boolean,
  ) {
    if (update.qr) {
      try {
        this.qrDataUrl = await QR.toDataURL(update.qr, { width: 260, margin: 1 });
        this.state = 'qr';
        this.lastError = null;
        this.updatedAt = Date.now();
      } catch (e) {
        this.lastError = (e as Error).message;
      }
    }

    if (update.connection === 'open') {
      const rawId = sock.user?.id ?? '';
      const digits = rawId.split(':')[0]?.split('@')[0] ?? '';
      this.phone = digits ? `+${digits}` : null;
      this.name = sock.user?.name ?? null;
      this.qrDataUrl = null;
      this.state = 'connected';
      this.lastError = null;
      this.updatedAt = Date.now();
      this.log.log(`WhatsApp connected${this.phone ? ` (${this.phone})` : ''}`);
      if (this.waContacts.size === 0) {
        void this.syncSavedContacts(true);
      }
      return;
    }

    if (update.connection === 'close') {
      this.sock = null;
      if (this.manualClose) return;

      const err = update.lastDisconnect?.error as { output?: { statusCode?: number }; message?: string } | undefined;
      const statusCode = err?.output?.statusCode;

      if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
        try {
          rmSync(this.authDir, { recursive: true, force: true });
        } catch {
          // ignore
        }
        this.waContacts.clear();
        this.lidToPhone.clear();
        this.state = 'disconnected';
        this.qrDataUrl = null;
        this.phone = null;
        this.name = null;
        this.lastError = 'WhatsApp session logged out. Scan QR again to reconnect.';
        this.updatedAt = Date.now();
        return;
      }

      if (statusCode === DisconnectReason.restartRequired || statusCode === 515) {
        // Normal right after scanning QR for the first time — reconnect immediately to finish handshake.
        this.state = 'connecting';
        this.updatedAt = Date.now();
        void this.startSession(false);
        return;
      }

      if (wasRegistered) {
        // Already paired session dropped transiently — reconnect automatically.
        this.state = 'connecting';
        this.updatedAt = Date.now();
        this.reconnectTimer = setTimeout(() => void this.startSession(false), 3000);
        this.reconnectTimer.unref?.();
        return;
      }

      // Unpaired QR timed out or network failed before scanning.
      this.state = 'disconnected';
      this.qrDataUrl = null;
      this.lastError = err?.message ? `${err.message} — Click Refresh QR to try again.` : 'QR expired — click Refresh QR to generate a new code.';
      this.updatedAt = Date.now();
    }
  }

  private loadSavedContacts() {
    try {
      if (!existsSync(this.contactsFile)) return;
      const raw = JSON.parse(readFileSync(this.contactsFile, 'utf8')) as WaContact[];
      if (!Array.isArray(raw)) return;
      for (const c of raw) {
        if (c?.phone && c?.name) this.waContacts.set(c.phone, c);
      }
    } catch {
      // ignore corrupt cache
    }
  }

  private loadLidMappingsFromDisk() {
    try {
      if (!existsSync(this.authDir)) return;
      for (const file of readdirSync(this.authDir)) {
        const m = /^lid-mapping-(.+)_reverse\.json$/.exec(file);
        if (!m?.[1]) continue;
        const val = JSON.parse(readFileSync(join(this.authDir, file), 'utf8')) as string;
        const digits = typeof val === 'string' ? val.replace(/\D/g, '') : '';
        const lidUser = m[1].split(':')[0];
        if (lidUser && digits.length >= 8 && digits.length <= 15) {
          this.lidToPhone.set(`${lidUser}@lid`, digits);
        }
      }
    } catch {
      // ignore disk errors
    }
  }

  private schedulePersistContacts() {
    if (this.saveContactsTimer) return;
    this.saveContactsTimer = setTimeout(() => {
      this.saveContactsTimer = null;
      this.persistContactsNow();
    }, 1000);
    this.saveContactsTimer.unref?.();
  }

  private persistContactsNow() {
    try {
      if (!existsSync(this.authDir)) return;
      writeFileSync(this.contactsFile, JSON.stringify(this.getContacts()), 'utf8');
    } catch {
      // ignore disk write errors
    }
  }

  private recordLidMapping(lid?: string, pn?: string) {
    if (!lid || !pn) return;
    const digits = this.digitsFromJid(pn);
    const lidUser = lid.split('@')[0]?.split(':')[0];
    if (digits && lidUser) this.lidToPhone.set(`${lidUser}@lid`, digits);
  }

  private digitsFromJid(val?: string | null): string | null {
    if (!val || val.endsWith('@g.us') || val.includes('@broadcast') || val.includes('@newsletter')) return null;
    if (val.endsWith('@lid')) {
      const lidUser = val.split('@')[0]?.split(':')[0];
      return lidUser ? this.lidToPhone.get(`${lidUser}@lid`) ?? null : null;
    }
    const base = val.split('@')[0]?.split(':')[0] ?? '';
    const digits = base.replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15 ? digits : null;
  }

  private ingestContacts(list: Partial<Contact>[]) {
    let changed = false;
    for (const c of list) {
      if (c.lid && c.phoneNumber) this.recordLidMapping(c.lid, c.phoneNumber);
      const phone = this.digitsFromJid(c.phoneNumber) ?? this.digitsFromJid(c.id) ?? (c.lid ? this.lidToPhone.get(c.lid) ?? null : null);
      if (!phone) continue;
      const existing = this.waContacts.get(phone);
      const label = c.name?.trim() || c.verifiedName?.trim() || c.notify?.trim() || existing?.name || phone;
      const jid = `${phone}@s.whatsapp.net`;
      if (!existing || (label !== phone && label !== existing.name)) {
        this.waContacts.set(phone, { phone, name: label, jid, lastChatAt: existing?.lastChatAt });
        changed = true;
      }
    }
    if (changed) this.schedulePersistContacts();
  }

  private ingestChats(chats: Partial<Chat>[]) {
    let changed = false;
    for (const chat of chats) {
      const phone = this.digitsFromJid(chat.id);
      if (!phone) continue;
      const tsRaw = chat.conversationTimestamp ? Number(chat.conversationTimestamp) : 0;
      const lastChatAt = tsRaw > 0 ? (tsRaw < 1e12 ? tsRaw * 1000 : tsRaw) : undefined;
      const existing = this.waContacts.get(phone);
      const label = chat.name?.trim() || existing?.name || phone;
      const nextTs = lastChatAt && (!existing?.lastChatAt || lastChatAt > existing.lastChatAt) ? lastChatAt : existing?.lastChatAt;
      if (!existing || label !== existing.name || nextTs !== existing.lastChatAt) {
        this.waContacts.set(phone, { phone, name: label, jid: `${phone}@s.whatsapp.net`, lastChatAt: nextTs });
        changed = true;
      }
    }
    if (changed) this.schedulePersistContacts();
  }
}

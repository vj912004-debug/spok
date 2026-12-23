import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type UserFacingSocketConfig,
  type WASocket,
} from '@whiskeysockets/baileys';

type BaileysLogger = NonNullable<UserFacingSocketConfig['logger']>;

const require = createRequire(import.meta.url);
const QR = require('qrcode') as { toDataURL: (text: string, opts?: object) => Promise<string> };

export type WaSessionState = 'disconnected' | 'connecting' | 'qr' | 'connected';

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
  private manualClose = false;
  private reconnectTimer: NodeJS.Timeout | null = null;

  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    if (existsSync(join(this.authDir, 'creds.json'))) {
      void this.startSession(false).catch((e: Error) => {
        this.log.warn(`Saved WhatsApp session restore failed: ${e.message}`);
      });
    }
  }

  onModuleDestroy() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.manualClose = true;
    try {
      void this.sock?.end(undefined)?.catch(() => undefined);
    } catch {
      // ignore socket teardown errors
    }
    this.sock = null;
  }

  isConnected(): boolean {
    return this.state === 'connected' && this.sock !== null;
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
        const verRes = await fetchLatestBaileysVersion().catch(() => null);
        const version = verRes?.version;

        const sock = makeWASocket({
          auth: state,
          ...(version ? { version } : {}),
          browser: Browsers.macOS('Sumesh ERP'),
          logger: silentLogger,
          syncFullHistory: false,
          generateHighQualityLinkPreview: false,
        });
        this.sock = sock;

        sock.ev.on('creds.update', () => {
          void saveCreds();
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
}

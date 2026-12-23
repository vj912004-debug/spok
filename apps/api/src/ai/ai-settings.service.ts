import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AiSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  private autonomyFromModules(modules: unknown): number {
    if (modules && typeof modules === 'object' && !Array.isArray(modules)) {
      const level = Number((modules as { autonomyLevel?: number }).autonomyLevel);
      if (level >= 1 && level <= 5) return level;
    }
    return 2;
  }

  private mergeModules(existing: unknown, autonomyLevel?: number, enabledModules?: string[]) {
    const base =
      existing && typeof existing === 'object' && !Array.isArray(existing)
        ? { ...(existing as Record<string, unknown>) }
        : {};
    if (autonomyLevel != null) base.autonomyLevel = Math.min(5, Math.max(1, Number(autonomyLevel) || 2));
    if (enabledModules) base.modules = enabledModules;
    return base;
  }

  async get() {
    const row = await this.prisma.aiSettings.findUnique({ where: { key: 'default' } });
    if (!row) {
      return {
        key: 'default',
        enabled: false,
        enabledModules: null,
        enabledRoleCodes: null,
        monthlyBudgetUsd: null,
        maxRequestsPerUser: null,
        retentionDays: 90,
        extractionEnabled: true,
        autonomyLevel: 2,
        note: 'API keys are never returned. Configure ANTHROPIC_API_KEY or AI_API_KEY / OPENAI_API_KEY in server environment.',
      };
    }
    return {
      ...row,
      autonomyLevel: this.autonomyFromModules(row.enabledModules),
      note: 'API keys are never returned. Configure ANTHROPIC_API_KEY or AI_API_KEY / OPENAI_API_KEY in server environment.',
    };
  }

  async upsert(dto: {
    enabled?: boolean;
    enabledModules?: string[];
    enabledRoleCodes?: string[];
    monthlyBudgetUsd?: number;
    maxRequestsPerUser?: number;
    retentionDays?: number;
    extractionEnabled?: boolean;
    autonomyLevel?: number;
  }) {
    const existing = await this.prisma.aiSettings.findUnique({ where: { key: 'default' } });
    const modulesJson = this.mergeModules(
      existing?.enabledModules,
      dto.autonomyLevel,
      dto.enabledModules,
    ) as Prisma.InputJsonValue;
    const envWantsAi = (process.env.AI_ENABLED || '').toLowerCase() === 'true';
    return this.prisma.aiSettings.upsert({
      where: { key: 'default' },
      update: {
        enabled: dto.enabled,
        enabledModules: modulesJson,
        enabledRoleCodes: dto.enabledRoleCodes as Prisma.InputJsonValue | undefined,
        monthlyBudgetUsd: dto.monthlyBudgetUsd,
        maxRequestsPerUser: dto.maxRequestsPerUser,
        retentionDays: dto.retentionDays,
        extractionEnabled: dto.extractionEnabled,
      },
      create: {
        key: 'default',
        // Prefer on when server env already has AI configured
        enabled: dto.enabled ?? envWantsAi,
        enabledModules: modulesJson,
        enabledRoleCodes: dto.enabledRoleCodes as Prisma.InputJsonValue | undefined,
        monthlyBudgetUsd: dto.monthlyBudgetUsd,
        maxRequestsPerUser: dto.maxRequestsPerUser,
        retentionDays: dto.retentionDays ?? 90,
        extractionEnabled: dto.extractionEnabled ?? true,
      },
    });
  }

  /**
   * Org preference gate.
   * - Missing settings row → allow (env still gates the LLM provider).
   * - Autonomy level 1 → force off (Settings → AI “Level 1 — Off”).
   * - When AI_ENABLED=true on the server, allow assist (level 2–4) even if an older
   *   org row has enabled=false — that combo was leaving chat dead despite a valid API key.
   * - Autonomy level 5 remains blocked in chat (deployment policy).
   */
  async assertOrgEnabled() {
    const envOn = (process.env.AI_ENABLED || '').toLowerCase() === 'true';
    const row = await this.prisma.aiSettings.findUnique({ where: { key: 'default' } });
    if (!row) {
      return { enabled: true, autonomyLevel: 2, configured: false };
    }
    const autonomyLevel = this.autonomyFromModules(row.enabledModules);
    if (autonomyLevel <= 1) {
      return { enabled: false, autonomyLevel, configured: true };
    }
    return {
      enabled: envOn ? true : !!row.enabled,
      autonomyLevel,
      configured: true,
    };
  }

  async usage(days = 30) {
    const since = new Date(Date.now() - days * 86400_000);
    const logs = await this.prisma.aiUsageLog.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    const success = logs.filter((l) => l.success).length;
    const failed = logs.filter((l) => !l.success).length;
    return { since: since.toISOString(), success, failed, recent: logs.slice(0, 50) };
  }
}

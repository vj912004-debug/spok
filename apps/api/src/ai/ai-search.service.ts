import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import { AiToolsService } from './ai-tools.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AiSearchService {
  constructor(
    private readonly tools: AiToolsService,
    private readonly prisma: PrismaService,
  ) {}

  async search(user: AuthUser, query: string) {
    const result = await this.tools.naturalLanguageSearch(user, query);
    await this.prisma.aiUsageLog.create({
      data: {
        userId: user.id,
        action: 'nl_search',
        success: true,
        metadata: { query: query.slice(0, 200), citationCount: result.citations?.length || 0 },
      },
    });
    return result;
  }
}

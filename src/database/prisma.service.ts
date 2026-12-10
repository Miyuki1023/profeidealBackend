import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

export function getPrismaDatasourceUrl(
  databaseUrl: string | undefined,
): string | undefined {
  if (!databaseUrl) {
    return undefined;
  }

  const url = new URL(databaseUrl);
  if (url.hostname.endsWith('.pooler.supabase.com')) {
    // Supabase's transaction pooler may route queries to different connections.
    url.searchParams.set('pgbouncer', 'true');
  }

  return url.toString();
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const datasourceUrl = getPrismaDatasourceUrl(process.env.DATABASE_URL);
    if (datasourceUrl) {
      super({ datasourceUrl });
    } else {
      super();
    }
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

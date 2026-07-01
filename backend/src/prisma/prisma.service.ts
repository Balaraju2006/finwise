import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';

// Prisma v7 requires passing the adapter via constructor.
// We extend PrismaClient normally — the adapter is passed at runtime.
function createPrismaClient() {
  const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
  return new PrismaClient({ adapter } as any);
}

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private client = createPrismaClient();

  // Proxy all PrismaClient model accessors
  get user() { return this.client.user; }
  get transaction() { return this.client.transaction; }
  get goal() { return this.client.goal; }

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}

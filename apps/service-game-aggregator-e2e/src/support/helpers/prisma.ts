import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

import { PrismaClient } from '@wtfstudios/db-client-aggregator';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL_AGGREGATOR,
});

export const prisma: PrismaClient = new PrismaClient({
  adapter: new PrismaPg(pool),
});

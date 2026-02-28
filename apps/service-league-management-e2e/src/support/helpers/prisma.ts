import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

import { PrismaClient } from '@wtfstudios/db-client-league-management';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL_LEAGUE,
});

export const prisma: PrismaClient = new PrismaClient({
  adapter: new PrismaPg(pool),
});

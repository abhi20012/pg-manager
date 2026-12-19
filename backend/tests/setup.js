import { beforeEach, afterAll } from 'vitest';
import { prisma } from '../src/db.js';

// Safety net: never wipe a database that isn't clearly a test database
if (!process.env.DATABASE_URL.includes('test')) {
  throw new Error('Refusing to run tests against a non-test database');
}

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Payment","Tenant","Room","Building","Owner" RESTART IDENTITY CASCADE'
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});

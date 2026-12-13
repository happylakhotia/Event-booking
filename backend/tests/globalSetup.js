import 'dotenv/config';
import { execSync } from 'node:child_process';

export async function setup() {
  if (!process.env.DATABASE_URL || !process.env.DIRECT_URL) {
    throw new Error('DATABASE_URL and DIRECT_URL must be set in .env to run tests');
  }
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
}

export async function teardown() {
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    execSync('npx prisma db seed', { stdio: 'inherit' });
  }
}


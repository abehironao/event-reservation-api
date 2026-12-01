import { execSync } from 'node:child_process';

export default function setup() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Copy .env.test.example to .env.test');
  }
  // Safety guard: tests delete all rows, so never run them on a non-test database.
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error(`Integration tests must use a *_test database: ${url}`);
  }

  execSync('pnpm exec prisma migrate deploy', { stdio: 'inherit', env: process.env });
}

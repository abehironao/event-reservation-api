import { existsSync } from 'node:fs';
import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Integration tests use a real PostgreSQL. Locally the URL comes from .env.test,
// on CI it comes from the environment variable.
if (existsSync('.env.test')) {
  config({ path: '.env.test', quiet: true });
}

export default defineConfig({
  test: {
    include: ['test/integration/**/*.test.ts'],
    globalSetup: ['test/integration/global-setup.ts'],
    // Test files share one database, so run them one by one.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});

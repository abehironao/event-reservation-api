import { defineConfig } from 'vitest/config';

// Unit tests: no database needed
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
});

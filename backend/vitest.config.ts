import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Allow sufficient headroom for in-memory MongoDB + bcrypt under parallel suites.
    testTimeout: 15000,
    hookTimeout: 30000,
  },
});

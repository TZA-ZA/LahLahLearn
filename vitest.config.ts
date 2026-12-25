import { defineConfig } from 'vitest/config';

export default defineConfig({
  // some tests read the whole app; a slow machine needs more than the usual five seconds
  test: { include: ['tests/**/*.test.ts'], environment: 'jsdom', setupFiles: ['tests/setup.ts'], testTimeout: 30000 },
});

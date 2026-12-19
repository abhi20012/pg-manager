import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    fileParallelism: false, // all files share one database
    testTimeout: 15000, // bcrypt is deliberately slow
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-only-secret-that-is-long-enough-1234567890',
      CLIENT_URL: 'http://127.0.0.1:4321',
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        'postgresql://pguser:pspass_dev_only@localhost:5432/pgmanager_test?schema=public',
    },
  },
});
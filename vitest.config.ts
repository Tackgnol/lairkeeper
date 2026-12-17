import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const webAppDir = path.resolve(rootDir, 'apps/web/app');

export default defineConfig({
  resolve: {
    conditions: ['development'],
    alias: {
      '@atoms': path.join(webAppDir, 'components/atoms'),
      '@molecules': path.join(webAppDir, 'components/molecules'),
      '@organisms': path.join(webAppDir, 'components/organisms'),
      '@templates': path.join(webAppDir, 'components/templates'),
      '@pages': path.join(webAppDir, 'components/pages'),
      '~': webAppDir,
    },
  },
  test: {
    globals: false,
    environment: 'node',
    include: [
      'packages/*/src/**/*.test.ts',
      'apps/server/src/**/*.test.ts',
      'apps/web/app/**/*.test.{ts,tsx}',
      'tools/**/*.test.ts',
    ],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      'e2e/**',
      'wicked-ones-companion-handoff/**',
    ],
    coverage: {
      provider: 'v8',
      include: ['packages/rules/src/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.models.ts', 'packages/rules/src/index.ts'],
    },
  },
});

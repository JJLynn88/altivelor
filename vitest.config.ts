import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import path from 'path';

const contentRuntimeFixture: string = path.resolve(__dirname, './src/test/content-runtime-module.ts');
const contentRuntimeStub: string = path.resolve(__dirname, './src/test/content-runtime-stub.ts');
const contentRuntimeAlias: string = existsSync(contentRuntimeFixture) ? contentRuntimeFixture : contentRuntimeStub;

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    // Keep tests independent of a developer's local demonstration-mode flag.
    env: { VITE_ACADEMIC_DEMO: 'false' },
    globals: true,
    setupFiles: './src/test/setup.ts',
    // Use forks pool to isolate memory per test file (prevents OOM)
    pool: 'forks',
    minWorkers: 1,
    maxWorkers: 4,
    isolate: true,
    // Limit concurrent tests within each file
    maxConcurrency: 5,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
        '*.config.js',
        '*.config.ts',
      ],
    },
  },
  resolve: {
    alias: {
      'virtual:aircraft-media': path.resolve(__dirname, './src/test/aircraft-media-module.ts'),
      'virtual:format-overrides': path.resolve(__dirname, './src/test/format-overrides-module.ts'),
      'virtual:content-runtime': contentRuntimeAlias,
      '@airo/content': path.resolve(__dirname, './content-lib/src/index.ts'),
      '@/': path.resolve(__dirname, './src/'),
      '@/components': path.resolve(__dirname, './src/components'),
      '@/lib': path.resolve(__dirname, './src/lib'),
      '@/api': path.resolve(__dirname, './src/server/api'),
      '@/db': path.resolve(__dirname, './src/server/db'),
      '@/layouts': path.resolve(__dirname, './src/layouts'),
      '@/patterns': path.resolve(__dirname, './src/patterns'),
      '@/pages': path.resolve(__dirname, './src/pages'),
      '@/hooks': path.resolve(__dirname, './src/hooks'),
      '@/styles': path.resolve(__dirname, './src/styles'),
    },
  },
});

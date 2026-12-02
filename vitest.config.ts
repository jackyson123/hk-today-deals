import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    reporters: ['default'],
    // 沙盒環境冇 localhost DNS 記錄，綁死 127.0.0.1 避免啟動時解析失敗
    api: { host: '127.0.0.1' },
  },
});

import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      // 'server-only' só bloqueia import no navegador; nos testes vira módulo vazio
      'server-only': path.resolve(__dirname, 'src/test/empty.ts'),
    },
  },
});

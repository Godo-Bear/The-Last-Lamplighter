import { defineConfig } from 'vite';
export default defineConfig({
  build: { target: 'es2020', chunkSizeWarningLimit: 1500, sourcemap: false },
  server: { host: true },
});

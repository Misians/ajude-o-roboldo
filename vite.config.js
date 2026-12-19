import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths work in the browser, as a PWA and inside Capacitor
  server: { host: true, port: 5173, strictPort: true },
  preview: { host: true, port: 4173 },
  build: { outDir: 'dist', chunkSizeWarningLimit: 900 },
});

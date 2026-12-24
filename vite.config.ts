import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // relative links, so the same build works on lahlahlearn.com, Netlify previews and GitHub Pages
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    assetsDir: 'app',
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: { app: resolve(import.meta.dirname, 'index.html'), journey: resolve(import.meta.dirname, 'journey/index.html') },
    },
  },
  server: { port: 5173 },
});

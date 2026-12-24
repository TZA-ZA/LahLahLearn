import { cpSync, createReadStream, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Google's vision library needs a few files at a plain address. They are served from our own site, never from a CDN. */
function visionFiles(): Plugin {
  const from = resolve(import.meta.dirname, 'node_modules/@mediapipe/tasks-vision/wasm');
  return {
    name: 'vision-files',
    configureServer(server) {
      server.middlewares.use('/vision', (req, res, next) => {
        const file = resolve(from, '.' + (req.url ?? '').split('?')[0]);
        if (!file.startsWith(from) || !existsSync(file)) return next();
        res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      cpSync(from, resolve(import.meta.dirname, 'dist/vision'), { recursive: true });
    },
  };
}

export default defineConfig({
  // relative links, so the same build works on lahlahlearn.com, Netlify previews and GitHub Pages
  base: './',
  plugins: [react(), visionFiles()],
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

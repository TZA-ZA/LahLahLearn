import { createHash } from 'node:crypto';
import { cpSync, createReadStream, existsSync, globSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { build, defineConfig, type Plugin } from 'vite';
import { type FileList, packOf } from './src/sw/files';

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

/** Two things for working without internet: the list of every file with a mark of its contents, so a device knows what
    to keep and what has changed, and sw.js, one plain file at a fixed address. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    async closeBundle() {
      const dist = resolve(import.meta.dirname, 'dist'),
        files: FileList['files'] = {},
        all = createHash('sha256');
      for (const p of globSync('**/*', { cwd: dist }).sort()) {
        const path = p.replaceAll('\\', '/'),
          full = resolve(dist, p),
          pack = packOf(path);
        if (!pack || !statSync(full).isFile()) continue;
        const data = readFileSync(full),
          mark = createHash('sha256').update(data).digest('hex').slice(0, 10);
        files[path] = [mark, data.length, pack];
        all.update(path + mark);
      }
      const v = all.digest('hex').slice(0, 12);
      writeFileSync(resolve(dist, 'files.json'), JSON.stringify({ v, files } satisfies FileList));
      await build({
        configFile: false,
        logLevel: 'warn',
        define: { __BUILD__: JSON.stringify(v) },
        build: {
          outDir: dist,
          emptyOutDir: false,
          copyPublicDir: false,
          target: 'es2022',
          lib: { entry: resolve(import.meta.dirname, 'src/sw/sw.ts'), formats: ['iife'], name: 'sw', fileName: () => 'sw.js' },
        },
      });
    },
  };
}

export default defineConfig({
  // relative links, so the same build works on lahlahlearn.com, Netlify previews and GitHub Pages
  base: './',
  plugins: [react(), visionFiles(), offline()],
  build: {
    target: 'es2022',
    assetsDir: 'app',
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: {
        app: resolve(import.meta.dirname, 'index.html'),
        journey: resolve(import.meta.dirname, 'journey/index.html'),
      },
    },
  },
  server: { port: 5173 },
});

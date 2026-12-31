import { createHash } from 'node:crypto';
import { cpSync, createReadStream, globSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import type { AtRule, Plugin as CssPlugin, Rule } from 'postcss';
import { build, defineConfig, type Plugin } from 'vite';
import { type FileList, packOf } from './src/sw/files';
import { appPolicy, finished, headersFile } from './tools/headers';
import { pages } from './tools/pages';
import { plainColours } from './tools/plain-colours';

/** Google's libraries for the camera and the microphone need a few files at a plain address. They are served from our own
    site, never from a CDN. The sound library also comes along in one piece, for the worker in public/hearing. */
function helperFiles(): Plugin {
  const of = (name: string): string => resolve(import.meta.dirname, 'node_modules/@mediapipe', name),
    files: Record<string, string> = { 'hearing/audio_bundle.js': of('tasks-audio/audio_bundle.cjs') };
  for (const [folder, from] of [
    ['vision', of('tasks-vision/wasm')],
    ['hearing', of('tasks-audio/wasm')],
  ] as const)
    for (const f of globSync('*', { cwd: from })) files[`${folder}/${f}`] = resolve(from, f);
  return {
    name: 'helper-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = files[(req.url ?? '').split('?')[0]?.slice(1) ?? ''];
        if (!file) return next();
        res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      for (const [to, from] of Object.entries(files)) cpSync(from, resolve(import.meta.dirname, 'dist', to));
    },
  };
}

/** A finger does not hover: on a touch screen a button would keep its mouse colour after every tap. */
const mouseOnly: CssPlugin = {
  postcssPlugin: 'mouse-only',
  Once(root, { atRule }) {
    const rules: Rule[] = [];
    root.walkRules(/:hover/, r => {
      for (let p = r.parent as AtRule | undefined; p; p = p.parent as AtRule | undefined)
        if (p.type === 'atrule' && /hover/.test(p.params)) return;
      rules.push(r);
    });
    for (const r of rules) {
      const over = r.selectors.filter(s => s.includes(':hover')),
        rest = r.selectors.filter(s => !s.includes(':hover')),
        box = atRule({ name: 'media', params: '(hover: hover)' });
      box.append(r.clone({ selectors: over }));
      r.after(box);
      if (rest.length) r.selectors = rest;
      else r.remove();
    }
  },
};

/** About, team, contact, the legal texts and the lists for search engines, made from the texts of the app. */
function plainPages(): Plugin {
  return {
    name: 'plain-pages',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const at = (req.url ?? '').split('?')[0]?.slice(1) ?? '',
          text = pages()[/\/$/.test(at) ? at + 'index.html' : at];
        if (text === undefined) return next();
        res.setHeader(
          'Content-Type',
          at.endsWith('.xml') ? 'application/xml' : /\.txt$/.test(at) ? 'text/plain; charset=utf-8' : 'text/html; charset=utf-8',
        );
        res.end(text);
      });
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(pages())) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}

/** What the browser may do on a page is written into the page itself and into the list of headers for Netlify.
    CSP_ALSO adds an address for a test against a database on this computer. */
function guard(): Plugin {
  return {
    name: 'guard',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: html => ({
        html: finished(html),
        tags: [
          {
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content: appPolicy({ also: process.env.CSP_ALSO?.split(' ') }) },
            injectTo: 'head-prepend',
          },
        ],
      }),
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: headersFile() });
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
          target: BROWSERS,
          lib: { entry: resolve(import.meta.dirname, 'src/sw/sw.ts'), formats: ['iife'], name: 'sw', fileName: () => 'sw.js' },
        },
      });
    },
  };
}

/** From 2022 on, and iPads that stayed on iPadOS 15 (see src/shared/older.ts). Syntax and styles are made older where needed. */
const BROWSERS = ['chrome103', 'edge103', 'firefox104', 'safari15.4', 'ios15.4'];

export default defineConfig({
  // relative links, so the same build works on lahlahlearn.com, Netlify previews and GitHub Pages
  base: './',
  plugins: [react(), helperFiles(), plainPages(), guard(), offline()],
  css: { postcss: { plugins: [mouseOnly, plainColours()] } },
  build: {
    target: BROWSERS,
    assetsDir: 'app',
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: {
        app: resolve(import.meta.dirname, 'index.html'),
        journey: resolve(import.meta.dirname, 'journey/index.html'),
        city: resolve(import.meta.dirname, 'city/index.html'),
        admin: resolve(import.meta.dirname, 'admin.html'),
      },
    },
  },
  server: { port: 5173 },
});

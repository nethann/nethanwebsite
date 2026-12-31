import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Overlay } from './src/home/Overlay.tsx';
import { Exhibition, Intro, Outro } from './src/photography/Exhibition.tsx';
import { Plain } from './src/archive/Plain.tsx';

// The projects and the photographs are written into the HTML as well, so both
// are there for search engines and for visitors without JavaScript.
const el = createElement;
const gallery = () => renderToStaticMarkup(el(Fragment, null, el('header', { className: 'intro' }, el(Intro)), el(Exhibition, null), el('footer', { className: 'outro' }, el(Outro))));
const prerender = {
  name: 'prerender',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { path }) =>
      html
        .replace('<div id="root"></div>', () => path.startsWith('/engineering/') ? `<div id="root">${renderToStaticMarkup(el(Plain))}</div>` : path.startsWith('/photography/') ? `<div id="root">${gallery()}</div>` : `<div id="root"><div class="track"><div class="hold">${renderToStaticMarkup(el(Overlay))}</div></div></div>`),
  },
};

// PREVIEW=1 writes "engineering/index.html" instead of "engineering/" in links,
// for static hosts that do not serve a folder's index file.
const explicitIndex = {
  name: 'explicit-index',
  transformIndexHtml: {
    order: 'post',
    handler: (source) => {
      const html = source.replaceAll('href="/photos/', 'href="../photos/');
      return process.env.PREVIEW
        ? html
            .replace(/href="((?:\.\.?\/)*)(engineering|music|photography)\/"/g, 'href="$1$2/index.html"')
            .replace(/href="(\.\.?\/)"/g, 'href="$1index.html"')
            // This build lists the shared styles last; each page's own must win.
            .replace(/(<link[^>]*stylesheet[^>]*>)(\s*)(<link[^>]*\/base-[^>]*>)/, '$3$2$1')
        // A description that only the preview host reads.
        : html.replace(/\s*<meta name="claude:search"[^>]*>/, '');
    },
  },
};

export default defineConfig({
  base: './',
  plugins: [react(), prerender, explicitIndex],
  define: { __PREVIEW__: JSON.stringify(!!process.env.PREVIEW) },
  build: {
    outDir: 'build', // the folder the previous site used, so the hosting settings stay the same
    modulePreload: process.env.PREVIEW ? false : undefined,
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        engineering: resolve(import.meta.dirname, 'engineering/index.html'),
        music: resolve(import.meta.dirname, 'music/index.html'),
        photography: resolve(import.meta.dirname, 'photography/index.html'),
      },
    },
  },
});

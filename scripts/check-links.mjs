#!/usr/bin/env node
// Checks the internal links of the built site (dist/): every href/src pointing inside the site
// must exist, and every anchor (#id) must exist on the target page.
// External links (http, mailto...) are not checked: they depend on the network.
//
// Usage: node scripts/check-links.mjs   (runs inside `npm run check`)

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist/ does not exist: run `npm run build` first.');
  process.exit(1);
}

const list = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? list(path) : [path];
  });

const pages = list(DIST).filter((f) => f.endsWith('.html'));
const idCache = new Map();
const idsOf = (file) => {
  if (!idCache.has(file)) {
    const html = readFileSync(file, 'utf8');
    idCache.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return idCache.get(file);
};

// Site URL → file in dist/ (or null if it does not exist).
const resolve = (path) => {
  const clean = decodeURIComponent(path);
  const candidates = clean.endsWith('/')
    ? [join(DIST, clean, 'index.html')]
    : [join(DIST, clean), join(DIST, clean, 'index.html'), join(DIST, `${clean}.html`)];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
};

const broken = [];
let total = 0;

for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  // The page's own URL, to resolve relative links.
  const pageUrl =
    '/' +
    relative(DIST, page)
      .replace(/index\.html$/, '')
      .replaceAll('\\', '/');

  for (const [, attribute, value] of html.matchAll(/\s(href|src)="([^"]*)"/g)) {
    if (!value || /^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(value)) continue;
    total++;
    const url = new URL(value, `http://site${pageUrl}`);
    const target = url.pathname === pageUrl && value.startsWith('#') ? page : resolve(url.pathname);

    if (!target) {
      broken.push(`${relative(DIST, page)}: ${attribute}="${value}" (does not exist)`);
      continue;
    }
    const anchor = decodeURIComponent(url.hash.slice(1));
    if (anchor && target.endsWith('.html') && !idsOf(target).has(anchor)) {
      broken.push(
        `${relative(DIST, page)}: ${attribute}="${value}" (anchor #${anchor} does not exist)`,
      );
    }
  }
}

if (broken.length) {
  console.error(`Broken internal links (${broken.length}):`);
  for (const b of broken) console.error(`  - ${b}`);
  process.exit(1);
}
console.log(`Internal links ok: ${total} links in ${pages.length} pages.`);

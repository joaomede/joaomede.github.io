#!/usr/bin/env node
// Screenshots of the built site (dist/), to check the look after any change.
//
// Usage: npm run screenshots -- [paths...] [--out <folder>] [--widths 375,1280]
//        (no paths: home, tags and the first post found in dist/blog/)
//
// Starts the Astro preview on a free port, shoots each path at each width, in the light and
// dark themes, and reports horizontal scrolling and console errors.
// Exits with code 1 if it finds a problem. Needs `npm run build` first.
//
// Browser: Playwright's Chromium (npx playwright-core install chromium) or the executable
// given in CHROMIUM_PATH.

import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'astro';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  if (i === -1) return fallback;
  const value = args[i + 1];
  args.splice(i, 2);
  return value;
};

const out = option('--out', join(tmpdir(), 'blog-screenshots'));
const widths = option('--widths', '375,1280').split(',').map(Number);
const themes = ['light', 'dark'];

if (!existsSync('dist/index.html')) {
  console.error('dist/ does not exist: run `npm run build` first.');
  process.exit(1);
}

let paths = args;
if (paths.length === 0) {
  paths = ['/', '/tags/'];
  if (existsSync('dist/blog')) {
    const first = readdirSync('dist/blog')[0];
    if (first) paths.push(`/blog/${first}/`);
  }
}

// Chromium: CHROMIUM_PATH, Playwright's, or the newest one already in ~/.cache/ms-playwright.
async function openBrowser() {
  if (process.env.CHROMIUM_PATH)
    return chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    return await chromium.launch();
  } catch (error) {
    const cache = join(homedir(), '.cache', 'ms-playwright');
    const candidates = existsSync(cache)
      ? readdirSync(cache)
          .filter((d) => /^chromium-\d+$/.test(d))
          .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
          .map((d) => join(cache, d, 'chrome-linux64', 'chrome'))
          .filter(existsSync)
      : [];
    if (!candidates.length) throw error;
    return chromium.launch({ executablePath: candidates[0] });
  }
}

// Astro's programmatic API: does not clash with the CLI's "preview already running".
const server = await preview({ root: process.cwd(), logLevel: 'error', server: { port: 0 } });
const base = `http://localhost:${server.port}`;

mkdirSync(out, { recursive: true });
const browser = await openBrowser();
const problems = [];

for (const path of paths) {
  for (const width of widths) {
    for (const theme of themes) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      const errors = [];
      page.on('console', (m) => {
        // The 404 of the document itself (e.g. shooting the 404 page) is not a problem.
        if (m.type() !== 'error' || m.location().url === base + path) return;
        errors.push(`${m.text()} (${m.location().url})`);
      });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + path, { waitUntil: 'networkidle' });

      const realWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const name = `${path.replace(/\W+/g, '_').replace(/^_|_$/g, '') || 'home'}-${width}-${theme}.png`;
      await page.screenshot({ path: join(out, name), fullPage: true });

      if (realWidth > width)
        problems.push(`${name}: horizontal scrolling (${realWidth}px > ${width}px)`);
      for (const e of errors) problems.push(`${name}: console error: ${e}`);
      console.log(`ok  ${name}`);
      await page.close();
    }
  }
}

await browser.close();
await server.stop();

console.log(`\nScreenshots in ${out}`);
if (problems.length) {
  console.log('\nProblems:');
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('No problems found.');
process.exit(0);

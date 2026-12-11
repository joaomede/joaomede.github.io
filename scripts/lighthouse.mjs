#!/usr/bin/env node
// Lighthouse on the dist/ build (run `npm run build` first), in both themes.
//
//   npm run lighthouse -- [paths...] [--min 95] [--out folder]
//
// No paths: the home page and the first post in the sitemap. Measures performance,
// accessibility, best practices and SEO with Lighthouse's default profile (mobile, throttled
// network and CPU). Exits with code 1 if any score is below the minimum.
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'astro';
import lighthouse from 'lighthouse';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const [value] = args.splice(i, 2).slice(1);
  return value;
};
const min = Number(option('min', '95'));
const out = option('out', undefined);
let paths = args.filter((a) => !a.startsWith('--'));

if (!existsSync('dist/index.html')) {
  console.error('dist/ is empty: run `npm run build` first.');
  process.exit(1);
}
if (paths.length === 0) {
  paths = ['/'];
  const sitemap = existsSync('dist/sitemap-0.xml')
    ? readFileSync('dist/sitemap-0.xml', 'utf8')
    : '';
  const post = sitemap.match(/<loc>https?:\/\/[^/]+(\/blog\/[^<]+)<\/loc>/);
  if (post) paths.push(post[1]);
}

function chromePath() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const cache = join(homedir(), '.cache', 'ms-playwright');
  if (!existsSync(cache)) return undefined;
  return readdirSync(cache)
    .filter((d) => /^chromium-\d+$/.test(d))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    .map((d) => join(cache, d, 'chrome-linux64', 'chrome'))
    .find(existsSync);
}

const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const NAMES = {
  performance: 'performance',
  accessibility: 'accessibility',
  'best-practices': 'best practices',
  seo: 'SEO',
};

const server = await preview({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const base = `http://127.0.0.1:${server.port}`;
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'lh-'));
const context = await chromium.launchPersistentContext(profile, {
  executablePath: chromePath(),
  args: [`--remote-debugging-port=${port}`],
});
if (out) mkdirSync(out, { recursive: true });

let failed = false;
try {
  for (const theme of ['light', 'dark']) {
    // The theme comes from localStorage; Lighthouse keeps storage (disableStorageReset).
    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto(base + '/');
    await page.evaluate((t) => localStorage.setItem('theme', t), theme);

    for (const path of paths) {
      const { lhr, report } = await lighthouse(
        base + path,
        {
          port,
          output: out ? 'html' : 'json',
          logLevel: 'error',
          onlyCategories: CATEGORIES,
        },
        { extends: 'lighthouse:default', settings: { disableStorageReset: true } },
      );
      const scores = CATEGORIES.map((c) => [c, Math.round((lhr.categories[c]?.score ?? 0) * 100)]);
      const low = scores.filter(([, s]) => s < min);
      if (low.length) failed = true;
      console.log(
        `${low.length ? '✗' : '✓'} ${path} (${theme}): ` +
          scores.map(([c, s]) => `${NAMES[c]} ${s}`).join(' · '),
      );
      for (const [c] of low) {
        const audits = lhr.categories[c].auditRefs
          .map((r) => lhr.audits[r.id])
          .filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'informative')
          .slice(0, 6);
        for (const a of audits)
          console.log(
            `    - [${NAMES[c]}] ${a.title}${a.displayValue ? ` (${a.displayValue})` : ''}`,
          );
      }
      if (out) {
        const name = `${path.replace(/^\/|\/$/g, '').replace(/[^\w]+/g, '_') || 'home'}-${theme}.html`;
        writeFileSync(join(out, name), report);
      }
    }
  }
} finally {
  await context.close();
  await server.stop();
  rmSync(profile, { recursive: true, force: true });
}

console.log(failed ? `\nSome score is below ${min}.` : `\nAll scores ≥ ${min}.`);
process.exit(failed ? 1 : 0);

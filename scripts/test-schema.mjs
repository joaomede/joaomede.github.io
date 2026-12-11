#!/usr/bin/env node
// Tests the post schema (src/content.config.ts): each invalid case must stop `astro sync` with
// the right message, and the complete valid case must pass.
//
// Usage: npm run test:schema
//
// Each case is written to src/content/blog/zz-schema-test.md and deleted right after
// (even if the script is interrupted).

import { execFile } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';

const run = promisify(execFile);
const file = 'src/content/blog/zz-schema-test.md';
const cleanUp = () => rmSync(file, { force: true });
process.on('exit', cleanUp);
process.on('SIGINT', () => process.exit(130));

const base = {
  title: "'Test post'",
  description: "'Test description.'",
  pubDate: '2026-12-10',
};

// Builds the frontmatter: `null` removes the field; text goes in as is (YAML).
const post = (fields) => {
  const all = { ...base, ...fields };
  const lines = Object.entries(all)
    .filter(([, v]) => v !== null)
    .map(([k, v]) => `${k}: ${v}`);
  return `---\n${lines.join('\n')}\n---\n\nText.\n`;
};

const cases = [
  { name: 'no title', fields: { title: null }, expect: 'title is required' },
  { name: 'empty title', fields: { title: "''" }, expect: 'title cannot be empty' },
  {
    name: 'long title',
    fields: { title: `'${'a'.repeat(121)}'` },
    expect: 'title is longer than 120',
  },
  { name: 'no description', fields: { description: null }, expect: 'description is required' },
  { name: 'no pubDate', fields: { pubDate: null }, expect: 'pubDate is required' },
  { name: 'invalid pubDate', fields: { pubDate: "'yesterday'" }, expect: 'pubDate is required' },
  {
    name: 'updatedDate before pubDate',
    fields: { updatedDate: '2026-01-01' },
    expect: 'updatedDate cannot be earlier',
  },
  { name: "tag with '#'", fields: { tags: "['#astro']" }, expect: "a tag cannot contain '#'" },
  { name: 'tags in a single string', fields: { tags: "'a, b'" }, expect: 'tags' },
  { name: 'series without order', fields: { series: "{ name: 'Series X' }" }, expect: 'series' },
  {
    name: 'series with order 0',
    fields: { series: "{ name: 'Series X', order: 0 }" },
    expect: 'series.order must be 1, 2, 3',
  },
  {
    name: 'heroImage without heroImageAlt',
    fields: { heroImage: '../../../public/favicon.svg' },
    expect: 'heroImageAlt is required',
  },
  {
    name: 'complete valid post',
    fields: {
      updatedDate: '2026-12-11',
      tags: "[' Astro ', astro, Testing]",
      series: "{ name: 'Series X', order: 2 }",
      draft: 'true',
      heroImage: '../../../public/favicon.svg',
      heroImageAlt: "'Site logo'",
    },
    expect: null,
  },
];

let failures = 0;
for (const c of cases) {
  writeFileSync(file, post(c.fields));
  let output = '';
  let passed = true;
  try {
    await run('npx', ['astro', 'sync'], { maxBuffer: 10 * 1024 * 1024 });
  } catch (error) {
    passed = false;
    output = `${error.stdout}\n${error.stderr}`;
  }
  const ok = c.expect === null ? passed : !passed && output.includes(c.expect);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.name}`);
  if (!ok) {
    failures++;
    console.log(
      c.expect === null
        ? `      should pass but was rejected:\n${output.slice(0, 600)}`
        : `      expected a rejection with "${c.expect}"; ${passed ? 'it passed' : `got:\n${output.slice(0, 600)}`}`,
    );
  }
}
cleanUp();

console.log(failures ? `\n${failures} case(s) failed.` : `\nAll ${cases.length} cases ok.`);
process.exit(failures ? 1 : 0);

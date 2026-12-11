# joaomede.github.io

Personal blog of João Medeiros, published at <https://joaomede.github.io>.

A static site built with [Astro](https://astro.build), hosted on GitHub Pages.

## Running it

Needs Node 24 (see `.nvmrc`).

```sh
npm install          # installs dependencies and enables the git hooks (.githooks/)
npm run dev          # dev server at http://localhost:4321
npm run verify       # formatting + types + build + search + internal links (what CI runs)
```

Other commands:

| Command               | What it does                                                                |
| --------------------- | --------------------------------------------------------------------------- |
| `npm run build`       | `astro check` + build into `dist/` + search index (Pagefind)                |
| `npm run preview`     | serves `dist/` locally                                                      |
| `npm run screenshots` | screenshots of the built site at several widths, light and dark themes      |
| `npm run lighthouse`  | Lighthouse (mobile) on the home page and a post, light and dark; < 95 fails |
| `npm run test:schema` | checks that invalid frontmatter is rejected                                 |
| `npm run format`      | formats everything with Prettier                                            |

Search only works after a build (`npm run build && npm run preview`): the Pagefind index is
generated at the end of the build.

## Writing a post

A post is a `.md` file (or `.mdx`, to use components) in `src/content/blog/`. The file name
becomes the URL: `src/content/blog/my-post.md` → `/blog/my-post/`.

```markdown
---
title: 'Post title'
description: 'One or two sentences: shown in lists, in the feed and on the share card.'
pubDate: 2026-12-11
tags: [astro, architecture]
---

Markdown text.
```

### Frontmatter fields

| Field          | Required         | Description                                                      |
| -------------- | ---------------- | ---------------------------------------------------------------- |
| `title`        | yes              | Up to 120 characters.                                            |
| `description`  | yes              | Up to 300 characters.                                            |
| `pubDate`      | yes              | Publication date (`YYYY-MM-DD`).                                 |
| `updatedDate`  | no               | Last relevant update; cannot be earlier than `pubDate`.          |
| `tags`         | no               | A list (`[a, b]`). Lowercased, deduplicated; no `#` or comma.    |
| `series`       | no               | `{ name: 'Series name', order: 1 }` for posts in a sequence.     |
| `draft`        | no               | `true` shows the post only in `npm run dev`; the build skips it. |
| `heroImage`    | no               | Cover image, path relative to the post file.                     |
| `heroImageAlt` | with `heroImage` | Description of the cover image (accessibility).                  |

If the frontmatter does not match the schema (`src/content.config.ts`), the build fails and
names the wrong field. Each rule has a test case in `npm run test:schema`.

### Code blocks

Code blocks use [Expressive Code](https://expressive-code.com): they can have a title and
highlighted lines.

````markdown
```ts title="example.ts" {2}
export function sum(a: number, b: number) {
  return a + b;
}
```
````

### Components (`.mdx` posts)

An `.mdx` post can use four components without importing anything:

```mdx
<Note title="optional">Useful extra context, outside the main flow.</Note>

<Warning title="optional">Something that goes wrong if the reader ignores it.</Warning>

<Decision
  title="Partial index instead of partitioning"
  context="The problem that called for a decision."
  choice="What was chosen."
  rejected={['Alternative A: why not.', 'Alternative B: why not.']}
>
  Why this choice.
</Decision>

import chart from './images/chart.png';

<Figure src={chart} alt="Image description" caption="Optional caption." />
```

The `<Figure>` image lives next to the post (e.g. `src/content/blog/images/`) and is optimized
at build time.

### What the post page shows on its own

- **Reading time**, computed from the text.
- **Table of contents** with the `##` and `###` headings, when there are two or more: pinned
  next to the text on wide screens, collapsible on phones.
- **Series box** and navigation between parts, when the post has `series`. Without a series,
  previous/next by date.
- **Related posts**: up to 3 posts with the most tags in common.

## Safety checks

- **Ignored files:** the pre-commit hook (`.githooks/pre-commit`) rejects a commit that stages
  an ignored file, even with `git add -f`.
- **Secrets:** the pre-commit hook runs [Gitleaks](https://github.com/gitleaks/gitleaks) when
  it is installed; CI always runs it, over the whole history, before the build.
- **Schema:** invalid frontmatter fails the build.
- **Posts with `draft: true`** never make it into the production build.

## Deploy

Every push to `master` runs `.github/workflows/deploy.yml`: Gitleaks (whole history; known
false positives in `.gitleaksignore`) → `npm run verify` → publish to GitHub Pages. If any step
fails, nothing is published. The repository's Pages source must be set to "GitHub Actions"
(Settings → Pages → Source).

## Structure

```
src/
  content/blog/     published posts
  content.config.ts post schema
  pages/            routes: home, /blog/, /series/, /tags/, /archive/, /about/, /rss.xml,
                    /og/ (share images)
  layouts/          base layout
  components/       header, footer, post list, table of contents, series, navigation...
  components/mdx/   Note, Warning, Decision, Figure (for .mdx posts)
  styles/global.css Tailwind and global styles
  lib/posts.ts      reading and sorting posts, series, neighbors, reading time
  lib/brand.ts      monogram, icons and Open Graph cards
scripts/            tooling (screenshots, Lighthouse, links, schema)
.githooks/          pre-commit
```

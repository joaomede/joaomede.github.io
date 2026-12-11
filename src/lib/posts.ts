import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

/** Visible posts, newest first. Drafts only in dev. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** Tags with their post count, most used first. */
export function countTags(posts: Post[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.data.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** URL slug for any name (tags and series). */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/** Reading time in minutes (~200 words per minute, at least 1). */
export function readingTime(post: Post): number {
  const text = (post.body ?? '')
    .replace(/```[\s\S]*?```/g, ' ') // code barely counts toward reading time
    .replace(/<[^>]+>|[#*_>`[\]()!-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export interface Series {
  name: string;
  slug: string;
  posts: Post[]; // in reading order (series.order)
}

/** Series with their posts in order, the one with the newest post first. */
export function getSeries(posts: Post[]): Series[] {
  const byName = new Map<string, Post[]>();
  for (const post of posts) {
    const series = post.data.series;
    if (series) byName.set(series.name, [...(byName.get(series.name) ?? []), post]);
  }
  const newest = (list: Post[]) => Math.max(...list.map((p) => p.data.pubDate.valueOf()));
  return [...byName]
    .map(([name, list]) => ({
      name,
      slug: slugify(name),
      posts: list.sort((a, b) => a.data.series!.order - b.data.series!.order),
    }))
    .sort((a, b) => newest(b.posts) - newest(a.posts));
}

/**
 * A post's neighbors: previous/next by date, previous/next in its series, and up to 3
 * related posts (most tags in common; ties go to the newest).
 * `posts` must come from getPosts() (newest first).
 */
export function neighbors(post: Post, posts: Post[]) {
  const i = posts.findIndex((p) => p.id === post.id);
  const series = post.data.series
    ? getSeries(posts).find((s) => s.name === post.data.series!.name)
    : undefined;
  const j = series ? series.posts.findIndex((p) => p.id === post.id) : -1;

  const tags = new Set(post.data.tags);
  const related = posts
    .filter((p) => p.id !== post.id && (!series || !series.posts.includes(p)))
    .map((p) => ({ p, shared: p.data.tags.filter((t) => tags.has(t)).length }))
    .filter(({ shared }) => shared > 0)
    .sort((a, b) => b.shared - a.shared || b.p.data.pubDate.valueOf() - a.p.data.pubDate.valueOf())
    .slice(0, 3)
    .map(({ p }) => p);

  return {
    previous: posts[i + 1], // older
    next: posts[i - 1], // newer
    series,
    seriesPrevious: series?.posts[j - 1],
    seriesNext: series?.posts[j + 1],
    related,
  };
}

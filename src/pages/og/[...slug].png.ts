// Open Graph image (1200x630) generated at build time for the home page and for each post:
// the card that shows up when a link is shared.
import type { APIRoute, GetStaticPaths } from 'astro';
import { SITE_DESCRIPTION, SITE_TITLE } from '../../consts';
import { ogCard, png, type OgData } from '../../lib/brand';
import { getPosts } from '../../lib/posts';

export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return [
    {
      params: { slug: 'index' },
      props: { title: SITE_TITLE, subtitle: SITE_DESCRIPTION } satisfies OgData,
    },
    ...posts.map((post) => ({
      params: { slug: post.id },
      props: {
        title: post.data.title,
        subtitle: post.data.description,
        label: post.data.series
          ? `${post.data.series.name} · part ${post.data.series.order}`
          : post.data.tags.slice(0, 3).join(' · '),
      } satisfies OgData,
    })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) =>
  new Response(png(await ogCard(props as OgData)), {
    headers: { 'Content-Type': 'image/png' },
  });

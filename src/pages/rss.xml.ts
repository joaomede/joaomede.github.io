import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE_DESCRIPTION, SITE_LANG, SITE_TITLE } from '../consts';
import { getPosts } from '../lib/posts';

/** Relative links and images (/blog/...) become absolute: feed readers need that. */
function absolutize(html: string, site: URL): string {
  return html.replace(/(href|src)="\/(?!\/)/g, `$1="${site.origin}/`);
}

export async function GET(context: APIContext) {
  const site = context.site!;
  const posts = await getPosts();
  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    site,
    customData: `<language>${SITE_LANG}</language>`,
    items: posts.map((post) => {
      const link = new URL(`/blog/${post.id}/`, site).href;
      // Full content for .md posts; for .mdx (components do not render outside the site),
      // the description with a link to read it on the site.
      const html = post.rendered?.html;
      return {
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.pubDate,
        categories: post.data.tags,
        link,
        content: html
          ? absolutize(html, site)
          : `<p>${post.data.description}</p><p><a href="${link}">Read it on the site</a></p>`,
      };
    }),
  });
}

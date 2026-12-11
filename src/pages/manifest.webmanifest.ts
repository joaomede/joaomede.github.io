// Manifest: name, colors and icons for anyone adding the blog to their home screen.
import type { APIRoute } from 'astro';
import { SITE_DESCRIPTION, SITE_LANG, SITE_TITLE } from '../consts';
import { COLOR } from '../lib/brand';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      {
        name: SITE_TITLE,
        short_name: SITE_TITLE,
        description: SITE_DESCRIPTION,
        lang: SITE_LANG,
        start_url: '/',
        display: 'standalone',
        background_color: COLOR.bg,
        theme_color: COLOR.bg,
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );

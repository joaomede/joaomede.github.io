// PNG icons of the monogram: fallback favicon, iOS icon and manifest icons.
import type { APIRoute, GetStaticPaths } from 'astro';
import { monogram, png } from '../lib/brand';

const ICONS = {
  'favicon-32': { side: 32, corners: 0.22 },
  // iOS rounds the corners itself: the icon stays square.
  'apple-touch-icon': { side: 180, corners: 0 },
  'icon-192': { side: 192, corners: 0.22 },
  'icon-512': { side: 512, corners: 0.22 },
  // "maskable": the system crops the shape; the drawing stays inside the safe area.
  'icon-maskable-512': { side: 512, corners: 0 },
};

export const getStaticPaths = (() =>
  Object.keys(ICONS).map((icon) => ({ params: { icon } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const { side, corners } = ICONS[params.icon as keyof typeof ICONS];
  return new Response(png(await monogram(side, corners)), {
    headers: { 'Content-Type': 'image/png' },
  });
};

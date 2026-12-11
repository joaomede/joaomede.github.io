// Vector favicon: the "j." monogram (text already outlined, no font dependency).
import type { APIRoute } from 'astro';
import { monogram } from '../lib/brand';

export const GET: APIRoute = async () =>
  new Response(await monogram(64), { headers: { 'Content-Type': 'image/svg+xml' } });

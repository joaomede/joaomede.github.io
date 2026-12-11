// Blog brand generated at build time: the "j." monogram (favicon and icons) and Open Graph images.
// Satori turns the text into outlines with the site fonts; resvg renders the PNG.
import { Resvg } from '@resvg/resvg-js';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';

const require = createRequire(import.meta.url);

/** Fixed brand colors (the same as the site's dark theme). */
export const COLOR = {
  bg: '#141110',
  surface: '#1d1917',
  heading: '#faf5f2',
  muted: '#a3978f',
  line: '#322b28',
  accent: '#fb923c',
};

// Satori reads woff/ttf (not woff2): hence the static Fontsource packages.
const fontFile = (pkg: string, name: string) =>
  readFile(require.resolve(`@fontsource/${pkg}/files/${name}.woff`));

let fontCache: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;
function fonts() {
  fontCache ??= Promise.all([
    fontFile('space-grotesk', 'space-grotesk-latin-500-normal'),
    fontFile('space-grotesk', 'space-grotesk-latin-700-normal'),
    fontFile('newsreader', 'newsreader-latin-400-normal'),
  ]).then(([sg500, sg700, nr400]) => [
    { name: 'Space Grotesk', data: sg500, weight: 500, style: 'normal' },
    { name: 'Space Grotesk', data: sg700, weight: 700, style: 'normal' },
    { name: 'Newsreader', data: nr400, weight: 400, style: 'normal' },
  ]);
  return fontCache;
}

type Node = { type: string; props: Record<string, unknown> };
const div = (style: Record<string, unknown>, children?: unknown): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});

export function png(svg: string, width?: number): Uint8Array<ArrayBuffer> {
  const options = width ? { fitTo: { mode: 'width' as const, value: width } } : undefined;
  return new Uint8Array(new Resvg(svg, options).render().asPng());
}

/** The "j." monogram on a dark square. `corners` as a fraction of the side (0 = square). */
export async function monogram(side: number, corners = 0.22): Promise<string> {
  return satori(
    div(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        background: COLOR.bg,
        borderRadius: side * corners,
        fontFamily: 'Space Grotesk',
        fontWeight: 700,
        fontSize: side * 0.72,
        letterSpacing: -side * 0.04,
        color: COLOR.heading,
        // The "j" has a descender: lift it a little so the pair looks centered.
        paddingBottom: side * 0.1,
      },
      [div({}, 'j'), div({ color: COLOR.accent }, '.')],
    ),
    { width: side, height: side, fonts: await fonts() },
  );
}

export interface OgData {
  title: string;
  subtitle: string;
  /** Small line at the bottom of the card (e.g. the series or the tags). */
  label?: string;
}

/** 1200x630 Open Graph card in the site's look. */
export async function ogCard({ title, subtitle, label }: OgData): Promise<string> {
  const titleSize = title.length > 70 ? 56 : title.length > 45 ? 64 : 76;
  return satori(
    div(
      {
        width: '100%',
        height: '100%',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        boxSizing: 'border-box',
        background: COLOR.bg,
        borderTop: `14px solid ${COLOR.accent}`,
        color: COLOR.heading,
        fontFamily: 'Space Grotesk',
      },
      [
        div({ fontSize: 34, fontWeight: 700, letterSpacing: -1 }, [
          div({}, 'joaomede'),
          div({ color: COLOR.accent }, '.'),
        ]),
        div({ flexDirection: 'column', gap: 24 }, [
          div(
            { fontSize: titleSize, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2.5 },
            title,
          ),
          div(
            { fontFamily: 'Newsreader', fontSize: 32, lineHeight: 1.35, color: COLOR.muted },
            subtitle,
          ),
        ]),
        div(
          {
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: `2px solid ${COLOR.line}`,
            paddingTop: 24,
            fontSize: 22,
            fontWeight: 500,
          },
          [
            div({ color: COLOR.accent, textTransform: 'uppercase', letterSpacing: 2 }, label ?? ''),
            div({ color: COLOR.muted }, 'joaomede.github.io'),
          ],
        ),
      ],
    ),
    { width: 1200, height: 630, fonts: await fonts() },
  );
}

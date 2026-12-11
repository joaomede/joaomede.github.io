// @ts-check
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import expressiveCode from 'astro-expressive-code';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://joaomede.github.io',
  integrations: [
    // Expressive Code must come before MDX.
    expressiveCode({
      // Code themes in the same tone as the site (dark and light).
      themes: ['one-dark-pro', 'one-light'],
      styleOverrides: {
        codeFontFamily: 'var(--f-mono), ui-monospace, monospace',
        uiFontFamily: 'var(--f-mono), ui-monospace, monospace',
        borderRadius: '0.5rem',
      },
      // The theme follows the .dark class on <html> (theme button), not the system media query.
      useDarkModeMediaQuery: false,
      themeCssSelector: (theme) => (theme.type === 'dark' ? '.dark' : ':root:not(.dark)'),
    }),
    mdx(),
    sitemap(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});

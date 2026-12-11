import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Published posts live in src/content/blog/ only.
// A post whose frontmatter does not match the schema fails the build.

const blog = defineCollection({
  // The id (and the /blog/<id>/ URL) is the path inside the folder, without the extension.
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) =>
    z
      .object({
        title: z
          .string({ error: 'title is required.' })
          .trim()
          .min(1, 'title cannot be empty.')
          .max(120, 'title is longer than 120 characters.'),
        description: z
          .string({ error: 'description is required.' })
          .trim()
          .min(1, 'description cannot be empty.')
          .max(300, 'description is longer than 300 characters.'),
        pubDate: z.coerce.date({
          error: 'pubDate is required and must be a date (YYYY-MM-DD).',
        }),
        updatedDate: z.coerce
          .date({ error: 'updatedDate must be a date (YYYY-MM-DD).' })
          .optional(),
        // Tags: lowercase, trimmed, no duplicates, no '#' or comma.
        tags: z
          .array(
            z
              .string()
              .trim()
              .toLowerCase()
              .min(1, 'empty tag.')
              .max(30, 'tag is longer than 30 characters.')
              .regex(/^[^#,]+$/, "a tag cannot contain '#' or a comma (use a list: [a, b])."),
          )
          .default([])
          .transform((tags) => [...new Set(tags)]),
        // Posts in a sequence: the same `name` in all of them, `order` 1, 2, 3...
        series: z
          .object({
            name: z.string().trim().min(1, 'series.name cannot be empty.').max(80),
            order: z.number().int().positive('series.order must be 1, 2, 3...'),
          })
          .optional(),
        // draft: true shows up only in `npm run dev`, never in the production build.
        draft: z.boolean().default(false),
        heroImage: image().optional(),
        heroImageAlt: z.string().trim().min(1).max(200).optional(),
      })
      .refine((post) => !post.heroImage || post.heroImageAlt, {
        error: 'heroImageAlt is required when there is a heroImage (describe the image).',
        path: ['heroImageAlt'],
      })
      .refine((post) => !post.updatedDate || post.updatedDate >= post.pubDate, {
        error: 'updatedDate cannot be earlier than pubDate.',
        path: ['updatedDate'],
      }),
});

export const collections = { blog };

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    category: z.string(),
    images: z.array(z.string()),
    tech: z.array(z.string()),
    platforms: z.array(z.string()).default(['web']),
  }),
});

export const collections = { projects };
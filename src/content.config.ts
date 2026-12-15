// Content collections. Schemas fail the build on a missing or misspelt field.
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const papers = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/papers' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    date: z.coerce.date(),
    status: z.enum(['wip', 'working-paper']).optional(),
    description: z.string(),
    figure: z.object({ src: z.string(), alt: z.string() }),
    authors: z.array(z.object({ name: z.string(), url: z.string().url().optional(), affiliation: z.string().optional() })).min(1),
    links: z.array(z.object({ name: z.string(), url: z.string(), kind: z.enum(['slides', 'pdf', 'link']) })).default([]),
    featured: z.boolean().default(false),
  }),
});

const decks = defineCollection({
  loader: file('./src/content/decks.yml'),
  schema: z.object({
    title: z.string(),
    class: z.number().int(),
    path: z.string(),
    image: z.string(),
    description: z.string(),
  }),
});

export const collections = { papers, decks };

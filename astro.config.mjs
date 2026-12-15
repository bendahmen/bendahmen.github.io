// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeBd from './src/lib/rehype-bd.mjs';

export default defineConfig({
  site: 'https://bendahmen.github.io',
  // keeps the old URLs exactly: src/pages/cv.astro -> /cv.html, research/[slug]/index.astro -> /research/<slug>/
  build: { format: 'preserve' },
  trailingSlash: 'ignore',
  markdown: {
    // unified (remark/rehype) so we can add math and the bd- markup step; smartypants as in Quarto
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex, rehypeBd], smartypants: true }),
  },
});

import { getCollection, type CollectionEntry } from 'astro:content';

export type Paper = CollectionEntry<'papers'>;

/** Papers in display order: featured (e.g. the job market paper) first, then newest first. */
export async function getPapers(): Promise<Paper[]> {
  const papers = await getCollection('papers');
  return papers.sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || b.data.date.getTime() - a.data.date.getTime());
}

export const statusLabel = { wip: 'Work in progress', 'working-paper': 'Working paper' } as const;

export function monthYear(d: Date): string {
  return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** "A and B", "A, B and C" */
export function joinNames(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

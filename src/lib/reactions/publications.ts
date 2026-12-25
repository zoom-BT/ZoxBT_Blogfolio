import { getPosts, getProjects, getResearch } from '@/lib/content';
import type { Kind, Locale } from './types';

const LISTS: Record<Kind, (locale: string) => { slug: string; title: string }[]> = {
  blog: getPosts,
  research: getResearch,
  projects: getProjects,
};

/**
 * Title of an existing publication, or null. Exact slug match: getPostBySlug matches part of a
 * file name, which would accept 'nlp' for 'introduction-nlp-langues-africaines'.
 */
export function publicationTitle(kind: Kind, slug: string, locale: Locale = 'fr'): string | null {
  const item = LISTS[kind](locale).find((entry) => entry.slug === slug);
  return item?.title ?? null;
}

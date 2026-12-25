import 'server-only';
import { getPosts, getProjects, getResearch } from '@/lib/content';

/** '/fr/blog/<slug>' → title, and the same for projects and research, in both languages. */
export function buildTitleMap(): Record<string, string> {
  const titles: Record<string, string> = {};
  for (const locale of ['fr', 'en']) {
    for (const post of getPosts(locale)) titles[`/${locale}/blog/${post.slug}`] = post.title;
    for (const project of getProjects(locale)) titles[`/${locale}/projects/${project.slug}`] = project.title;
    for (const item of getResearch(locale)) titles[`/${locale}/research/${item.slug}`] = item.title;
  }
  return titles;
}

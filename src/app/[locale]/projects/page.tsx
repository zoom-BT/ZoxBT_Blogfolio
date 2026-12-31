import type { Metadata } from 'next';
import { getProjects } from '@/lib/content';
import ProjectsClient from '@/components/projects/ProjectsClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const title = locale === 'fr' ? 'Projets' : 'Projects';
  const description = locale === 'fr'
    ? 'Projets en apprentissage automatique, NLP et systèmes.'
    : 'Projects in machine learning, NLP, and systems.';
  return { title, description };
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const projects = getProjects(locale);
  return <ProjectsClient projects={projects} locale={locale} />;
}

import { getProjects, getProjectBySlug } from '@/lib/content';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { MDXRemote } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import type { Metadata } from 'next';
import { formatDate, getCategoryLabel } from '@/lib/utils';

export async function generateStaticParams() {
  const projects = getProjects('fr');
  return ['fr', 'en'].flatMap((locale) =>
    projects.map((project) => ({ locale, slug: project.slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const project = getProjectBySlug(slug, locale);
  if (!project) return {};
  return {
    title: project.title,
    description: project.excerpt,
    openGraph: {
      title: project.title,
      description: project.excerpt,
      locale: locale === 'fr' ? 'fr_FR' : 'en_US',
    },
  };
}

function statusLabel(status: string, locale: string): string {
  if (status === 'completed') return locale === 'fr' ? 'Terminé' : 'Completed';
  if (status === 'in-progress') return locale === 'fr' ? 'En cours' : 'In progress';
  return status;
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const project = getProjectBySlug(slug, locale);
  if (!project) notFound();
  if (project.blog_slug) redirect(`/${locale}/blog/${project.blog_slug}`);

  const back = locale === 'fr' ? 'Retour aux projets' : 'Back to projects';
  const repoLabel = locale === 'fr' ? 'Voir le dépôt' : 'View repository';
  const reportLabel = locale === 'fr' ? 'Lire le rapport' : 'Read the report';
  const demoLabel = locale === 'fr' ? 'Ouvrir le notebook' : 'Open the notebook';

  return (
    <div className="pt-20">
      <section className="border-b border-[var(--border-light)] bg-[var(--bg-secondary)] py-16">
        <div className="mx-auto max-w-3xl px-6 md:px-8">
          <Link
            href={`/${locale}/projects`}
            className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            ← {back}
          </Link>
          <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-[var(--text-secondary)]">
            <time>{formatDate(project.date, locale)}</time>
            {project.category && <span className="tag">{getCategoryLabel(project.category, locale)}</span>}
            {project.status && <span className="tag">{statusLabel(project.status, locale)}</span>}
          </div>
          <h1 className="text-3xl font-black leading-tight text-[var(--text-primary)] md:text-5xl">
            {project.title}
          </h1>
          <p className="mt-4 text-lg text-[var(--text-secondary)]">{project.excerpt}</p>
          {project.teaser && (
            <img
              src={project.teaser}
              alt={project.title}
              className="mt-8 w-full rounded-lg border border-[var(--border-light)] bg-[var(--bg-primary)] object-contain"
            />
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-medium)] bg-[var(--bg-primary)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-all hover:border-[var(--text-primary)]"
              >
                {repoLabel}
              </a>
            )}
            {project.report_url && (
              <a
                href={project.report_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--text-primary)] px-4 py-2 text-sm font-bold text-[var(--text-inverse)]"
              >
                {reportLabel}
              </a>
            )}
            {project.demo_url && (
              <a
                href={project.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-medium)] bg-[var(--bg-primary)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-all hover:border-[var(--text-primary)]"
              >
                {demoLabel}
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="py-16" style={{ background: 'var(--bg-primary)' }}>
        <div className="mx-auto max-w-3xl px-6 md:px-8">
          {project.technologies && project.technologies.length > 0 && (
            <div className="mb-8 flex flex-wrap gap-2">
              {project.technologies.map((tech) => (
                <span key={tech} className="tag">{tech}</span>
              ))}
            </div>
          )}
          <article className="prose max-w-none" style={{ color: 'var(--text-primary)' }}>
            <MDXRemote
              source={project.content}
              options={{ mdxOptions: { remarkPlugins: [remarkGfm] }, blockJS: false }}
            />
          </article>
        </div>
      </section>
    </div>
  );
}

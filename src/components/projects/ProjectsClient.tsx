'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import AnimatedSection from '@/components/shared/AnimatedSection';
import BlogCard from '@/components/blog/BlogCard';
import { BlogPost, Project } from '@/lib/types';
import { getCategoryLabel } from '@/lib/utils';

const categories = ['all', 'ai', 'nlp', 'ml', 'competition', 'internship', 'web'];

function blogPostFromProject(project: Project): BlogPost {
  return {
    slug: project.blog_slug || project.slug,
    title: project.title,
    date: project.date,
    categories: project.blogCategories ?? [],
    tags: project.tags ?? [],
    excerpt: project.excerpt,
    teaser: project.teaser,
    readingTime: project.readingTime,
    content: '',
  };
}

function statusLabel(status: string, locale: string): string {
  if (status === 'completed') return locale === 'fr' ? 'Terminé' : 'Completed';
  if (status === 'in-progress') return locale === 'fr' ? 'En cours' : 'In progress';
  return status;
}

export default function ProjectsClient({ projects, locale }: { projects: Project[]; locale: string }) {
  const [filter, setFilter] = useState('all');
  const t = locale === 'fr'
    ? { title: 'Portfolio - Projets', subtitle: 'Sélection de mes projets en intelligence artificielle, NLP et systèmes.', featured: 'Projets phares', featuredBadge: 'Phare', all: 'Tous les projets', total: 'Projets', completed: 'Terminés', empty: 'Aucun projet dans cette catégorie.', repo: 'Dépôt' }
    : { title: 'Portfolio - Projects', subtitle: 'A selection of my projects in artificial intelligence, NLP, and systems.', featured: 'Featured projects', featuredBadge: 'Featured', all: 'All projects', total: 'Projects', completed: 'Completed', empty: 'No projects in this category.', repo: 'Repository' };

  const filtered = filter === 'all' ? projects : projects.filter((p) => p.category === filter);

  return (
    <div className="pt-20">
      {/* Hero */}
      <section className="bg-[var(--bg-secondary)] py-16 border-b border-[var(--border-light)]">
        <div className="mx-auto max-w-6xl px-4 text-center md:px-8">
          <h1 className="mb-4 text-4xl font-black text-[var(--text-primary)] md:text-5xl">{t.title}</h1>
          <p className="text-lg text-[var(--text-secondary)]">{t.subtitle}</p>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-[var(--border-light)] bg-[var(--bg-secondary)] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-8 px-4">
          <div className="text-center">
            <div className="text-3xl font-black text-[var(--text-primary)]">{projects.length}</div>
            <div className="text-sm text-[var(--text-secondary)]">{t.total}</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-black text-[var(--text-primary)]">{projects.filter(p => p.featured).length}</div>
            <div className="text-sm text-[var(--text-secondary)]">{t.featured}</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-black text-[var(--text-primary)]">{projects.filter(p => p.status === 'completed').length}</div>
            <div className="text-sm text-[var(--text-secondary)]">{t.completed}</div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-[var(--bg-primary)] py-8">
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`rounded-lg px-5 py-2 text-sm font-bold transition-all ${
                  filter === cat
                    ? 'bg-[var(--text-primary)] text-[var(--text-inverse)]'
                    : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {getCategoryLabel(cat, locale)}
              </button>
            ))}
          </div>

          {/* Grid */}
          <motion.div layout className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filtered.map((project) => (
                <motion.div
                  key={project.slug}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                  className="h-full"
                >
                  {project.blog_slug ? (
                    <BlogCard post={blogPostFromProject(project)} locale={locale} />
                  ) : (
                  <div className="card group flex h-full flex-col overflow-hidden p-0">
                    <Link href={`/${locale}/projects/${project.slug}`} className="block flex-1">
                      {project.teaser ? (
                        <div className="h-44 w-full overflow-hidden border-b border-[var(--card-border)]">
                          <img src={project.teaser} alt="" className="h-full w-full object-cover object-top" />
                        </div>
                      ) : (
                      <div className="h-40 flex items-center justify-center border-b border-[var(--card-border)] bg-[var(--bg-secondary)]">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="48"
                          height="48"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="text-[var(--text-tertiary)]"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                      </div>
                      )}
                      <div className="p-6">
                        <div className="mb-3 flex items-center gap-2">
                          <span className="tag">
                            {getCategoryLabel(project.category, locale)}
                          </span>
                          {project.featured && (
                            <span className="text-xs font-medium text-[var(--text-secondary)]">{t.featuredBadge}</span>
                          )}
                          {project.status && project.status !== 'completed' && (
                            <span className="tag">{statusLabel(project.status, locale)}</span>
                          )}
                        </div>
                        <h3 className="mb-2 text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">{project.title}</h3>
                        <p className="mb-4 line-clamp-3 text-sm text-[var(--text-secondary)]">{project.excerpt}</p>
                        {project.technologies && (
                          <div className="mb-3 flex flex-wrap gap-1">
                            {project.technologies.slice(0, 4).map((t) => (
                              <span key={t} className="tag">{t}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </Link>
                    {project.github_url && (
                      <div className="px-6 pb-5">
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-[var(--accent-blue)] hover:underline"
                        >
                          {t.repo}
                        </a>
                      </div>
                    )}
                  </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
          {filtered.length === 0 && (
            <p className="mt-8 text-center text-[var(--text-tertiary)]">{t.empty}</p>
          )}
        </div>
      </section>
    </div>
  );
}

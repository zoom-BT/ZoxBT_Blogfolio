import Link from 'next/link';
import { BlogPost } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export default function BlogCard({ post, locale }: { post: BlogPost; locale: string }) {
  const read = locale === 'fr' ? 'Lire la suite' : 'Read more';

  return (
    <Link href={`/${locale}/blog/${post.slug}`} className="block h-full">
      <article className="card group h-full overflow-hidden">
        {post.teaser && (
          <div className="h-44 w-full overflow-hidden">
            <img src={post.teaser} alt={post.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
          </div>
        )}
        <div className="p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-tertiary)]">
            <time>{formatDate(post.date, locale)}</time>
            {post.categories?.map((cat) => (
              <span key={cat} className="tag">{cat}</span>
            ))}
          </div>
          <h2 className="mb-2 text-xl font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
            {post.title}
          </h2>
          <p className="mb-4 line-clamp-3 text-sm text-[var(--text-secondary)]">{post.excerpt}</p>
          <div className="flex items-center justify-between text-xs text-[var(--text-tertiary)]">
            <span>{post.readingTime}</span>
            <span className="font-medium text-[var(--accent-blue)]">{read} &rarr;</span>
          </div>
        </div>
      </article>
    </Link>
  );
}

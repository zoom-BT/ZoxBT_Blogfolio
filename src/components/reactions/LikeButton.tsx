'use client';

import type { ReactionsText } from '@/lib/reactions/text';

export default function LikeButton({
  count,
  liked,
  busy,
  onClick,
  t,
}: {
  count: number;
  liked: boolean;
  busy: boolean;
  onClick: () => void;
  t: ReactionsText;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-pressed={liked}
      aria-label={`${liked ? t.liked : t.like} (${count} ${t.likesLabel})`}
      className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
        liked
          ? 'border-[var(--accent-danger)] bg-[var(--accent-danger)] text-white'
          : 'border-[var(--border-light)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:border-[var(--accent-danger)] hover:text-[var(--accent-danger)]'
      }`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
        <path d="M12 20.5l-1.3-1.2C5.7 14.8 2.5 11.9 2.5 8.4 2.5 5.6 4.7 3.5 7.4 3.5c1.6 0 3.1.7 4.6 2.2 1.5-1.5 3-2.2 4.6-2.2 2.7 0 4.9 2.1 4.9 4.9 0 3.5-3.2 6.4-8.2 10.9L12 20.5z" strokeLinejoin="round" />
      </svg>
      <span>{liked ? t.liked : t.like}</span>
      <span className="tabular-nums">{count}</span>
    </button>
  );
}

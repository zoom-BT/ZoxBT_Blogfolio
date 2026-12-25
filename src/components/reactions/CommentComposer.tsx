'use client';

import { useId, type FormEvent } from 'react';
import type { ReactionsText } from '@/lib/reactions/text';
import { BODY_MAX } from '@/lib/reactions/types';

const COUNTER_FROM = 1800;

export default function CommentComposer({
  value,
  onChange,
  onSubmit,
  onCancel,
  busy,
  placeholder,
  submitLabel,
  error,
  autoFocus = false,
  t,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  busy: boolean;
  placeholder: string;
  submitLabel: string;
  error: string | null;
  autoFocus?: boolean;
  t: ReactionsText;
}) {
  const id = useId();
  const length = Array.from(value).length;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim()) onSubmit();
  };

  return (
    <form onSubmit={submit} className="space-y-2">
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={BODY_MAX}
        rows={3}
        autoFocus={autoFocus}
        className="w-full resize-y rounded-lg border border-[var(--border-light)] bg-[var(--bg-secondary)] px-4 py-3 text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-blue)]"
      />
      {error && (
        <p role="alert" className="text-sm text-[var(--accent-danger)]">
          {error}
        </p>
      )}
      <div className="flex items-center justify-end gap-3">
        {length >= COUNTER_FROM && (
          <span className="mr-auto text-xs tabular-nums text-[var(--text-tertiary)]">
            {BODY_MAX - length} {t.charactersLeft}
          </span>
        )}
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            {t.cancel}
          </button>
        )}
        <button
          type="submit"
          disabled={busy || !value.trim()}
          className="rounded-lg bg-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-[var(--text-inverse)] transition disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? t.publishing : submitLabel}
        </button>
      </div>
    </form>
  );
}

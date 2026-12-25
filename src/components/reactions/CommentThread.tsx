'use client';

import { useState } from 'react';
import { formatRelative } from '@/lib/reactions/time';
import type { ReactionsText } from '@/lib/reactions/text';
import type { Locale, PublicComment } from '@/lib/reactions/types';
import Avatar from './Avatar';
import CommentComposer from './CommentComposer';
import CommentText from './CommentText';

export interface ThreadActions {
  /** Returns an error message, or null when the edit was saved. */
  edit(id: number, body: string): Promise<string | null>;
  remove(id: number): Promise<string | null>;
  startReply(id: number): void;
  reply: {
    to: number | null;
    draft: string;
    setDraft(value: string): void;
    submit(): void;
    cancel(): void;
    busy: boolean;
    error: string | null;
  };
}

const linkButton =
  'text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:opacity-50';

function CommentItem({
  comment,
  locale,
  now,
  t,
  actions,
}: {
  comment: PublicComment;
  locale: Locale;
  now: Date;
  t: ReactionsText;
  actions: ThreadActions;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body ?? '');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isTopLevel = comment.parentId === null;

  const saveEdit = async () => {
    setBusy(true);
    const message = await actions.edit(comment.id, draft);
    setBusy(false);
    setError(message);
    if (!message) setEditing(false);
  };

  const confirmDelete = async () => {
    setBusy(true);
    const message = await actions.remove(comment.id);
    setBusy(false);
    setError(message);
    setConfirming(false);
  };

  const fullDate = new Date(comment.createdAt).toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  return (
    <li id={`commentaire-${comment.id}`} className="scroll-mt-24">
      <div className="flex gap-3">
        {comment.deleted || !comment.author ? (
          <span aria-hidden="true" className="h-9 w-9 shrink-0 rounded-full border border-dashed border-[var(--border-medium)]" />
        ) : (
          <Avatar name={comment.author.name} url={comment.author.avatarUrl} />
        )}
        <div className="min-w-0 flex-1">
          {comment.deleted || !comment.author ? (
            <p className="py-1 text-sm italic text-[var(--text-tertiary)]">{t.deletedComment}</p>
          ) : (
            <>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-semibold text-[var(--text-primary)]">{comment.author.name}</span>
                {comment.author.isOwner && (
                  <span className="rounded-full bg-[var(--text-primary)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--text-inverse)]">
                    {t.author}
                  </span>
                )}
                <time dateTime={comment.createdAt} title={fullDate} className="text-[var(--text-tertiary)]">
                  {formatRelative(comment.createdAt, now, locale)}
                </time>
                {comment.edited && <span className="text-[var(--text-tertiary)]">· {t.edited}</span>}
              </p>

              {editing ? (
                <div className="mt-2">
                  <CommentComposer
                    value={draft}
                    onChange={setDraft}
                    onSubmit={saveEdit}
                    onCancel={() => {
                      setEditing(false);
                      setDraft(comment.body ?? '');
                      setError(null);
                    }}
                    busy={busy}
                    placeholder={t.placeholder}
                    submitLabel={t.save}
                    error={error}
                    autoFocus
                    t={t}
                  />
                </div>
              ) : (
                <div className="mt-1">
                  <CommentText text={comment.body ?? ''} />
                </div>
              )}

              {!editing && (
                <div className="mt-2 flex flex-wrap items-center gap-4">
                  {isTopLevel && (
                    <button type="button" className={linkButton} onClick={() => actions.startReply(comment.id)}>
                      {t.reply}
                    </button>
                  )}
                  {comment.mine && !confirming && (
                    <>
                      <button type="button" className={linkButton} onClick={() => setEditing(true)}>
                        {t.edit}
                      </button>
                      <button type="button" className={linkButton} onClick={() => setConfirming(true)}>
                        {t.delete}
                      </button>
                    </>
                  )}
                  {confirming && (
                    <span className="flex items-center gap-3 text-xs">
                      <span className="text-[var(--text-secondary)]">{t.confirmDelete}</span>
                      <button type="button" className={`${linkButton} text-[var(--accent-danger)]`} disabled={busy} onClick={confirmDelete}>
                        {t.yes}
                      </button>
                      <button type="button" className={linkButton} onClick={() => setConfirming(false)}>
                        {t.no}
                      </button>
                    </span>
                  )}
                </div>
              )}
              {error && !editing && (
                <p role="alert" className="mt-1 text-sm text-[var(--accent-danger)]">
                  {error}
                </p>
              )}
            </>
          )}

          {comment.replies.length > 0 && (
            <ul className="mt-4 space-y-4 border-l border-[var(--border-light)] pl-4">
              {comment.replies.map((reply) => (
                <CommentItem key={reply.id} comment={reply} locale={locale} now={now} t={t} actions={actions} />
              ))}
            </ul>
          )}

          {isTopLevel && actions.reply.to === comment.id && (
            <div className="mt-4 border-l border-[var(--border-light)] pl-4">
              <CommentComposer
                value={actions.reply.draft}
                onChange={actions.reply.setDraft}
                onSubmit={actions.reply.submit}
                onCancel={actions.reply.cancel}
                busy={actions.reply.busy}
                placeholder={t.replyPlaceholder}
                submitLabel={t.publish}
                error={actions.reply.error}
                autoFocus
                t={t}
              />
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export default function CommentThread({
  comments,
  locale,
  now,
  t,
  actions,
}: {
  comments: PublicComment[];
  locale: Locale;
  now: Date;
  t: ReactionsText;
  actions: ThreadActions;
}) {
  return (
    <ul className="space-y-6">
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} locale={locale} now={now} t={t} actions={actions} />
      ))}
    </ul>
  );
}

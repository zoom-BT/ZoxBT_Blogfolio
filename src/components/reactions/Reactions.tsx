'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteComment,
  editComment,
  fetchReactions,
  postComment,
  setLike,
} from '@/lib/reactions/api-client';
import { PENDING_KEY, savePendingAction, takePendingAction, type PendingAction } from '@/lib/reactions/pending';
import { errorMessage, REACTIONS_TEXT } from '@/lib/reactions/text';
import type { Kind, Locale, ReactionsPayload } from '@/lib/reactions/types';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import CommentComposer from './CommentComposer';
import CommentThread, { type ThreadActions } from './CommentThread';
import LikeButton from './LikeButton';
import SignInDialog, { type DialogStep } from './SignInDialog';

type Status = 'loading' | 'unavailable' | 'ready';

function scrollToComment(id: number) {
  window.setTimeout(() => {
    document.getElementById(`commentaire-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 50);
}

/**
 * Likes and comments under a publication. Loaded after the page, so the page stays static and
 * readable even when Supabase is paused. Signing in is asked only to like or comment.
 */
export default function Reactions({ kind, slug, locale }: { kind: Kind; slug: string; locale: Locale }) {
  const target = useMemo(() => ({ kind, slug }), [kind, slug]);
  const t = REACTIONS_TEXT[locale];

  const [status, setStatus] = useState<Status>('loading');
  const [data, setData] = useState<ReactionsPayload | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [notice, setNotice] = useState<string | null>(null);

  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const [liking, setLiking] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; step: DialogStep }>({ open: false, step: 'choice' });

  const dataRef = useRef<ReactionsPayload | null>(null);
  dataRef.current = data;

  const refresh = useCallback(async (): Promise<ReactionsPayload | null> => {
    const result = await fetchReactions(target);
    setNow(new Date());
    if (result.ok) {
      setData(result.data);
      setStatus('ready');
      return result.data;
    }
    if (!dataRef.current) setStatus('unavailable');
    else setNotice(errorMessage(result.code, locale));
    return null;
  }, [target, locale]);

  // First load, and the message left by a failed Google sign-in.
  useEffect(() => {
    void refresh();
    const params = new URLSearchParams(window.location.search);
    if (params.get('connexion') === 'echec') {
      setNotice(t.googleFailed);
      window.sessionStorage.removeItem(PENDING_KEY);
      params.delete('connexion');
      const query = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    }
  }, [refresh, t.googleFailed]);

  // Signing in or out in this tab (or another one) changes what the visitor may do.
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      const { data: listener } = createBrowserSupabase().auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') void refresh();
      });
      unsubscribe = () => listener.subscription.unsubscribe();
    } catch {
      // Supabase not configured: the block already shows that reactions are unavailable.
    }
    return () => unsubscribe?.();
  }, [refresh]);

  const openDialog = (step: DialogStep) => setDialog({ open: true, step });

  /** True when the visitor may act now; otherwise keeps the action for after sign-in and opens the dialog. */
  const ready = (pending: PendingAction | null): boolean => {
    setNotice(null);
    const viewer = data?.viewer;
    if (!viewer || viewer.needsProfile) {
      if (pending) savePendingAction(window.sessionStorage, target, pending, Date.now());
      openDialog(viewer ? 'name' : 'choice');
      return false;
    }
    if (viewer.blocked) {
      setNotice(errorMessage('blocked', locale));
      return false;
    }
    return true;
  };

  const applyLike = useCallback(
    async (liked: boolean) => {
      const current = dataRef.current;
      if (!current) return;
      const previous = current.likes;
      setLiking(true);
      setData({ ...current, likes: { liked, count: Math.max(0, previous.count + (liked === previous.liked ? 0 : liked ? 1 : -1)) } });
      const result = await setLike(target, liked);
      setLiking(false);
      const latest = dataRef.current;
      if (!latest) return;
      if (result.ok) setData({ ...latest, likes: result.data.likes });
      else {
        setData({ ...latest, likes: previous });
        setNotice(errorMessage(result.code, locale));
      }
    },
    [target, locale],
  );

  const publish = useCallback(
    async (body: string, parentId: number | null): Promise<string | null> => {
      const result = await postComment(target, body, parentId);
      if (!result.ok) return errorMessage(result.code, locale);
      await refresh();
      scrollToComment(result.data.id);
      return null;
    },
    [target, locale, refresh],
  );

  // After sign-in (Google round trip or email code), finish what the visitor had started.
  useEffect(() => {
    const viewer = data?.viewer;
    if (!viewer || viewer.blocked) return;
    if (viewer.needsProfile) {
      // Back from Google without a usable name: ask for one, the action waits in storage.
      if (window.sessionStorage.getItem(PENDING_KEY)) setDialog({ open: true, step: 'name' });
      return;
    }
    const pending = takePendingAction(window.sessionStorage, target, Date.now());
    if (!pending) return;
    if (pending.type === 'like') {
      void applyLike(true);
      return;
    }
    const { body, parentId } = pending;
    void (async () => {
      setPosting(true);
      const error = await publish(body, parentId);
      setPosting(false);
      if (parentId === null) {
        setDraft(error ? body : '');
        setPostError(error);
      } else {
        setReplyTo(error ? parentId : null);
        setReplyDraft(error ? body : '');
        setReplyError(error);
      }
    })();
  }, [data?.viewer, target, applyLike, publish]);

  const onLike = () => {
    if (!data || !ready({ type: 'like' })) return;
    void applyLike(!data.likes.liked);
  };

  const onPublish = async () => {
    setPostError(null);
    if (!ready({ type: 'comment', body: draft, parentId: null })) return;
    setPosting(true);
    const error = await publish(draft, null);
    setPosting(false);
    if (error) setPostError(error);
    else setDraft('');
  };

  const actions: ThreadActions = {
    async edit(id, body) {
      const result = await editComment(id, body);
      if (!result.ok) return errorMessage(result.code, locale);
      await refresh();
      return null;
    },
    async remove(id) {
      const result = await deleteComment(id);
      if (!result.ok) return errorMessage(result.code, locale);
      await refresh();
      return null;
    },
    startReply(id) {
      if (!ready(null)) return;
      setReplyTo(id);
      setReplyError(null);
    },
    reply: {
      to: replyTo,
      draft: replyDraft,
      setDraft: setReplyDraft,
      busy: replying,
      error: replyError,
      cancel() {
        setReplyTo(null);
        setReplyError(null);
      },
      async submit() {
        if (replyTo === null) return;
        setReplyError(null);
        if (!ready({ type: 'comment', body: replyDraft, parentId: replyTo })) return;
        setReplying(true);
        const error = await publish(replyDraft, replyTo);
        setReplying(false);
        if (error) setReplyError(error);
        else {
          setReplyDraft('');
          setReplyTo(null);
        }
      },
    },
  };

  const closeDialog = () => {
    setDialog((d) => ({ ...d, open: false }));
    // Closed without signing in: forget the action, so it does not fire unexpectedly later.
    if (!dataRef.current?.viewer) window.sessionStorage.removeItem(PENDING_KEY);
  };

  const signOut = async () => {
    try {
      await createBrowserSupabase().auth.signOut();
    } finally {
      await refresh();
    }
  };

  const viewer = data?.viewer ?? null;

  return (
    <section id="reactions" aria-labelledby="reactions-title" className="scroll-mt-24 border-t border-[var(--border-light)] pt-8">
      {status === 'loading' && <p className="text-sm text-[var(--text-secondary)]">{t.loading}</p>}

      {status === 'unavailable' && (
        <>
          <h2 id="reactions-title" className="text-xl font-bold text-[var(--text-primary)]">
            {t.commentsTitle}
          </h2>
          <p role="status" className="mt-3 text-sm text-[var(--text-secondary)]">
            {errorMessage('unavailable', locale)}
          </p>
        </>
      )}

      {status === 'ready' && data && (
        <>
          <div className="flex justify-center">
            <LikeButton count={data.likes.count} liked={data.likes.liked} busy={liking} onClick={onLike} t={t} />
          </div>

          <h2 id="reactions-title" className="mt-10 text-xl font-bold text-[var(--text-primary)]">
            {t.commentsTitle} <span className="text-[var(--text-tertiary)]">({data.commentCount})</span>
          </h2>

          {notice && (
            <p role="alert" className="mt-3 rounded-lg border border-[var(--border-light)] bg-[var(--bg-secondary)] px-4 py-2 text-sm text-[var(--text-secondary)]">
              {notice}
            </p>
          )}

          <div className="mt-4">
            {viewer?.blocked ? (
              <p className="text-sm text-[var(--text-secondary)]">{errorMessage('blocked', locale)}</p>
            ) : (
              <CommentComposer
                value={draft}
                onChange={setDraft}
                onSubmit={onPublish}
                busy={posting}
                placeholder={t.placeholder}
                submitLabel={t.publish}
                error={postError}
                t={t}
              />
            )}
            {viewer && !viewer.needsProfile && (
              <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-[var(--text-secondary)]">
                <span>
                  {t.signedInAs} <strong className="text-[var(--text-primary)]">{viewer.displayName}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <button type="button" onClick={() => openDialog('name')} className="underline underline-offset-2 hover:text-[var(--text-primary)]">
                  {t.changeName}
                </button>
                <span aria-hidden="true">·</span>
                <button type="button" onClick={signOut} className="underline underline-offset-2 hover:text-[var(--text-primary)]">
                  {t.signOut}
                </button>
              </p>
            )}
          </div>

          <div className="mt-8">
            {data.comments.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">{t.empty}</p>
            ) : (
              <CommentThread comments={data.comments} locale={locale} now={now} t={t} actions={actions} />
            )}
          </div>
        </>
      )}

      <SignInDialog
        open={dialog.open}
        initialStep={dialog.step}
        initialName={viewer?.displayName ?? ''}
        locale={locale}
        t={t}
        onClose={closeDialog}
        onSignedIn={async () => {
          const latest = await refresh();
          return latest?.viewer?.needsProfile ? 'name' : 'done';
        }}
        onNameSaved={async () => {
          await refresh();
        }}
      />
    </section>
  );
}

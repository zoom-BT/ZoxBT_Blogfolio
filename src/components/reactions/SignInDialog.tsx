'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { saveDisplayName } from '@/lib/reactions/api-client';
import { errorMessage, visitorAuthErrorMessage, type ReactionsText } from '@/lib/reactions/text';
import type { Locale } from '@/lib/reactions/types';
import { createBrowserSupabase } from '@/lib/supabase/browser';

export type DialogStep = 'choice' | 'email' | 'code' | 'name';

const inputClass =
  'w-full rounded-lg border border-[var(--border-light)] bg-[var(--bg-secondary)] px-4 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--accent-blue)]';
const primaryButton =
  'w-full rounded-lg bg-[var(--text-primary)] px-4 py-2.5 font-semibold text-[var(--text-inverse)] transition disabled:cursor-wait disabled:opacity-60';
const secondaryButton =
  'flex w-full items-center justify-center gap-3 rounded-lg border border-[var(--border-light)] bg-[var(--bg-secondary)] px-4 py-2.5 font-semibold text-[var(--text-primary)] transition hover:border-[var(--text-primary)] disabled:opacity-60';
const textButton = 'text-sm font-medium text-[var(--text-secondary)] underline underline-offset-2 hover:text-[var(--text-primary)]';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/**
 * The sign-in dialog of the reactions block: Google, or a 6-digit code by email, then a display name
 * when the account has none. Native <dialog>: Escape closes it and focus goes back where it was.
 */
export default function SignInDialog({
  open,
  initialStep,
  initialName,
  locale,
  t,
  onClose,
  onSignedIn,
  onNameSaved,
}: {
  open: boolean;
  initialStep: DialogStep;
  initialName: string;
  locale: Locale;
  t: ReactionsText;
  /** 'dismissed' when the visitor closed it (× or Escape), 'done' once signed in or named. */
  onClose: (reason: 'dismissed' | 'done') => void;
  /** Called once the email code is accepted. Resolves to 'name' when a display name is still needed. */
  onSignedIn: () => Promise<'name' | 'done'>;
  onNameSaved: () => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<DialogStep>(initialStep);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setStep(initialStep);
      setName(initialName);
      setError(null);
      setCode('');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, initialStep, initialName]);

  const google = async () => {
    setBusy(true);
    setError(null);
    const next = `${window.location.pathname}#reactions`;
    const { error: oauthError } = await createBrowserSupabase().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (oauthError) {
      setBusy(false);
      setError(visitorAuthErrorMessage(oauthError, 'google', locale));
    }
  };

  const sendCode = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error: sendError } = await createBrowserSupabase().auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    if (sendError) {
      setError(visitorAuthErrorMessage(sendError, 'email', locale));
      return;
    }
    setStep('code');
  };

  const verifyCode = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error: verifyError } = await createBrowserSupabase().auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'email',
    });
    if (verifyError) {
      setBusy(false);
      setError(visitorAuthErrorMessage(verifyError, 'code', locale));
      return;
    }
    const nextStep = await onSignedIn();
    setBusy(false);
    if (nextStep === 'name') setStep('name');
    else onClose('done');
  };

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await saveDisplayName(name);
    if (!result.ok) {
      setBusy(false);
      setError(errorMessage(result.code, locale));
      return;
    }
    await onNameSaved();
    setBusy(false);
    onClose('done');
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose('dismissed');
      }}
      onClose={() => {
        // Closed by the browser itself while still meant to be open.
        if (open) onClose('dismissed');
      }}
      aria-labelledby="signin-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[var(--border-light)] bg-[var(--bg-primary)] p-0 text-[var(--text-primary)] shadow-2xl backdrop:bg-black/50"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="signin-title" className="text-lg font-bold">
            {step === 'name' ? t.nameTitle : t.dialogTitle}
          </h2>
          <button
            type="button"
            onClick={() => onClose('dismissed')}
            aria-label={t.close}
            className="-mr-2 -mt-1 rounded-lg px-2 py-1 text-xl leading-none text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            ×
          </button>
        </div>

        {step === 'choice' && (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">{t.dialogIntro}</p>
            <button type="button" onClick={google} disabled={busy} className={secondaryButton}>
              <GoogleIcon />
              {t.continueWithGoogle}
            </button>
            <button type="button" onClick={() => setStep('email')} disabled={busy} className={secondaryButton}>
              {t.emailCode}
            </button>
            <p className="pt-1 text-center">
              <a href={`/${locale}/privacy`} className={textButton}>
                {t.privacyLink}
              </a>
            </p>
          </div>
        )}

        {step === 'email' && (
          <form onSubmit={sendCode} className="mt-4 space-y-4">
            <div>
              <label htmlFor="signin-email" className="mb-1.5 block text-sm font-medium">
                {t.emailLabel}
              </label>
              <input
                id="signin-email"
                type="email"
                required
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy ? t.sending : t.sendCode}
            </button>
            <button type="button" onClick={() => setStep('choice')} className={textButton}>
              {t.back}
            </button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={verifyCode} className="mt-4 space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              {t.codeSentTo} <strong className="text-[var(--text-primary)]">{email.trim()}</strong>
            </p>
            <div>
              <label htmlFor="signin-code" className="mb-1.5 block text-sm font-medium">
                {t.codeLabel}
              </label>
              <input
                id="signin-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className={`${inputClass} text-center text-xl tracking-[0.4em]`}
              />
            </div>
            <button type="submit" disabled={busy || code.length !== 6} className={primaryButton}>
              {busy ? t.verifying : t.verify}
            </button>
            <button type="button" onClick={() => setStep('email')} className={textButton}>
              {t.otherAddress}
            </button>
          </form>
        )}

        {step === 'name' && (
          <form onSubmit={saveName} className="mt-3 space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">{t.nameHint}</p>
            <div>
              <label htmlFor="signin-name" className="mb-1.5 block text-sm font-medium">
                {t.nameLabel}
              </label>
              <input
                id="signin-name"
                required
                minLength={2}
                maxLength={40}
                autoComplete="nickname"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
            <button type="submit" disabled={busy || name.trim().length < 2} className={primaryButton}>
              {t.save}
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="mt-4 text-sm text-[var(--accent-danger)]">
            {error}
          </p>
        )}
      </div>
    </dialog>
  );
}

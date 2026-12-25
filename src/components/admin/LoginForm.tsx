'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { loginErrorMessage } from '@/lib/auth/login-errors';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const inputClass =
  'w-full rounded-lg border border-[var(--border-light)] bg-[var(--bg-secondary)] px-4 py-2.5 text-[var(--text-primary)] outline-none focus:border-[var(--accent-blue)]';
const buttonClass =
  'w-full rounded-lg bg-[var(--text-primary)] px-4 py-2.5 font-semibold text-[var(--text-inverse)] transition disabled:cursor-wait disabled:opacity-60';

export default function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sendCode = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error: sendError } = await createBrowserSupabase().auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (sendError) {
      setError(loginErrorMessage(sendError, 'email'));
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
      setError(loginErrorMessage(verifyError, 'code'));
      return;
    }
    router.replace('/admin');
    router.refresh();
  };

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-bold">Connexion admin</h1>

      {step === 'email' ? (
        <form onSubmit={sendCode} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium">
              Adresse email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? 'Envoi...' : 'Recevoir un code'}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="mt-6 space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Un code à 6 chiffres vient d&apos;être envoyé à {email.trim()}.
          </p>
          <div>
            <label htmlFor="admin-code" className="mb-1.5 block text-sm font-medium">
              Code reçu par email
            </label>
            <input
              id="admin-code"
              type="text"
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className={`${inputClass} font-mono text-lg tracking-[0.4em]`}
            />
          </div>
          <button type="submit" disabled={busy || code.length !== 6} className={buttonClass}>
            {busy ? 'Vérification...' : 'Se connecter'}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep('email');
              setCode('');
              setError(null);
            }}
            className="w-full text-sm text-[var(--text-secondary)] underline"
          >
            Changer d&apos;adresse ou renvoyer un code
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-[var(--accent-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

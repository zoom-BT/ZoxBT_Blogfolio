import { UNREACHABLE_MESSAGE } from '@/lib/analytics/labels';

export const SMTP_FAILURE_MESSAGE =
  "L'email n'a pas pu partir. Vérifiez l'envoi d'emails (SMTP Gmail) dans Supabase, puis réessayez.";

/** Network failure (status 0), gateway errors and Cloudflare-range statuses, which is what a paused or down project returns. */
export function isUnreachable(status: number): boolean {
  return status === 0 || status === 502 || status === 503 || status === 504 || status >= 520;
}

/** Supabase answers 500 "Error sending magic link email" when its SMTP settings fail. */
export function isSmtpFailure(message: string | undefined): boolean {
  return /error sending .*email/i.test(message ?? '');
}

/**
 * Message shown on the sign-in page. Refusals stay vague on purpose (never say whether the address is the admin's).
 * A failed email send (Supabase answers 500 "Error sending magic link email") points to the SMTP settings,
 * and only a paused or unreachable Supabase gets the "paused" message.
 */
export function loginErrorMessage(
  error: { name?: string; status?: number; message?: string },
  step: 'email' | 'code',
): string {
  if (isSmtpFailure(error.message)) return SMTP_FAILURE_MESSAGE;
  if (isUnreachable(error.status ?? 0)) return UNREACHABLE_MESSAGE;
  return step === 'email' ? 'Adresse non autorisée ou envoi impossible.' : 'Code invalide ou expiré.';
}

import { UNREACHABLE_MESSAGE } from '@/lib/analytics/labels';

/**
 * Message shown on the sign-in page. Refusals stay vague on purpose (never say whether the address is the admin's),
 * but a paused or unreachable Supabase gets the clear message, since retrying the code would never help.
 */
export function loginErrorMessage(error: { name?: string; status?: number }, step: 'email' | 'code'): string {
  const status = error.status ?? 0;
  if (error.name === 'AuthRetryableFetchError' || status === 0 || status >= 500) return UNREACHABLE_MESSAGE;
  return step === 'email' ? 'Adresse non autorisée ou envoi impossible.' : 'Code invalide ou expiré.';
}

import { describe, expect, it } from 'vitest';
import { UNREACHABLE_MESSAGE } from '@/lib/analytics/labels';
import { loginErrorMessage, SMTP_FAILURE_MESSAGE } from './login-errors';

describe('loginErrorMessage', () => {
  it('adresse refusée ou envoi impossible : message vague, sans dire lequel', () => {
    expect(loginErrorMessage({ name: 'AuthApiError', status: 422 }, 'email')).toBe('Adresse non autorisée ou envoi impossible.');
    expect(loginErrorMessage({ name: 'AuthApiError', status: 429 }, 'email')).toBe('Adresse non autorisée ou envoi impossible.');
  });

  it('code refusé', () => {
    expect(loginErrorMessage({ name: 'AuthApiError', status: 403 }, 'code')).toBe('Code invalide ou expiré.');
  });

  it("échec d'envoi de l'email (SMTP) : ne pas parler de pause, pointer vers les réglages d'envoi", () => {
    const smtp = { name: 'AuthRetryableFetchError', status: 500, message: 'Error sending magic link email' };
    expect(loginErrorMessage(smtp, 'email')).toBe(SMTP_FAILURE_MESSAGE);
  });

  it('Supabase en pause ou injoignable : message clair, aux deux étapes', () => {
    expect(loginErrorMessage({ name: 'AuthRetryableFetchError', status: 0 }, 'email')).toBe(UNREACHABLE_MESSAGE);
    expect(loginErrorMessage({ name: 'AuthUnknownError', status: 540 }, 'code')).toBe(UNREACHABLE_MESSAGE);
    expect(loginErrorMessage({ name: 'AuthApiError', status: 503 }, 'email')).toBe(UNREACHABLE_MESSAGE);
  });
});

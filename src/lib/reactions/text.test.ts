import { describe, expect, it } from 'vitest';
import { errorMessage, REACTIONS_TEXT, visitorAuthErrorMessage } from './text';
import { ERROR_CODES } from './types';

function allStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
}

describe('textes des réactions', () => {
  it('donne un message pour chaque erreur, dans les deux langues', () => {
    for (const code of ERROR_CODES) {
      expect(errorMessage(code, 'fr')).toMatch(/\S/);
      expect(errorMessage(code, 'en')).toMatch(/\S/);
    }
  });

  it('a les mêmes libellés en français et en anglais', () => {
    expect(Object.keys(REACTIONS_TEXT.en).sort()).toEqual(Object.keys(REACTIONS_TEXT.fr).sort());
  });

  it('n’emploie aucun tiret cadratin', () => {
    const texts = [
      ...allStrings(REACTIONS_TEXT),
      ...ERROR_CODES.flatMap((code) => [errorMessage(code, 'fr'), errorMessage(code, 'en')]),
      ...(['email', 'code', 'google'] as const).flatMap((step) =>
        [{ status: 429 }, { status: 0 }, { status: 400 }, { status: 500, message: 'Error sending magic link email' }].flatMap(
          (error) => [visitorAuthErrorMessage(error, step, 'fr'), visitorAuthErrorMessage(error, step, 'en')],
        ),
      ),
    ];
    for (const text of texts) expect(text).not.toContain('—');
  });
});

describe('visitorAuthErrorMessage', () => {
  it('demande de patienter après trop de demandes', () => {
    expect(visitorAuthErrorMessage({ status: 429 }, 'email', 'fr')).toMatch(/patientez/i);
    expect(visitorAuthErrorMessage({ status: 429 }, 'email', 'en')).toMatch(/wait/i);
  });

  it('dit que l’email n’a pas pu partir', () => {
    const error = { status: 500, message: 'Error sending magic link email' };
    expect(visitorAuthErrorMessage(error, 'email', 'fr')).toMatch(/n'a pas pu partir/);
    expect(visitorAuthErrorMessage(error, 'email', 'en')).toMatch(/could not be sent/);
  });

  it('dit que le service ne répond pas', () => {
    expect(visitorAuthErrorMessage({ status: 0 }, 'email', 'fr')).toMatch(/ne répond pas/);
    expect(visitorAuthErrorMessage({ status: 503 }, 'code', 'en')).toMatch(/not responding/);
  });

  it('parle d’un code invalide à l’étape du code', () => {
    expect(visitorAuthErrorMessage({ status: 403 }, 'code', 'fr')).toBe('Code invalide ou expiré.');
    expect(visitorAuthErrorMessage({ status: 403 }, 'code', 'en')).toBe('Invalid or expired code.');
  });
});

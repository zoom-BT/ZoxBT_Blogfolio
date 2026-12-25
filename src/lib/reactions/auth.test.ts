import { describe, expect, it } from 'vitest';
import { profileFromProvider, safeNextPath } from './auth';

describe('safeNextPath', () => {
  it('garde un chemin du site, avec requête et ancre', () => {
    expect(safeNextPath('/fr/blog/x#reactions')).toBe('/fr/blog/x#reactions');
    expect(safeNextPath('/en/research/y?a=1')).toBe('/en/research/y?a=1');
  });

  it('renvoie sur /fr pour tout ce qui pourrait mener ailleurs', () => {
    for (const raw of [null, '', '/', '//evil.com', 'https://evil.com', '/\\evil.com', 'javascript:alert(1)', 'fr/blog', '/\t/evil.com', '/fr\n/x']) {
      expect(safeNextPath(raw)).toBe('/fr');
    }
  });
});

describe('profileFromProvider', () => {
  it('reprend le nom et la photo Google', () => {
    expect(
      profileFromProvider({ full_name: 'Awa Ndiaye', avatar_url: 'https://lh3.googleusercontent.com/a/x' }, false),
    ).toEqual({ displayName: 'Awa Ndiaye', avatarUrl: 'https://lh3.googleusercontent.com/a/x' });
  });

  it('prend name si full_name manque, et picture si avatar_url manque', () => {
    expect(profileFromProvider({ name: 'Jean', picture: 'https://lh3.googleusercontent.com/b' }, false)).toEqual({
      displayName: 'Jean',
      avatarUrl: 'https://lh3.googleusercontent.com/b',
    });
  });

  it('coupe un nom trop long à 40 caractères', () => {
    const result = profileFromProvider({ full_name: 'a'.repeat(60) }, false);
    expect(result?.displayName).toBe('a'.repeat(40));
  });

  it('ne crée pas de profil pour un nom réservé ou absent', () => {
    expect(profileFromProvider({ full_name: 'Balbino Tchoutzine' }, false)).toBeNull();
    expect(profileFromProvider({}, false)).toBeNull();
  });

  it('accepte le nom de Balbino pour son propre compte', () => {
    expect(profileFromProvider({ full_name: 'Balbino Tchoutzine' }, true)?.displayName).toBe('Balbino Tchoutzine');
  });

  it('ignore une photo qui n’est pas en https', () => {
    expect(profileFromProvider({ full_name: 'Awa', avatar_url: 'http://x/y' }, false)?.avatarUrl).toBeNull();
    expect(profileFromProvider({ full_name: 'Awa', avatar_url: 'javascript:alert(1)' }, false)?.avatarUrl).toBeNull();
  });
});

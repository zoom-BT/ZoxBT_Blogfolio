import { describe, expect, it } from 'vitest';
import { publicationPath } from './types';
import {
  parseBlockedFlag,
  parseCommentBody,
  parseCommentId,
  parseDisplayName,
  parseModerationAction,
  parseTarget,
  parseUserId,
} from './validate';

describe('publicationPath', () => {
  it('construit le chemin de la publication dans la langue donnée', () => {
    expect(publicationPath('research', 'mci-dementia-prediction', 'en')).toBe('/en/research/mci-dementia-prediction');
    expect(publicationPath('blog', 'tunezine-ai', 'fr')).toBe('/fr/blog/tunezine-ai');
  });
});

describe('parseTarget', () => {
  it('accepte une rubrique connue et un slug simple', () => {
    expect(parseTarget('blog', 'introduction-nlp-langues-africaines')).toEqual({
      kind: 'blog',
      slug: 'introduction-nlp-langues-africaines',
    });
  });

  it('refuse les rubriques inconnues et les slugs suspects', () => {
    expect(parseTarget('certifications', 'x')).toBeNull();
    expect(parseTarget('blog', '../etc')).toBeNull();
    expect(parseTarget('blog', 'A')).toBeNull();
    expect(parseTarget('blog', 'a'.repeat(201))).toBeNull();
    expect(parseTarget(1, null)).toBeNull();
  });
});

describe('parseCommentBody', () => {
  it('retire les espaces autour', () => {
    expect(parseCommentBody('  Bonjour  ')).toBe('Bonjour');
  });

  it('refuse un texte vide ou fait d’espaces', () => {
    expect(parseCommentBody('   \n ')).toBeNull();
    expect(parseCommentBody('')).toBeNull();
  });

  it('accepte 2000 caractères et refuse 2001', () => {
    expect(parseCommentBody('a'.repeat(2000))).toBe('a'.repeat(2000));
    expect(parseCommentBody('a'.repeat(2001))).toBeNull();
  });

  it('compte un emoji pour un caractère', () => {
    expect(parseCommentBody('😀'.repeat(2000))).toBe('😀'.repeat(2000));
  });

  it('garde le HTML tel quel, comme du texte', () => {
    expect(parseCommentBody('<script>alert(1)</script>')).toBe('<script>alert(1)</script>');
  });

  it('refuse ce qui n’est pas une chaîne', () => {
    expect(parseCommentBody(42)).toBeNull();
    expect(parseCommentBody(null)).toBeNull();
  });
});

describe('parseDisplayName', () => {
  it('nettoie les espaces', () => {
    expect(parseDisplayName('  Awa   Ndiaye ', false)).toEqual({ ok: true, name: 'Awa Ndiaye' });
  });

  it('refuse un nom trop court, trop long ou qui ressemble à une adresse email', () => {
    expect(parseDisplayName('A', false)).toEqual({ ok: false, error: 'invalid_name' });
    expect(parseDisplayName('a'.repeat(41), false)).toEqual({ ok: false, error: 'invalid_name' });
    expect(parseDisplayName('awa@mail.com', false)).toEqual({ ok: false, error: 'invalid_name' });
    expect(parseDisplayName(12, false)).toEqual({ ok: false, error: 'invalid_name' });
  });

  it('refuse les noms réservés aux autres comptes', () => {
    for (const name of ['Balbino', 'balbino T.', 'ZOXBT fan', 'Tchoutzïne']) {
      expect(parseDisplayName(name, false)).toEqual({ ok: false, error: 'reserved_name' });
    }
  });

  it('laisse Balbino utiliser son nom', () => {
    expect(parseDisplayName('Balbino', true)).toEqual({ ok: true, name: 'Balbino' });
  });
});

describe('parseCommentId', () => {
  it('accepte un entier positif, en chaîne ou en nombre', () => {
    expect(parseCommentId('12')).toBe(12);
    expect(parseCommentId(12)).toBe(12);
  });

  it('refuse le reste', () => {
    for (const raw of ['0', '-3', '1.5', '12abc', '9007199254740993', '', null, 1.5, -1]) {
      expect(parseCommentId(raw)).toBeNull();
    }
  });
});

describe('parseUserId', () => {
  it('accepte un uuid et le met en minuscules', () => {
    expect(parseUserId('0F8FAD5B-D9CB-469F-A165-70867728950E')).toBe('0f8fad5b-d9cb-469f-a165-70867728950e');
  });

  it('refuse le reste', () => {
    expect(parseUserId('abc')).toBeNull();
    expect(parseUserId(null)).toBeNull();
  });
});

describe('parseModerationAction et parseBlockedFlag', () => {
  it('lit une action de modération connue', () => {
    expect(parseModerationAction({ action: 'masquer' })).toBe('masquer');
    expect(parseModerationAction({ action: 'reafficher' })).toBe('reafficher');
    expect(parseModerationAction({ action: 'supprimer' })).toBeNull();
    expect(parseModerationAction(null)).toBeNull();
  });

  it('lit un drapeau de blocage booléen', () => {
    expect(parseBlockedFlag({ blocked: false })).toBe(false);
    expect(parseBlockedFlag({ blocked: true })).toBe(true);
    expect(parseBlockedFlag({ blocked: 'oui' })).toBeNull();
    expect(parseBlockedFlag('x')).toBeNull();
  });
});

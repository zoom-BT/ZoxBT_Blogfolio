import { describe, expect, it } from 'vitest';
import { splitLinks } from './linkify';

describe('splitLinks', () => {
  it('fait un lien d’une adresse web et laisse la ponctuation au texte', () => {
    expect(splitLinks('Voir https://github.com/zoom-BT, merci.')).toEqual([
      { type: 'text', value: 'Voir ' },
      { type: 'link', value: 'https://github.com/zoom-BT', href: 'https://github.com/zoom-BT' },
      { type: 'text', value: ', merci.' },
    ]);
  });

  it('retire une parenthèse fermante qui n’appartient pas au lien', () => {
    expect(splitLinks('http://a.b/c?d=1).')).toEqual([
      { type: 'link', value: 'http://a.b/c?d=1', href: 'http://a.b/c?d=1' },
      { type: 'text', value: ').' },
    ]);
  });

  it('garde une parenthèse qui ferme une parenthèse du lien', () => {
    expect(splitLinks('https://en.wikipedia.org/wiki/A_(b)')).toEqual([
      { type: 'link', value: 'https://en.wikipedia.org/wiki/A_(b)', href: 'https://en.wikipedia.org/wiki/A_(b)' },
    ]);
  });

  it('ne fait jamais de lien javascript: ou data:', () => {
    expect(splitLinks('javascript:alert(1)')).toEqual([{ type: 'text', value: 'javascript:alert(1)' }]);
    expect(splitLinks('data:text/html,x')).toEqual([{ type: 'text', value: 'data:text/html,x' }]);
  });

  it('laisse le HTML comme du texte', () => {
    expect(splitLinks('<b>gras</b>')).toEqual([{ type: 'text', value: '<b>gras</b>' }]);
  });

  it('renvoie un tableau vide pour un texte vide', () => {
    expect(splitLinks('')).toEqual([]);
  });
});

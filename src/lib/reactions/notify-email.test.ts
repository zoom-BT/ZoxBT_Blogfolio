import { describe, expect, it } from 'vitest';
import { buildNotificationEmail } from './notify-email';

const base = {
  to: 'tchoutzine@gmail.com',
  siteUrl: 'https://zoxbt.is-a.dev',
  title: 'Introduction au NLP',
  kind: 'blog' as const,
  slug: 'introduction-nlp-langues-africaines',
  commentId: 42,
  authorName: 'Awa',
  authorEmail: 'awa@x.com',
  body: 'Très clair, merci !',
  parentBody: null,
  createdAt: new Date('2026-12-26T14:05:00.000Z'),
};

describe('buildNotificationEmail', () => {
  it('annonce un nouveau commentaire', () => {
    const mail = buildNotificationEmail(base);
    expect(mail.to).toBe('tchoutzine@gmail.com');
    expect(mail.subject).toBe('Nouveau commentaire sur « Introduction au NLP »');
  });

  it('donne l’auteur, son adresse, le texte, les liens et l’heure de Douala', () => {
    const { text } = buildNotificationEmail(base);
    expect(text).toContain('Awa');
    expect(text).toContain('awa@x.com');
    expect(text).toContain('Très clair, merci !');
    expect(text).toContain('Blog');
    expect(text).toContain('https://zoxbt.is-a.dev/fr/blog/introduction-nlp-langues-africaines#commentaire-42');
    expect(text).toContain('https://zoxbt.is-a.dev/admin/commentaires');
    expect(text.replace(/[\u00a0\u202f]/g, ' ')).toContain('26/12/2026 15:05');
  });

  it('annonce une réponse avec le début du commentaire d’origine', () => {
    const parentBody = 'a'.repeat(200);
    const mail = buildNotificationEmail({ ...base, parentBody });
    expect(mail.subject).toBe('Nouvelle réponse sur « Introduction au NLP »');
    expect(mail.text).toContain(`${'a'.repeat(120)}...`);
    expect(mail.text).not.toContain('a'.repeat(121));
  });

  it('cite un parent court en entier, sans points de suspension', () => {
    const mail = buildNotificationEmail({ ...base, parentBody: 'Question courte' });
    expect(mail.text).toContain('Question courte');
    expect(mail.text).not.toContain('Question courte...');
  });

  it('nomme la rubrique recherche', () => {
    const { text } = buildNotificationEmail({ ...base, kind: 'research', slug: 'mci-dementia-prediction' });
    expect(text).toContain('Recherche');
    expect(text).toContain('https://zoxbt.is-a.dev/fr/research/mci-dementia-prediction#commentaire-42');
  });

  it('n’emploie aucun tiret cadratin', () => {
    const mail = buildNotificationEmail({ ...base, parentBody: 'x' });
    expect(mail.subject).not.toContain('—');
    expect(mail.text).not.toContain('—');
  });
});

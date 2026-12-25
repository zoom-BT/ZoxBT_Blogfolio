import { publicationPath, type Kind, type NotificationEmail } from './types';

const SECTION_NAMES: Record<Kind, string> = { blog: 'Blog', research: 'Recherche', projects: 'Projets' };
const EXCERPT_MAX = 120;

function excerpt(text: string): string {
  const chars = Array.from(text);
  return chars.length > EXCERPT_MAX ? `${chars.slice(0, EXCERPT_MAX).join('')}...` : text;
}

function doualaTime(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Douala' }).format(date);
}

/** The plain text email sent to the owner for each new comment or reply (not for his own). */
export function buildNotificationEmail(input: {
  to: string;
  siteUrl: string;
  title: string;
  kind: Kind;
  slug: string;
  commentId: number;
  authorName: string;
  authorEmail: string;
  body: string;
  parentBody: string | null;
  createdAt: Date;
}): NotificationEmail {
  const isReply = input.parentBody !== null;
  const subject = `${isReply ? 'Nouvelle réponse' : 'Nouveau commentaire'} sur « ${input.title} »`;
  const link = `${input.siteUrl}${publicationPath(input.kind, input.slug, 'fr')}#commentaire-${input.commentId}`;

  const lines = [
    `${input.authorName} (${input.authorEmail}) a ${isReply ? 'répondu' : 'commenté'} le ${doualaTime(input.createdAt)}.`,
    `Publication : ${input.title} (${SECTION_NAMES[input.kind]})`,
    '',
  ];
  if (input.parentBody !== null) lines.push('En réponse à :', `> ${excerpt(input.parentBody)}`, '');
  lines.push(input.body, '', `Voir sur le site : ${link}`, `Modérer : ${input.siteUrl}/admin/commentaires`);

  return { to: input.to, subject, text: lines.join('\n') };
}

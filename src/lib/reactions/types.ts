/** Sections whose publications can be liked and commented on. The value is also the URL segment. */
export const KINDS = ['blog', 'research', 'projects'] as const;
export type Kind = (typeof KINDS)[number];
export type Locale = 'fr' | 'en';

/** One publication, shared by its French and English pages. */
export interface Target {
  kind: Kind;
  slug: string;
}

export const BODY_MAX = 2000;
export const NAME_MIN = 2;
export const NAME_MAX = 40;
/** Refused as a display name for every account but the owner's, so nobody can pass for him. */
export const RESERVED_NAMES = ['balbino', 'tchoutzine', 'zoxbt'] as const;
/** Per account, deleted comments included. The owner is exempt. */
export const COMMENT_LIMITS = [
  { windowMs: 600_000, max: 5 },
  { windowMs: 86_400_000, max: 30 },
] as const;

export const ERROR_CODES = [
  'unauthorized',
  'profile_required',
  'blocked',
  'not_found',
  'bad_request',
  'invalid_body',
  'invalid_parent',
  'invalid_name',
  'reserved_name',
  'forbidden',
  'rate_limited',
  'unavailable',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface Profile {
  userId: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  blockedAt: string | null;
}

/** A comment as read from the database for a thread, with its author. Server side only: holds the email. */
export interface CommentRow {
  id: number;
  parentId: number | null;
  userId: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  hiddenAt: string | null;
  deletedAt: string | null;
  author: { displayName: string; avatarUrl: string | null; email: string; blockedAt: string | null };
}

/** One comment looked up by id, enough to check a reply, an edit or a deletion. */
export interface CommentRecord {
  id: number;
  kind: Kind;
  slug: string;
  parentId: number | null;
  userId: string;
  body: string;
  hiddenAt: string | null;
  deletedAt: string | null;
  authorBlocked: boolean;
}

export interface NewComment {
  kind: Kind;
  slug: string;
  parentId: number | null;
  userId: string;
  body: string;
}

/** A comment as sent to the browser. Never holds an email address or an account id. */
export interface PublicComment {
  id: number;
  parentId: number | null;
  /** Shown as "Comment deleted", kept only so that its replies still make sense. */
  deleted: boolean;
  body: string | null;
  author: { name: string; avatarUrl: string | null; isOwner: boolean } | null;
  createdAt: string;
  edited: boolean;
  mine: boolean;
  replies: PublicComment[];
}

export interface Viewer {
  needsProfile: boolean;
  displayName: string | null;
  avatarUrl: string | null;
  isOwner: boolean;
  blocked: boolean;
}

export interface ReactionsPayload {
  likes: { count: number; liked: boolean };
  comments: PublicComment[];
  commentCount: number;
  viewer: Viewer | null;
}

export interface NotificationEmail {
  to: string;
  subject: string;
  text: string;
}

export function publicationPath(kind: Kind, slug: string, locale: Locale): string {
  return `/${locale}/${kind}/${slug}`;
}

import { isAdminEmail } from '@/lib/auth/admin';
import { profileFromProvider } from './auth';
import { buildNotificationEmail } from './notify-email';
import { buildThread } from './thread';
import {
  COMMENT_LIMITS,
  type CommentRecord,
  type CommentRow,
  type ErrorCode,
  type Kind,
  type NewComment,
  type NotificationEmail,
  type Profile,
  type ReactionsPayload,
  type Target,
} from './types';
import { parseCommentBody, parseCommentId, parseDisplayName, parseTarget } from './validate';

export interface SessionUser {
  id: string;
  email: string | null;
}

export interface ReactionsDeps {
  adminEmail: string;
  siteUrl: string;
  now(): Date;
  getSessionUser(): Promise<SessionUser | null>;
  publicationTitle(kind: Kind, slug: string): string | null;
  getProfile(userId: string): Promise<Profile | null>;
  /** Upsert on the account id. */
  saveProfile(p: { userId: string; email: string; displayName: string; avatarUrl: string | null }): Promise<void>;
  listThread(kind: Kind, slug: string): Promise<CommentRow[]>;
  countLikes(kind: Kind, slug: string): Promise<number>;
  hasLiked(kind: Kind, slug: string, userId: string): Promise<boolean>;
  /** Idempotent: liking twice leaves one like. */
  setLike(kind: Kind, slug: string, userId: string, liked: boolean): Promise<void>;
  countCommentsSince(userId: string, since: Date): Promise<number>;
  getComment(id: number): Promise<CommentRecord | null>;
  insertComment(c: NewComment): Promise<{ id: number }>;
  updateCommentBody(id: number, body: string, editedAt: Date): Promise<void>;
  /** Sets deleted_at and empties the text. */
  softDeleteComment(id: number, deletedAt: Date): Promise<void>;
  /** Must not delay the response (the real one hands the email to waitUntil). */
  notify(mail: NotificationEmail): void;
}

export interface HandlerResult {
  status: number;
  body: unknown;
}

const STATUS: Record<ErrorCode, number> = {
  bad_request: 400,
  invalid_body: 400,
  invalid_parent: 400,
  invalid_name: 400,
  reserved_name: 400,
  unauthorized: 401,
  blocked: 403,
  forbidden: 403,
  not_found: 404,
  profile_required: 409,
  rate_limited: 429,
  unavailable: 503,
};

function fail(code: ErrorCode): HandlerResult {
  return { status: STATUS[code], body: { error: code } };
}

function ok(body: unknown): HandlerResult {
  return { status: 200, body };
}

function field(body: unknown, key: string): unknown {
  return body !== null && typeof body === 'object' ? (body as Record<string, unknown>)[key] : undefined;
}

/** A broken or expired session counts as signed out. */
async function sessionUser(deps: ReactionsDeps): Promise<SessionUser | null> {
  try {
    return await deps.getSessionUser();
  } catch {
    return null;
  }
}

/** Any unexpected failure of the database means the reactions are unavailable, never a crash. */
async function guarded(run: () => Promise<HandlerResult>): Promise<HandlerResult> {
  try {
    return await run();
  } catch {
    return fail('unavailable');
  }
}

type Actor = { user: SessionUser; profile: Profile; isOwner: boolean };

/** Signed in, with a display name, not blocked: the conditions to like, comment or edit. */
async function activeActor(deps: ReactionsDeps): Promise<Actor | HandlerResult> {
  const user = await sessionUser(deps);
  if (!user) return fail('unauthorized');
  const profile = await deps.getProfile(user.id);
  if (!profile) return fail('profile_required');
  if (profile.blockedAt) return fail('blocked');
  return { user, profile, isOwner: isAdminEmail(user.email, deps.adminEmail) };
}

/** Each check returns either its value or the error response to send back. */
function isFailure<T extends object>(value: T | HandlerResult): value is HandlerResult {
  return 'status' in value;
}

function existingTarget(body: unknown, deps: ReactionsDeps): Target | HandlerResult {
  const target = parseTarget(field(body, 'kind'), field(body, 'slug'));
  if (!target) return fail('bad_request');
  if (deps.publicationTitle(target.kind, target.slug) === null) return fail('not_found');
  return target;
}

export async function handleGetReactions(
  q: { kind: string | null; slug: string | null },
  deps: ReactionsDeps,
): Promise<HandlerResult> {
  return guarded(async () => {
    const target = existingTarget(q, deps);
    if (isFailure(target)) return target;
    const user = await sessionUser(deps);
    const [rows, count, profile, liked] = await Promise.all([
      deps.listThread(target.kind, target.slug),
      deps.countLikes(target.kind, target.slug),
      user ? deps.getProfile(user.id) : Promise.resolve(null),
      user ? deps.hasLiked(target.kind, target.slug, user.id) : Promise.resolve(false),
    ]);
    const thread = buildThread(rows, { viewerId: user?.id ?? null, adminEmail: deps.adminEmail });
    const payload: ReactionsPayload = {
      likes: { count, liked },
      comments: thread.comments,
      commentCount: thread.count,
      viewer: user
        ? {
            needsProfile: profile === null,
            displayName: profile?.displayName ?? null,
            avatarUrl: profile?.avatarUrl ?? null,
            isOwner: isAdminEmail(user.email, deps.adminEmail),
            blocked: Boolean(profile?.blockedAt),
          }
        : null,
    };
    return ok(payload);
  });
}

export async function handleSetLike(body: unknown, deps: ReactionsDeps): Promise<HandlerResult> {
  return guarded(async () => {
    const actor = await activeActor(deps);
    if (isFailure(actor)) return actor;
    const target = existingTarget(body, deps);
    if (isFailure(target)) return target;
    const liked = field(body, 'liked');
    if (typeof liked !== 'boolean') return fail('bad_request');
    await deps.setLike(target.kind, target.slug, actor.user.id, liked);
    const count = await deps.countLikes(target.kind, target.slug);
    return ok({ likes: { count, liked } });
  });
}

function isValidParent(parent: CommentRecord | null, target: Target): parent is CommentRecord {
  return (
    parent !== null &&
    parent.kind === target.kind &&
    parent.slug === target.slug &&
    parent.parentId === null &&
    parent.hiddenAt === null &&
    parent.deletedAt === null &&
    !parent.authorBlocked
  );
}

async function isRateLimited(userId: string, deps: ReactionsDeps): Promise<boolean> {
  const now = deps.now().getTime();
  for (const limit of COMMENT_LIMITS) {
    if ((await deps.countCommentsSince(userId, new Date(now - limit.windowMs))) >= limit.max) return true;
  }
  return false;
}

export async function handleCreateComment(body: unknown, deps: ReactionsDeps): Promise<HandlerResult> {
  return guarded(async () => {
    const actor = await activeActor(deps);
    if (isFailure(actor)) return actor;
    const target = existingTarget(body, deps);
    if (isFailure(target)) return target;
    const text = parseCommentBody(field(body, 'body'));
    if (text === null) return fail('invalid_body');

    const rawParent = field(body, 'parentId');
    let parent: CommentRecord | null = null;
    if (rawParent !== undefined && rawParent !== null) {
      const parentId = parseCommentId(rawParent);
      if (parentId === null) return fail('invalid_parent');
      const found = await deps.getComment(parentId);
      if (!isValidParent(found, target)) return fail('invalid_parent');
      parent = found;
    }

    if (!actor.isOwner && (await isRateLimited(actor.user.id, deps))) return fail('rate_limited');

    const { id } = await deps.insertComment({
      kind: target.kind,
      slug: target.slug,
      parentId: parent?.id ?? null,
      userId: actor.user.id,
      body: text,
    });

    if (!actor.isOwner) {
      try {
        deps.notify(
          buildNotificationEmail({
            to: deps.adminEmail,
            siteUrl: deps.siteUrl,
            title: deps.publicationTitle(target.kind, target.slug) ?? target.slug,
            kind: target.kind,
            slug: target.slug,
            commentId: id,
            authorName: actor.profile.displayName,
            authorEmail: actor.profile.email || actor.user.email || '',
            body: text,
            parentBody: parent?.body ?? null,
            createdAt: deps.now(),
          }),
        );
      } catch {
        // The comment is saved: a failed notification must not undo it.
      }
    }
    return ok({ id });
  });
}

/** The visitor's own comment, still visible: the only one they may edit or delete. */
async function ownComment(rawId: string, deps: ReactionsDeps, user: SessionUser): Promise<CommentRecord | HandlerResult> {
  const id = parseCommentId(rawId);
  if (id === null) return fail('not_found');
  const comment = await deps.getComment(id);
  if (!comment || comment.hiddenAt !== null || comment.deletedAt !== null) return fail('not_found');
  if (comment.userId !== user.id) return fail('forbidden');
  return comment;
}

export async function handleEditComment(rawId: string, body: unknown, deps: ReactionsDeps): Promise<HandlerResult> {
  return guarded(async () => {
    const user = await sessionUser(deps);
    if (!user) return fail('unauthorized');
    const comment = await ownComment(rawId, deps, user);
    if (isFailure(comment)) return comment;
    const profile = await deps.getProfile(user.id);
    if (!profile) return fail('profile_required');
    if (profile.blockedAt) return fail('blocked');
    const text = parseCommentBody(field(body, 'body'));
    if (text === null) return fail('invalid_body');
    await deps.updateCommentBody(comment.id, text, deps.now());
    return ok({ ok: true });
  });
}

export async function handleDeleteComment(rawId: string, deps: ReactionsDeps): Promise<HandlerResult> {
  return guarded(async () => {
    const user = await sessionUser(deps);
    if (!user) return fail('unauthorized');
    const comment = await ownComment(rawId, deps, user);
    if (isFailure(comment)) return comment;
    await deps.softDeleteComment(comment.id, deps.now());
    return ok({ ok: true });
  });
}

export async function handleSaveProfile(body: unknown, deps: ReactionsDeps): Promise<HandlerResult> {
  return guarded(async () => {
    const user = await sessionUser(deps);
    if (!user) return fail('unauthorized');
    const parsed = parseDisplayName(field(body, 'displayName'), isAdminEmail(user.email, deps.adminEmail));
    if (!parsed.ok) return fail(parsed.error);
    const existing = await deps.getProfile(user.id);
    await deps.saveProfile({
      userId: user.id,
      email: user.email ?? existing?.email ?? '',
      displayName: parsed.name,
      avatarUrl: existing?.avatarUrl ?? null,
    });
    return ok({ ok: true });
  });
}

/** After Google sign-in: create the profile from the Google name and photo, unless one exists. */
export async function ensureProfileFromProvider(
  user: SessionUser & { metadata: Record<string, unknown> },
  deps: Pick<ReactionsDeps, 'adminEmail' | 'getProfile' | 'saveProfile'>,
): Promise<void> {
  if (await deps.getProfile(user.id)) return;
  const fromProvider = profileFromProvider(user.metadata, isAdminEmail(user.email, deps.adminEmail));
  if (!fromProvider) return;
  await deps.saveProfile({ userId: user.id, email: user.email ?? '', ...fromProvider });
}

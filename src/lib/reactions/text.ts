import { isSmtpFailure, isUnreachable } from '@/lib/auth/login-errors';
import type { ErrorCode, Locale } from './types';

/** Every visible text of the reactions block and of the sign-in dialog. */
export interface ReactionsText {
  like: string;
  liked: string;
  likesLabel: string;
  commentsTitle: string;
  placeholder: string;
  replyPlaceholder: string;
  publish: string;
  publishing: string;
  reply: string;
  edit: string;
  save: string;
  cancel: string;
  delete: string;
  confirmDelete: string;
  yes: string;
  no: string;
  edited: string;
  author: string;
  deletedComment: string;
  signedInAs: string;
  changeName: string;
  signOut: string;
  empty: string;
  loading: string;
  charactersLeft: string;
  googleFailed: string;
  dialogTitle: string;
  dialogIntro: string;
  continueWithGoogle: string;
  emailCode: string;
  emailLabel: string;
  sendCode: string;
  sending: string;
  codeSentTo: string;
  codeLabel: string;
  verify: string;
  verifying: string;
  otherAddress: string;
  nameTitle: string;
  nameHint: string;
  nameLabel: string;
  privacyLink: string;
  close: string;
  back: string;
}

export const REACTIONS_TEXT: Record<Locale, ReactionsText> = {
  fr: {
    like: "J'aime",
    liked: "Vous aimez",
    likesLabel: "mentions J'aime",
    commentsTitle: 'Commentaires',
    placeholder: 'Écrire un commentaire...',
    replyPlaceholder: 'Écrire une réponse...',
    publish: 'Publier',
    publishing: 'Publication...',
    reply: 'Répondre',
    edit: 'Modifier',
    save: 'Enregistrer',
    cancel: 'Annuler',
    delete: 'Supprimer',
    confirmDelete: 'Supprimer ce commentaire ?',
    yes: 'Oui',
    no: 'Non',
    edited: 'modifié',
    author: 'Auteur',
    deletedComment: 'Commentaire supprimé',
    signedInAs: 'Connecté en tant que',
    changeName: 'Modifier mon nom',
    signOut: 'Se déconnecter',
    empty: 'Aucun commentaire pour le moment. Soyez le premier à réagir.',
    loading: 'Chargement des réactions...',
    charactersLeft: 'caractères restants',
    googleFailed: 'La connexion avec Google a échoué. Réessayez.',
    dialogTitle: 'Connectez-vous pour réagir',
    dialogIntro: 'La lecture reste libre. Un compte sert seulement à commenter et à liker.',
    continueWithGoogle: 'Continuer avec Google',
    emailCode: 'Recevoir un code par email',
    emailLabel: 'Adresse email',
    sendCode: 'Recevoir le code',
    sending: 'Envoi...',
    codeSentTo: "Un code à 6 chiffres vient d'être envoyé à",
    codeLabel: 'Code reçu',
    verify: 'Valider',
    verifying: 'Vérification...',
    otherAddress: "Changer d'adresse",
    nameTitle: "Votre nom tel qu'il apparaîtra",
    nameHint: 'Entre 2 et 40 caractères. Votre adresse email ne sera jamais affichée.',
    nameLabel: 'Nom affiché',
    privacyLink: 'Ce que deviennent vos données',
    close: 'Fermer',
    back: 'Retour',
  },
  en: {
    like: 'Like',
    liked: 'Liked',
    likesLabel: 'likes',
    commentsTitle: 'Comments',
    placeholder: 'Write a comment...',
    replyPlaceholder: 'Write a reply...',
    publish: 'Post',
    publishing: 'Posting...',
    reply: 'Reply',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    confirmDelete: 'Delete this comment?',
    yes: 'Yes',
    no: 'No',
    edited: 'edited',
    author: 'Author',
    deletedComment: 'Comment deleted',
    signedInAs: 'Signed in as',
    changeName: 'Change my name',
    signOut: 'Sign out',
    empty: 'No comments yet. Be the first to react.',
    loading: 'Loading reactions...',
    charactersLeft: 'characters left',
    googleFailed: 'Google sign-in failed. Please try again.',
    dialogTitle: 'Sign in to react',
    dialogIntro: 'Reading stays open to everyone. An account is only needed to comment and like.',
    continueWithGoogle: 'Continue with Google',
    emailCode: 'Get a code by email',
    emailLabel: 'Email address',
    sendCode: 'Send the code',
    sending: 'Sending...',
    codeSentTo: 'A 6-digit code was just sent to',
    codeLabel: 'Code',
    verify: 'Confirm',
    verifying: 'Checking...',
    otherAddress: 'Use another address',
    nameTitle: 'Your name as it will appear',
    nameHint: 'Between 2 and 40 characters. Your email address is never shown.',
    nameLabel: 'Display name',
    privacyLink: 'What happens to your data',
    close: 'Close',
    back: 'Back',
  },
};

const ERROR_MESSAGES: Record<Locale, Record<ErrorCode, string>> = {
  fr: {
    unauthorized: 'Connectez-vous pour continuer.',
    profile_required: "Choisissez d'abord votre nom affiché.",
    blocked: 'Votre compte ne peut plus commenter ni liker.',
    not_found: "Ce commentaire ou cette publication n'existe plus.",
    bad_request: "La demande n'a pas pu être traitée. Rechargez la page.",
    invalid_body: 'Un commentaire doit faire entre 1 et 2000 caractères.',
    invalid_parent: 'On ne peut plus répondre à ce commentaire.',
    invalid_name: 'Le nom doit faire entre 2 et 40 caractères, sans adresse email.',
    reserved_name: 'Ce nom est réservé. Choisissez-en un autre.',
    forbidden: 'Vous ne pouvez modifier que vos propres commentaires.',
    rate_limited: 'Vous avez beaucoup commenté en peu de temps. Réessayez un peu plus tard.',
    unavailable: 'Les réactions sont indisponibles pour le moment.',
  },
  en: {
    unauthorized: 'Sign in to continue.',
    profile_required: 'Choose your display name first.',
    blocked: 'Your account can no longer comment or like.',
    not_found: 'This comment or publication no longer exists.',
    bad_request: 'The request could not be processed. Reload the page.',
    invalid_body: 'A comment must be 1 to 2000 characters long.',
    invalid_parent: 'This comment can no longer be replied to.',
    invalid_name: 'The name must be 2 to 40 characters, with no email address.',
    reserved_name: 'This name is reserved. Please choose another one.',
    forbidden: 'You can only change your own comments.',
    rate_limited: 'You have commented a lot in a short time. Please try again a little later.',
    unavailable: 'Reactions are unavailable right now.',
  },
};

const AUTH_MESSAGES: Record<Locale, Record<'smtp' | 'rate' | 'unreachable' | 'email' | 'code' | 'google', string>> = {
  fr: {
    smtp: "L'email n'a pas pu partir. Réessayez dans quelques minutes.",
    rate: 'Trop de demandes. Patientez une minute avant de réessayer.',
    unreachable: 'Le service de connexion ne répond pas pour le moment. Réessayez plus tard.',
    email: 'Adresse invalide ou envoi impossible.',
    code: 'Code invalide ou expiré.',
    google: 'La connexion avec Google a échoué. Réessayez.',
  },
  en: {
    smtp: 'The email could not be sent. Try again in a few minutes.',
    rate: 'Too many attempts. Wait a minute before trying again.',
    unreachable: 'The sign-in service is not responding right now. Try again later.',
    email: 'Invalid address, or the email could not be sent.',
    code: 'Invalid or expired code.',
    google: 'Google sign-in failed. Please try again.',
  },
};

export function errorMessage(code: ErrorCode, locale: Locale): string {
  return ERROR_MESSAGES[locale][code];
}

/** Message for a failed visitor sign-in step (Supabase Auth error). */
export function visitorAuthErrorMessage(
  error: { status?: number; message?: string },
  step: 'email' | 'code' | 'google',
  locale: Locale,
): string {
  const messages = AUTH_MESSAGES[locale];
  if (isSmtpFailure(error.message)) return messages.smtp;
  if (error.status === 429) return messages.rate;
  if (isUnreachable(error.status ?? 0)) return messages.unreachable;
  return messages[step];
}

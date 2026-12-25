# Commentaires et likes des visiteurs connectés : plan de construction

> **Pour les agents :** sous-skill requise : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans pour exécuter ce plan tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** remplacer Giscus et le faux bouton like par des commentaires (un niveau de réponses) et de vrais likes, réservés aux visiteurs connectés par Google ou par code email, avec un email à Balbino pour chaque commentaire et un onglet de modération dans l'admin.

**Architecture :** les pages de publication restent générées à l'avance. Un composant client charge les réactions après la page via `GET /api/reactions`. Chaque action passe par une route du site qui vérifie la session Supabase (cookies), contrôle les données dans une logique pure à dépendances injectées (`handlers.ts`), écrit en base avec la clé secrète et programme l'email de notification (`waitUntil`, Gmail SMTP). Les tables restent fermées au public. La connexion Google revient par `/auth/callback`, la connexion par email se fait sur place avec un code à 6 chiffres.

**Pile technique :** Next.js 16.1.6 (App Router), React 19, Tailwind 4, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), `@vercel/functions` (`waitUntil`), `nodemailer`, Vitest.

**Spec :** `docs/superpowers/specs/2026-12-26-visitor-comments-likes-design.md`

## Contraintes globales

- Branche `feat/comments-likes`, partie de `feat/visitor-analytics`. Jamais de commit sur `main`, jamais de push ni de fusion sans l'accord explicite de Balbino. Avant la tâche 1, demander à Balbino s'il veut fusionner `feat/visitor-analytics` dans `main` maintenant (skill finishing-a-development-branch) ; si oui, rebaser ensuite `feat/comments-likes` sur `main`.
- **Commits au nom de Balbino uniquement : aucune ligne `Co-Authored-By`, aucune mention de Claude.** Format : `feat:`, `fix:`, `test:`, `docs:`, `chore:`.
- Tout ce que fixe le plan des statistiques reste vrai : `src/app/api/**` et `src/app/auth/**` sont des segments statiques (prioritaires sur `[locale]`) ; `cookies()` et les `params` des routes sont asynchrones (`{ params }: { params: Promise<{ id: string }> }`) ; les modules purs testés n'importent ni `server-only`, ni `next/headers`, ni un client Supabase ; tout module qui touche la clé secrète ou le mot de passe SMTP commence par `import 'server-only'`.
- Tables `profiles`, `comments`, `likes` : sécurité au niveau des lignes activée, aucune règle, accès uniquement par `createAdminClient()` (clé secrète).
- L'adresse email d'un visiteur n'apparaît dans aucune réponse des routes publiques, ni dans le HTML public. Elle n'est lue que par l'admin et l'email de notification.
- Rubriques : `blog`, `research`, `projects`. Un fil = rubrique + slug, partagé entre `fr` et `en`. Le bloc s'affiche sur le blog et la recherche ; les projets sont acceptés par le serveur mais le bloc n'y est pas monté (pages « Coming Soon »).
- Limites : texte de 1 à 2000 caractères (comptés en points de code, après `trim`) ; nom d'affichage de 2 à 40 caractères ; 5 commentaires par 10 minutes et 30 par 24 heures par compte, supprimés compris, Balbino exempté.
- Noms réservés, refusés pour tout autre compte que celui de `ADMIN_EMAIL` : `balbino`, `tchoutzine`, `zoxbt`, contenus n'importe où dans le nom, sans tenir compte des majuscules ni des accents.
- Nouvelles variables : `SMTP_USER`, `SMTP_APP_PASSWORD` (serveur uniquement). Sans elles, aucun email de notification n'est envoyé et tout le reste fonctionne.
- Si Supabase est absent, en pause ou injoignable : la page de publication s'affiche normalement, le bloc affiche « Les réactions sont indisponibles pour le moment. » (« Reactions are unavailable right now. »), les routes répondent `503 { error: 'unavailable' }`.
- Textes visibles en français et en anglais selon la langue de la page (admin et email en français seulement) ; skill `blog-writing-style` : aucun tiret cadratin `—`.
- Le texte des commentaires n'est jamais injecté comme HTML (pas de `dangerouslySetInnerHTML`) : rendu en éléments React à partir de `splitLinks`.
- Chaque tâche qui touche `src/app`, `src/components` ou `next.config.ts` se termine par `npm run build` sans erreur. Chaque tâche se termine par `npm test` entièrement vert (99 tests aujourd'hui).

## Points de vigilance

1. **Retour Google détourné** : `next=//evil.com`, `next=https://evil.com`, `next=/\evil.com`, `next=javascript:alert(1)` doivent tous renvoyer sur `/fr`. Test : tâche 1 (`safeNextPath`).
2. **Réponse fabriquée à la main** : `parentId` d'une réponse (réponse à une réponse), d'un commentaire d'une autre publication, d'un commentaire masqué, supprimé, d'un auteur bloqué ou inexistant → `400 invalid_parent`, rien n'est écrit. Test : tâche 5 (`handleCreateComment`).
3. **Double clic ou requête rejouée sur « J'aime »** : le navigateur envoie l'état voulu (`liked: true/false`), jamais un basculement ; deux envois `true` laissent un seul like. Tests : tâche 5 (`handleSetLike` transmet l'état demandé), tâche 3 (insertion avec `ignoreDuplicates`, vérifiée à l'essai complet).
4. **Supabase en pause pendant la lecture d'un article** : `503`, réponse non JSON ou réseau coupé → code `unavailable` côté navigateur, message dans le bloc, article intact. Tests : tâche 5 (dépendance qui rejette → 503), tâche 7 (`api-client` avec un `fetch` factice).
5. **Texte hostile** : `<script>alert(1)</script>` gardé tel quel comme texte, `javascript:` et `data:` jamais transformés en lien, 2001 caractères refusés, texte fait d'espaces refusé, emoji compté pour un caractère. Tests : tâche 1 (`parseCommentBody`), tâche 2 (`splitLinks`).

## Décisions du plan (écarts assumés par rapport à la spec)

- **Adresse email dans `profiles`** : la spec ne la liste pas dans les colonnes, mais elle prévoit l'adresse dans l'admin et dans l'email de notification, et le badge « Auteur » dépend d'elle. Le profil la copie depuis la session à chaque enregistrement. Elle n'est jamais renvoyée par une route publique.
- **Like envoyé comme un état (`liked: true/false`)** plutôt qu'un basculement : un double clic ou une requête rejouée ne peut pas annuler le like.
- **`**` à la fin des adresses de retour Supabase** : sans lui, Supabase refuserait l'adresse qui porte le paramètre `next`.
- **Pas d'adresse email comme nom d'affichage** (`@` refusé) : un visiteur ne publie pas son adresse par mégarde.
- **« Répondre » déconnecté** ouvre la fenêtre de connexion ; une fois connecté, le visiteur clique à nouveau sur « Répondre » (pas d'action en attente pour l'ouverture d'une zone de réponse).

---

## Structure des fichiers

```
supabase/migrations/003_comments_likes.sql   tables profiles, comments, likes ; contrainte d'un seul niveau
docs/setup/commentaires-et-likes.md          guide de mise en place pour Balbino
.env.example                                 + SMTP_USER, SMTP_APP_PASSWORD
next.config.ts                               fichiers MDX embarqués dans les routes /api
src/lib/reactions/
  types.ts           rubriques, limites, types partagés, publicationPath (pur)
  validate.ts        contrôle des données reçues (pur)
  auth.ts            safeNextPath, profil tiré de Google (pur)
  thread.ts          construction du fil public (pur)
  linkify.ts         découpe texte / liens (pur)
  time.ts            dates relatives fr / en (pur)
  publications.ts    titre d'une publication existante, correspondance exacte du slug
  notify-email.ts    contenu de l'email à Balbino (pur)
  mailer.ts          envoi Gmail SMTP (serveur)
  handlers.ts        logique des routes publiques, dépendances injectées (pur)
  deps.ts            dépendances réelles, Supabase (serveur)
  text.ts            textes du bloc et messages d'erreur fr / en (pur)
  pending.ts         action en attente pendant la connexion (pur)
  api-client.ts      appels du navigateur vers les routes (pur, fetch injectable)
  admin-list.ts      liste de modération et publications les plus likées (pur)
  admin-queries.ts   lectures et écritures de l'admin (serveur)
src/app/api/reactions/route.ts            GET
src/app/api/likes/route.ts                POST
src/app/api/comments/route.ts             POST
src/app/api/comments/[id]/route.ts        PATCH, DELETE
src/app/api/profile/route.ts              POST
src/app/api/admin/comments/[id]/route.ts  PATCH (masquer, réafficher), DELETE
src/app/api/admin/users/[id]/route.ts     PATCH (bloquer, débloquer)
src/app/auth/callback/route.ts            GET, retour de Google
src/app/admin/commentaires/page.tsx       onglet Commentaires
src/components/reactions/
  Reactions.tsx  LikeButton.tsx  CommentThread.tsx  CommentComposer.tsx  SignInDialog.tsx  CommentText.tsx  Avatar.tsx
src/components/admin/AdminTabs.tsx  CommentModeration.tsx
Supprimés : src/components/blog/CommentSection.tsx, src/components/blog/LikeButton.tsx, paquet @giscus/react
```

---

### Task 1: Types, validation et aides de connexion

**Fichiers :**
- Créer : `src/lib/reactions/types.ts`, `validate.ts`, `validate.test.ts`, `auth.ts`, `auth.test.ts`

**Interfaces :**
- Consomme : `isAdminEmail` (`src/lib/auth/admin.ts`).
- Produit :
  ```ts
  // types.ts
  export const KINDS = ['blog', 'research', 'projects'] as const;
  export type Kind = (typeof KINDS)[number];
  export type Locale = 'fr' | 'en';
  export interface Target { kind: Kind; slug: string }
  export const BODY_MAX = 2000, NAME_MIN = 2, NAME_MAX = 40;
  export const RESERVED_NAMES = ['balbino', 'tchoutzine', 'zoxbt'] as const;
  export const COMMENT_LIMITS = [{ windowMs: 600_000, max: 5 }, { windowMs: 86_400_000, max: 30 }] as const;
  export type ErrorCode = 'unauthorized' | 'profile_required' | 'blocked' | 'not_found' | 'bad_request'
    | 'invalid_body' | 'invalid_parent' | 'invalid_name' | 'reserved_name' | 'forbidden' | 'rate_limited' | 'unavailable';
  export interface Profile { userId: string; email: string; displayName: string; avatarUrl: string | null; blockedAt: string | null }
  export interface CommentRow { id: number; parentId: number | null; userId: string; body: string; createdAt: string;
    editedAt: string | null; hiddenAt: string | null; deletedAt: string | null;
    author: { displayName: string; avatarUrl: string | null; email: string; blockedAt: string | null } }
  export interface CommentRecord { id: number; kind: Kind; slug: string; parentId: number | null; userId: string; body: string;
    hiddenAt: string | null; deletedAt: string | null; authorBlocked: boolean }
  export interface NewComment { kind: Kind; slug: string; parentId: number | null; userId: string; body: string }
  export interface PublicComment { id: number; parentId: number | null; deleted: boolean; body: string | null;
    author: { name: string; avatarUrl: string | null; isOwner: boolean } | null;
    createdAt: string; edited: boolean; mine: boolean; replies: PublicComment[] }
  export interface Viewer { needsProfile: boolean; displayName: string | null; avatarUrl: string | null; isOwner: boolean; blocked: boolean }
  export interface ReactionsPayload { likes: { count: number; liked: boolean }; comments: PublicComment[]; commentCount: number; viewer: Viewer | null }
  export interface NotificationEmail { to: string; subject: string; text: string }
  export function publicationPath(kind: Kind, slug: string, locale: Locale): string; // '/fr/blog/<slug>'
  // validate.ts
  export function parseTarget(kind: unknown, slug: unknown): Target | null;          // slug /^[a-z0-9-]{1,200}$/
  export function parseCommentBody(raw: unknown): string | null;                      // trim, 1..BODY_MAX points de code
  export function parseDisplayName(raw: unknown, isOwner: boolean):
    { ok: true; name: string } | { ok: false; error: 'invalid_name' | 'reserved_name' };
  export function parseCommentId(raw: unknown): number | null;                        // entier positif sûr, chaîne ou nombre
  export function parseUserId(raw: unknown): string | null;                           // uuid, rendu en minuscules
  export function parseModerationAction(body: unknown): 'masquer' | 'reafficher' | null; // { action }
  export function parseBlockedFlag(body: unknown): boolean | null;                    // { blocked }
  // auth.ts
  export function safeNextPath(raw: string | null): string;                           // repli '/fr'
  export function profileFromProvider(meta: Record<string, unknown>, isOwner: boolean):
    { displayName: string; avatarUrl: string | null } | null;
  ```

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `publicationPath('research', 'mci-dementia-prediction', 'en')` → `'/en/research/mci-dementia-prediction'`.
  - `parseTarget('blog', 'introduction-nlp-langues-africaines')` → l'objet ; `parseTarget('certifications', 'x')`, `parseTarget('blog', '../etc')`, `parseTarget('blog', 'A')`, `parseTarget('blog', 'a'.repeat(201))`, `parseTarget(1, null)` → `null`.
  - `parseCommentBody('  Bonjour  ')` → `'Bonjour'` ; `'   \n '` → `null` ; `'a'.repeat(2000)` → accepté ; `'a'.repeat(2001)` → `null` ; `'😀'.repeat(2000)` → accepté ; `'<script>alert(1)</script>'` → renvoyé tel quel ; `42` → `null`.
  - `parseDisplayName('  Awa   Ndiaye ')` → `{ ok: true, name: 'Awa Ndiaye' }` (espaces intérieurs réduits) ; `'A'` → `invalid_name` ; 41 caractères → `invalid_name` ; `'awa@mail.com'` → `invalid_name` (pas d'adresse email comme nom) ; `'Balbino'`, `'balbino T.'`, `'ZOXBT fan'`, `'Tchoutzïne'` → `reserved_name` ; `parseDisplayName('Balbino', true)` → accepté.
  - `parseCommentId('12')` → `12` ; `12` → `12` ; `'0'`, `'-3'`, `'1.5'`, `'12abc'`, `'9007199254740993'` → `null`.
  - `parseUserId('0F8FAD5B-D9CB-469F-A165-70867728950E')` → en minuscules ; `'abc'` → `null`.
  - `parseModerationAction({ action: 'masquer' })` → `'masquer'` ; `{ action: 'supprimer' }` → `null` ; `parseBlockedFlag({ blocked: false })` → `false` ; `{ blocked: 'oui' }` → `null`.
  - `safeNextPath('/fr/blog/x#reactions')` → identique ; `safeNextPath('/en/research/y?a=1')` → identique ; `null`, `''`, `'//evil.com'`, `'https://evil.com'`, `'/\\evil.com'`, `'javascript:alert(1)'`, `'fr/blog'` → `'/fr'`.
  - `profileFromProvider({ full_name: 'Awa Ndiaye', avatar_url: 'https://lh3.googleusercontent.com/a/x' }, false)` → `{ displayName: 'Awa Ndiaye', avatarUrl: 'https://lh3.googleusercontent.com/a/x' }` ; nom pris dans `name` si `full_name` manque ; nom de 60 caractères → coupé à 40 ; nom réservé ou absent → `null` ; `avatar_url` non `https:` → `avatarUrl: null` ; `picture` utilisé si `avatar_url` manque.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec, modules absents.
- [ ] **Étape 3 : implémenter `types.ts`, `validate.ts`, `auth.ts`.** Points de code : `Array.from(s).length`. Accents : `normalize('NFD')` puis retrait des diacritiques, avant la recherche des noms réservés. `safeNextPath` n'accepte qu'une chaîne qui commence par `/` suivi d'un caractère autre que `/` et `\`.
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : commiter** `feat: validate reactions input`.

---

### Task 2: Fil de discussion, liens et dates

**Fichiers :**
- Créer : `src/lib/reactions/thread.ts`, `thread.test.ts`, `linkify.ts`, `linkify.test.ts`, `time.ts`, `time.test.ts`

**Interfaces :**
- Consomme : `CommentRow`, `PublicComment`, `Locale` (tâche 1) ; `isAdminEmail`.
- Produit :
  ```ts
  export function buildThread(rows: CommentRow[], opts: { viewerId: string | null; adminEmail: string }):
    { comments: PublicComment[]; count: number };
  export type Segment = { type: 'text'; value: string } | { type: 'link'; value: string; href: string };
  export function splitLinks(text: string): Segment[];
  export function formatRelative(iso: string, now: Date, locale: Locale): string;
  ```

- [ ] **Étape 1 : écrire les tests qui échouent.** Rangées factices avec un auteur `a@x.com` et Balbino `tchoutzine@gmail.com` :
  - deux commentaires et une réponse, donnés dans le désordre → commentaires du plus ancien au plus récent, la réponse dans `replies` de son parent, `count` = 3 ;
  - `isOwner: true` seulement pour l'auteur Balbino ; `mine: true` seulement pour `viewerId` ; `edited: true` quand `editedAt` est rempli ;
  - `JSON.stringify(result)` ne contient ni `a@x.com` ni `tchoutzine@gmail.com` ni aucun `userId` ;
  - commentaire masqué (`hiddenAt`) avec une réponse visible → ni lui ni sa réponse ;
  - auteur bloqué (`blockedAt`) → ses commentaires absents, et les réponses sous un commentaire de cet auteur aussi ;
  - commentaire supprimé (`deletedAt`) sans réponse visible → absent ; avec une réponse visible → `{ deleted: true, body: null, author: null }` et sa réponse, `count` = 1 (la mention ne compte pas) ;
  - réponse supprimée → absente.
  - `splitLinks('Voir https://github.com/zoom-BT, merci.')` → texte `'Voir '`, lien `https://github.com/zoom-BT` (la virgule reste du texte), texte `', merci.'` ;
  - `splitLinks('http://a.b/c?d=1).')` → lien `http://a.b/c?d=1`, texte `').'` ;
  - `splitLinks('javascript:alert(1)')` et `splitLinks('data:text/html,x')` → un seul segment texte ;
  - `splitLinks('<b>gras</b>')` → un seul segment texte identique.
  - `formatRelative` avec `now` fixé : 30 s avant → `"à l'instant"` / `'just now'` ; 3 h avant → `'il y a 3 heures'` / `'3 hours ago'` ; 2 jours avant → `'il y a 2 jours'` / `'2 days ago'` ; plus de 30 jours → date courte (`'14 juil. 2026'` / `'Jul 14, 2026'`).
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter.** `splitLinks` ne reconnaît que `https?://` ; ponctuation finale `.,;:!?)` retirée du lien, sauf une `)` qui ferme une `(` du lien. `formatRelative` : `Intl.RelativeTimeFormat` avec `numeric: 'auto'` (secondes < 60 → texte « à l'instant » / « just now »), `Intl.DateTimeFormat` au-delà de 30 jours, fuseau `Africa/Douala`.
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : commiter** `feat: build public comment threads`.

---

### Task 3: Publications, schéma Supabase et guide

**Fichiers :**
- Créer : `src/lib/reactions/publications.ts`, `publications.test.ts`, `supabase/migrations/003_comments_likes.sql`, `docs/setup/commentaires-et-likes.md`
- Modifier : `next.config.ts`, `.env.example`

**Interfaces :**
- Consomme : `getPosts`, `getResearch`, `getProjects` (`src/lib/content.ts`) ; `Kind`, `Locale` (tâche 1).
- Produit : `export function publicationTitle(kind: Kind, slug: string, locale?: Locale): string | null;` (défaut `'fr'`).

- [ ] **Étape 1 : écrire les tests qui échouent** (`publications.test.ts`, lit les vrais fichiers MDX) :
  - `publicationTitle('blog', 'introduction-nlp-langues-africaines')` → une chaîne non vide ;
  - `publicationTitle('research', 'mci-dementia-prediction', 'en')` et `publicationTitle('projects', 'ai-chatbot')` → chaînes non vides ;
  - `publicationTitle('blog', 'nlp')` → `null` (pas de correspondance partielle, contrairement à `getPostBySlug`) ; `publicationTitle('blog', 'inconnu')` → `null`.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `publicationTitle`** par recherche exacte `item.slug === slug` dans la liste de la rubrique.
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : écrire `003_comments_likes.sql`.**
  - `profiles` : `user_id uuid primary key references auth.users(id) on delete cascade`, `email text not null`, `display_name text not null check (char_length(display_name) between 2 and 40)`, `avatar_url text`, `blocked_at timestamptz`, `created_at timestamptz not null default now()`.
  - `comments` : `id bigint generated always as identity primary key`, `kind text not null check (kind in ('blog','research','projects'))`, `slug text not null check (char_length(slug) between 1 and 200)`, `parent_id bigint references public.comments(id) on delete cascade`, `user_id uuid not null references public.profiles(user_id) on delete cascade`, `body text not null`, `created_at`, `edited_at`, `hidden_at`, `deleted_at` ; contrainte `deleted_at is not null or char_length(btrim(body)) between 1 and 2000`. Index `(kind, slug, created_at)`, `(user_id, created_at)`, `(parent_id)`.
  - Déclencheur `before insert or update of parent_id` : si `parent_id` est rempli, le parent doit exister, avoir `parent_id is null` et les mêmes `kind` et `slug`, sinon `raise exception`.
  - `likes` : `kind` (même contrôle), `slug`, `user_id uuid not null references public.profiles(user_id) on delete cascade`, `created_at`, `primary key (kind, slug, user_id)`.
  - Les trois tables : `enable row level security`, aucune règle, `revoke all ... from anon, authenticated`.
  - Le fichier se rejoue sans erreur (`create table if not exists`, `create or replace function`, `drop trigger if exists`).
- [ ] **Étape 6 : `next.config.ts`** : `outputFileTracingIncludes: { '/api/**/*': ['./src/content/**/*'] }`. **`.env.example`** : `SMTP_USER` (adresse Gmail qui envoie les notifications) et `SMTP_APP_PASSWORD` (mot de passe d'application Gmail, serveur uniquement), commentés en français comme les autres.
- [ ] **Étape 7 : écrire `docs/setup/commentaires-et-likes.md`**, dans le ton de `statistiques-supabase.md`, avec les étapes de la spec (section 10) et ces précisions :
  - Google Cloud : écran de consentement externe, autorisations `openid`, `email`, `profile` seulement ; identifiant OAuth « Application Web », origine `https://zoxbt.is-a.dev`, adresse de retour `https://<projet>.supabase.co/auth/v1/callback` ; bouton **Publier l'application**.
  - Supabase, URL Configuration, Redirect URLs : `https://zoxbt.is-a.dev/auth/callback**`, `https://*-zoxbt-projects.vercel.app/auth/callback**`, `http://localhost:3001/auth/callback**` (le `**` laisse passer le paramètre `next`).
  - Modèles « Confirm signup » et « Magic Link » : même code `{{ .Token }}` en gros, texte en français puis en anglais, objet `Votre code de connexion / Your sign-in code`. Rappel : « Email OTP Length » à 6.
  - Rouvrir **Allow new users to sign up**, en expliquant pourquoi l'admin reste protégé.
  - Exécuter `003_comments_likes.sql` dans le SQL Editor.
  - Vercel et `.env.local` : `SMTP_USER`, `SMTP_APP_PASSWORD` pour Production et Preview, puis redéployer. Ne jamais coller le mot de passe dans une conversation.
  - Supprimer un compte sur demande : Authentication, Users, supprimer l'utilisateur (profil, commentaires et likes partent avec).
- [ ] **Étape 8 : `npm run build`.** Attendu : compilation sans erreur.
- [ ] **Étape 9 : commiter** `feat: add comments and likes schema and setup guide`.

---

### Task 4: Email de notification

**Fichiers :**
- Créer : `src/lib/reactions/notify-email.ts`, `notify-email.test.ts`, `mailer.ts`
- Modifier : `package.json` (`nodemailer`, `@types/nodemailer` en dépendance de développement)

**Interfaces :**
- Consomme : `Kind`, `NotificationEmail`, `publicationPath` (tâche 1).
- Produit :
  ```ts
  export function buildNotificationEmail(input: { to: string; siteUrl: string; title: string; kind: Kind; slug: string;
    commentId: number; authorName: string; authorEmail: string; body: string; parentBody: string | null; createdAt: Date }): NotificationEmail;
  // mailer.ts (server-only)
  export function isMailerConfigured(): boolean;
  export async function sendMail(mail: NotificationEmail): Promise<void>; // ne fait rien si non configuré
  ```

- [ ] **Étape 1 : écrire les tests qui échouent.** Entrée : titre `Introduction au NLP`, auteur `Awa` `awa@x.com`, `commentId` 42, `siteUrl` `https://zoxbt.is-a.dev`, 26 décembre 2026 à 14 h 05 UTC.
  - sans parent → objet `Nouveau commentaire sur « Introduction au NLP »` ; avec `parentBody` → `Nouvelle réponse sur « Introduction au NLP »` et le texte contient le début du parent (120 caractères au plus, suivis de `...` s'il est coupé) ;
  - le texte contient `Awa`, `awa@x.com`, le commentaire, `https://zoxbt.is-a.dev/fr/blog/introduction-nlp-langues-africaines#commentaire-42`, `https://zoxbt.is-a.dev/admin/commentaires`, et l'heure de Douala `26/12/2026 15:05` ;
  - aucun `—` dans l'objet ni dans le texte.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `buildNotificationEmail`.** Texte simple, rubrique nommée « Blog », « Recherche » ou « Projets ».
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : installer `nodemailer` et `@types/nodemailer`, puis écrire `mailer.ts`.** Vérifier la licence (MIT ou MIT-0 attendue) ; sinon s'arrêter et le signaler. Transport `smtp.gmail.com`, port 465, `secure: true`, `auth: { user: SMTP_USER, pass: SMTP_APP_PASSWORD }`, expéditeur `"ZoxBT Blogfolio" <SMTP_USER>`. Variables absentes → `sendMail` se résout sans rien faire.
- [ ] **Étape 6 : `npm run build`.** Attendu : sans erreur.
- [ ] **Étape 7 : commiter** `feat: build comment notification emails`.

---

### Task 5: Logique des routes publiques

**Fichiers :**
- Créer : `src/lib/reactions/handlers.ts`, `handlers.test.ts`

**Interfaces :**
- Consomme : tâches 1, 2 et 4 (`buildThread`, `buildNotificationEmail`, validations, `COMMENT_LIMITS`).
- Produit :
  ```ts
  export interface SessionUser { id: string; email: string | null }
  export interface ReactionsDeps {
    adminEmail: string; siteUrl: string; now(): Date;
    getSessionUser(): Promise<SessionUser | null>;
    publicationTitle(kind: Kind, slug: string): string | null;
    getProfile(userId: string): Promise<Profile | null>;
    saveProfile(p: { userId: string; email: string; displayName: string; avatarUrl: string | null }): Promise<void>; // upsert
    listThread(kind: Kind, slug: string): Promise<CommentRow[]>;
    countLikes(kind: Kind, slug: string): Promise<number>;
    hasLiked(kind: Kind, slug: string, userId: string): Promise<boolean>;
    setLike(kind: Kind, slug: string, userId: string, liked: boolean): Promise<void>; // idempotent
    countCommentsSince(userId: string, since: Date): Promise<number>;
    getComment(id: number): Promise<CommentRecord | null>;
    insertComment(c: NewComment): Promise<{ id: number }>;
    updateCommentBody(id: number, body: string, editedAt: Date): Promise<void>;
    softDeleteComment(id: number, deletedAt: Date): Promise<void>; // deleted_at = date, body = ''
    notify(mail: NotificationEmail): void; // ne bloque pas la réponse
  }
  export interface HandlerResult { status: number; body: unknown }
  export async function handleGetReactions(q: { kind: string | null; slug: string | null }, deps: ReactionsDeps): Promise<HandlerResult>;
  export async function handleSetLike(body: unknown, deps: ReactionsDeps): Promise<HandlerResult>;        // { kind, slug, liked }
  export async function handleCreateComment(body: unknown, deps: ReactionsDeps): Promise<HandlerResult>;  // { kind, slug, body, parentId? }
  export async function handleEditComment(id: string, body: unknown, deps: ReactionsDeps): Promise<HandlerResult>; // { body }
  export async function handleDeleteComment(id: string, deps: ReactionsDeps): Promise<HandlerResult>;
  export async function handleSaveProfile(body: unknown, deps: ReactionsDeps): Promise<HandlerResult>;    // { displayName }
  export async function ensureProfileFromProvider(user: SessionUser & { metadata: Record<string, unknown> },
    deps: Pick<ReactionsDeps, 'adminEmail' | 'getProfile' | 'saveProfile'>): Promise<void>;
  ```
  Réponses : succès `200` avec `ReactionsPayload` (GET), `{ likes: { count, liked } }` (like), `{ id }` (création), `{ ok: true }` (le reste) ; erreur `{ error: ErrorCode }` avec `400 bad_request | invalid_body | invalid_parent | invalid_name | reserved_name`, `401 unauthorized`, `403 blocked | forbidden`, `404 not_found`, `409 profile_required`, `429 rate_limited`, `503 unavailable`.

- [ ] **Étape 1 : écrire les tests qui échouent**, avec des dépendances factices `vi.fn()` (visiteur `u1` `awa@x.com` avec profil, Balbino `owner` `tchoutzine@gmail.com`, publication `blog/introduction-nlp-langues-africaines` existante, 0 commentaire récent) :
  - GET : rubrique ou slug invalide → 400 ; publication inexistante → 404 ; déconnecté → `viewer: null`, `liked: false`, `hasLiked` jamais appelé ; connecté sans profil → `viewer.needsProfile: true` ; `getSessionUser` qui rejette → traité comme déconnecté ; `listThread` qui rejette → 503 `unavailable` ; `JSON.stringify(body)` ne contient pas `awa@x.com`.
  - Like : déconnecté → 401 ; sans profil → 409 ; bloqué → 403 `blocked` ; `{ liked: true }` deux fois → `setLike(..., true)` deux fois, jamais `false`, total relu par `countLikes` ; `liked` absent ou non booléen → 400.
  - Création : ordre des contrôles de la spec (401, puis 409 ou 403, puis 404, puis 400 `invalid_body`, puis `invalid_parent`, puis 429) ; `parentId` d'une réponse, d'une autre publication, masqué, supprimé, d'auteur bloqué, inexistant → 400 `invalid_parent` et `insertComment` jamais appelé ; 5 commentaires dans les 10 dernières minutes → 429 ; 30 dans les 24 heures → 429 (`countCommentsSince` appelé avec `now - 600000` puis `now - 86400000`) ; Balbino à 50 commentaires → accepté sans appeler `countCommentsSince` ; succès → `insertComment` avec le texte nettoyé, réponse `{ id }`, `notify` appelé une fois avec un email à `adminEmail` ; commentaire de Balbino → `notify` jamais appelé ; `notify` qui lève → la réponse reste 200.
  - Modification : identifiant invalide → 404 ; commentaire d'un autre → 403 `forbidden` ; masqué ou supprimé → 404 ; bloqué → 403 `blocked` ; texte vide → 400 ; succès → `updateCommentBody(id, texte, now)`.
  - Suppression : commentaire d'un autre → 403 ; déjà supprimé → 404 ; succès → `softDeleteComment(id, now)`.
  - Profil : nom réservé → 400 `reserved_name` ; Balbino avec `Balbino` → accepté ; profil Google existant → `avatarUrl` conservée ; nouveau profil email → `avatarUrl: null`, `email` de la session.
  - `ensureProfileFromProvider` : profil existant → `saveProfile` jamais appelé ; métadonnées Google valides → profil créé avec nom et photo ; nom réservé → aucun profil (le visiteur choisira son nom).
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `handlers.ts`.** Toute erreur d'une dépendance (sauf `getSessionUser`, qui donne « déconnecté », et `notify`, ignorée) → 503 `unavailable`. Le parent est valide seulement si : même `kind` et `slug`, `parentId === null`, ni `hiddenAt`, ni `deletedAt`, ni `authorBlocked`.
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : commiter** `feat: add reactions request handlers`.

---

### Task 6: Routes serveur et retour de Google

**Fichiers :**
- Créer : `src/lib/reactions/deps.ts`, `src/app/api/reactions/route.ts`, `src/app/api/likes/route.ts`, `src/app/api/comments/route.ts`, `src/app/api/comments/[id]/route.ts`, `src/app/api/profile/route.ts`, `src/app/auth/callback/route.ts`

**Interfaces :**
- Consomme : `ReactionsDeps` et les `handle*` (tâche 5) ; `publicationTitle` (tâche 3) ; `sendMail` (tâche 4) ; `safeNextPath` (tâche 1) ; `createAdminClient`, `createServerSupabase`, `getAdminEmail` ; `waitUntil` de `@vercel/functions`.
- Produit : `export function createReactionsDeps(): ReactionsDeps | null;` (null si Supabase n'est pas configuré) ; les routes de la structure des fichiers.

- [ ] **Étape 1 : écrire `deps.ts`** (`import 'server-only'`) :
  - `getSessionUser` : `createServerSupabase()` puis `auth.getUser()` ; erreur ou absence → `null` ;
  - `listThread` : `comments` filtrés par `kind` et `slug`, avec `profiles(display_name, avatar_url, email, blocked_at)` embarqué, triés par `created_at` ; converti en `CommentRow` ;
  - `getComment` : même jointure, `authorBlocked = blocked_at !== null` ;
  - `setLike(true)` : `upsert` avec `ignoreDuplicates: true` ; `setLike(false)` : `delete` ;
  - `countCommentsSince` : `count: 'exact', head: true` sur `user_id` et `created_at >= since` ;
  - `saveProfile` : `upsert` sur `user_id` (conserve `blocked_at`) ;
  - `notify` : `waitUntil(sendMail(mail).catch((e) => console.error('notification email failed', e?.message)))` ;
  - `adminEmail = getAdminEmail()`, `siteUrl = SITE_CONFIG.url`, `publicationTitle` en `fr`.
- [ ] **Étape 2 : écrire les routes.** Toutes `export const dynamic = 'force-dynamic'` ; `createReactionsDeps()` nul → `503 { error: 'unavailable' }` ; corps JSON invalide ou de plus de 8 Ko → `400 { error: 'bad_request' }` ; réponse `Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } })`.
- [ ] **Étape 3 : écrire `auth/callback/route.ts`.** `GET` : `next = safeNextPath(searchParams.get('next'))` ; sans `code` ou si `exchangeCodeForSession(code)` échoue → redirection vers `next` avec `?connexion=echec` (avant le `#`) ; sinon `getUser()`, puis `ensureProfileFromProvider({ id, email, metadata: user.user_metadata })` (erreur ignorée), puis redirection vers `next`. Toujours sur l'origine de la requête.
- [ ] **Étape 4 : `npm run build`, puis `npm run dev` (port 3001).** Vérifier avec `curl` :
  - `GET /api/reactions?kind=blog&slug=introduction-nlp-langues-africaines` → `200` avec `viewer: null` si la migration 003 a été exécutée, sinon `503 { "error": "unavailable" }` ;
  - `GET /api/reactions?kind=blog&slug=nlp` → `404` (ou `503` sans migration) ; `?kind=x` → `400` ;
  - `POST /api/comments` sans session → `401` (ou `503`) ;
  - `GET /auth/callback?next=//evil.com` → redirection `307` vers `http://localhost:3001/fr?connexion=echec`.
- [ ] **Étape 5 : commiter** `feat: serve reactions and visitor sign-in routes`.

---

### Task 7: Textes, action en attente et appels du navigateur

**Fichiers :**
- Créer : `src/lib/reactions/text.ts`, `text.test.ts`, `pending.ts`, `pending.test.ts`, `api-client.ts`, `api-client.test.ts`
- Modifier : `src/lib/auth/login-errors.ts` (exporter `isUnreachable` et `isSmtpFailure`, comportement inchangé)

**Interfaces :**
- Consomme : `ErrorCode`, `Locale`, `Target`, `ReactionsPayload` (tâche 1).
- Produit :
  ```ts
  // text.ts
  export interface ReactionsText { /* libellés du bloc, de la fenêtre et de l'onglet ; un champ par texte visible */ }
  export const REACTIONS_TEXT: Record<Locale, ReactionsText>;
  export function errorMessage(code: ErrorCode, locale: Locale): string;
  export function visitorAuthErrorMessage(error: { status?: number; message?: string }, step: 'email' | 'code' | 'google', locale: Locale): string;
  // pending.ts
  export const PENDING_KEY = 'blogfolio-reactions-pending';
  export const PENDING_MAX_AGE_MS = 1_800_000;
  export type PendingAction = { type: 'like' } | { type: 'comment'; body: string; parentId: number | null };
  export function savePendingAction(storage: Pick<Storage, 'setItem'>, target: Target, action: PendingAction, now: number): void;
  export function takePendingAction(storage: Pick<Storage, 'getItem' | 'removeItem'>, target: Target, now: number): PendingAction | null;
  // api-client.ts
  export type ApiResult<T> = { ok: true; data: T } | { ok: false; code: ErrorCode };
  export function fetchReactions(t: Target, f?: typeof fetch): Promise<ApiResult<ReactionsPayload>>;
  export function setLike(t: Target, liked: boolean, f?: typeof fetch): Promise<ApiResult<{ likes: { count: number; liked: boolean } }>>;
  export function postComment(t: Target, body: string, parentId: number | null, f?: typeof fetch): Promise<ApiResult<{ id: number }>>;
  export function editComment(id: number, body: string, f?: typeof fetch): Promise<ApiResult<{ ok: true }>>;
  export function deleteComment(id: number, f?: typeof fetch): Promise<ApiResult<{ ok: true }>>;
  export function saveDisplayName(name: string, f?: typeof fetch): Promise<ApiResult<{ ok: true }>>;
  ```

- [ ] **Étape 1 : écrire les tests qui échouent.**
  - `text` : chaque `ErrorCode` a un message non vide en `fr` et en `en` ; aucune chaîne de `REACTIONS_TEXT` ni aucun message ne contient `—` (parcours récursif des valeurs) ; `visitorAuthErrorMessage({ status: 429 }, 'email', 'fr')` parle d'attendre ; `{ status: 500, message: 'Error sending magic link email' }` → message d'envoi impossible ; `{ status: 0 }` → service indisponible ; `{ status: 403 }` à l'étape `code` → code invalide ou expiré.
  - `pending` (stockage factice en mémoire) : sauvegarde puis lecture sur la même publication → l'action ; lecture sur une autre publication → `null` ; après 30 minutes et 1 ms → `null` ; une deuxième lecture → `null` (clé retirée dès la première) ; contenu illisible → `null` sans erreur.
  - `api-client` (`fetch` factice) : `200` JSON → `{ ok: true, data }` ; `429 { error: 'rate_limited' }` → `{ ok: false, code: 'rate_limited' }` ; `503` sans JSON, `fetch` qui rejette, code d'erreur inconnu → `unavailable` ; `setLike` envoie `POST /api/likes` avec `{ kind, slug, liked }` ; `fetchReactions` utilise `cache: 'no-store'`.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter.** `visitorAuthErrorMessage` réutilise `isUnreachable` et `isSmtpFailure`. Les textes suivent la skill `blog-writing-style`.
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe, y compris `login-errors.test.ts` inchangé.
- [ ] **Étape 5 : commiter** `feat: add reactions client helpers and texts`.

---

### Task 8: Bloc réactions, fenêtre de connexion et page Confidentialité

**Fichiers :**
- Créer : les sept composants de `src/components/reactions/`
- Modifier : `src/app/[locale]/blog/[slug]/page.tsx`, `src/app/[locale]/research/[slug]/page.tsx`, `src/app/[locale]/privacy/page.tsx`, `src/lib/supabase/browser.ts` (commentaire : sert aussi aux visiteurs), `package.json` (retrait de `@giscus/react`)
- Supprimer : `src/components/blog/CommentSection.tsx`, `src/components/blog/LikeButton.tsx`

**Interfaces :**
- Consomme : tâches 2 et 7 ; `createBrowserSupabase`.
- Produit : `export default function Reactions(props: { kind: Kind; slug: string; locale: Locale }): JSX.Element` (`'use client'`).

- [ ] **Étape 1 : écrire `Reactions.tsx`.** Comportement de la spec (sections 3 et 4) :
  - au montage : `fetchReactions` ; états chargement, indisponible (message), prêt ; ancre `id="reactions"` ;
  - `?connexion=echec` dans l'adresse → message d'échec de connexion Google, puis retrait du paramètre par `history.replaceState` ;
  - `onAuthStateChange` (`SIGNED_IN`, `SIGNED_OUT`) → nouveau `fetchReactions` ; quand le visiteur est connecté avec un profil, `takePendingAction` puis exécution (like ou publication du texte gardé) ;
  - « J'aime » : déconnecté → `savePendingAction({ type: 'like' })` et fenêtre ; sans profil → fenêtre à l'étape du nom ; sinon mise à jour immédiate, `setLike`, retour à l'état précédent si erreur ;
  - publication : même logique avec `{ type: 'comment', body, parentId }` ; succès → zone vidée, `fetchReactions`, défilement vers `#commentaire-<id>` ;
  - « Répondre » déconnecté → fenêtre de connexion, sans action en attente ;
  - ligne « Connecté en tant que <nom> · Modifier mon nom · Se déconnecter » ; compte bloqué → zone de saisie remplacée par un message.
- [ ] **Étape 2 : écrire `SignInDialog.tsx`** avec l'élément natif `<dialog>` (`showModal()`, Échap ferme, focus rendu au bouton d'origine). Étapes : choix (Google, email, lien vers `/<locale>/privacy`) → email → code (6 chiffres, `inputMode="numeric"`, `autoComplete="one-time-code"`, `maxLength={6}`) → nom si `needsProfile`. Google : `signInWithOAuth({ provider: 'google', options: { redirectTo: origin + '/auth/callback?next=' + encodeURIComponent(pathname + '#reactions') } })`. Email : `signInWithOtp({ email, options: { shouldCreateUser: true } })` puis `verifyOtp({ email, token, type: 'email' })`. Erreurs par `visitorAuthErrorMessage`.
- [ ] **Étape 3 : écrire `LikeButton`, `CommentThread`, `CommentComposer`, `CommentText`, `Avatar`.**
  - `CommentText` rend `splitLinks` : liens `target="_blank" rel="nofollow ugc noopener noreferrer"`, retours à la ligne conservés (`whitespace-pre-line`).
  - `Avatar` : `<img>` avec `referrerPolicy="no-referrer"` et `loading="lazy"` pour une photo Google, sinon pastille avec l'initiale.
  - `CommentThread` : ancres `id="commentaire-<id>"`, badge « Auteur » / « Author », mention « modifié » / « edited », date `formatRelative` (avec `title` = date complète), « Commentaire supprimé » / « Comment deleted » ; « Répondre » sur les commentaires de premier niveau ; « Modifier » et « Supprimer » sur les siens, suppression confirmée en ligne (« Supprimer ce commentaire ? Oui / Non »), sans `window.confirm`.
  - `CommentComposer` : `maxLength={2000}`, compteur affiché à partir de 1800 caractères.
  - Styles : variables CSS du site (`--bg-*`, `--text-*`, `--border-light`, `--accent-blue`), mode sombre compris.
- [ ] **Étape 4 : brancher.** Page blog : remplacer le bloc `LikeButton` et le bloc `CommentSection` par `<div className="mt-12"><Reactions kind="blog" slug={slug} locale={locale} /></div>`. Page recherche : même bloc sous `</article>`, `kind="research"`. Supprimer les deux anciens composants, désinstaller `@giscus/react`.
- [ ] **Étape 5 : mettre à jour la page Confidentialité** (fr et en) selon la spec (section 9), plus : « La photo des comptes Google est affichée depuis les serveurs de Google. » ; nouvelle date de mise à jour ; ligne Giscus retirée.
- [ ] **Étape 6 : vérifier.** `grep -rn "giscus" src package.json` → aucun résultat ; `grep -rn "—" src/components/reactions src/app/[locale]/privacy` → aucun résultat ; `npm test` → tout passe ; `npm run build` → sans erreur.
- [ ] **Étape 7 : vérifier dans le navigateur** (`npm run dev`, port 3001, en clair et en sombre, en `fr` et en `en`) sur `/fr/blog/introduction-nlp-langues-africaines` et `/en/research/mci-dementia-prediction` : la page s'affiche avant le bloc ; sans migration ou Supabase injoignable, le message « indisponibles » apparaît et rien ne casse ; avec la migration, « J'aime » et « Publier » déconnectés ouvrent la fenêtre et le texte tapé est conservé après fermeture et réouverture ; Échap ferme la fenêtre ; aucune erreur dans la console.
- [ ] **Étape 8 : commiter** `feat: replace Giscus with signed-in comments and likes`.

---

### Task 9: Onglet admin « Commentaires »

**Fichiers :**
- Créer : `src/lib/reactions/admin-list.ts`, `admin-list.test.ts`, `admin-queries.ts`, `src/app/admin/commentaires/page.tsx`, `src/app/api/admin/comments/[id]/route.ts`, `src/app/api/admin/users/[id]/route.ts`, `src/components/admin/AdminTabs.tsx`, `src/components/admin/CommentModeration.tsx`
- Modifier : `src/components/admin/AdminHeader.tsx` (onglets sous le titre)

**Interfaces :**
- Consomme : `parseCommentId`, `parseUserId`, `parseModerationAction`, `parseBlockedFlag`, `publicationPath` (tâche 1) ; `publicationTitle` (tâche 3) ; `requireAdmin`, `requireAdminApi`, `ConfigMissing`, `AdminHeader`, `UNREACHABLE_MESSAGE`, `createAdminClient`.
- Produit :
  ```ts
  export type AdminFilter = 'tous' | 'masques';
  export type AdminState = 'visible' | 'masque' | 'auteur_bloque' | 'supprime';
  export interface AdminCommentRow { id: number; kind: Kind; slug: string; parentId: number | null; body: string; createdAt: string;
    editedAt: string | null; hiddenAt: string | null; deletedAt: string | null; userId: string;
    author: { displayName: string; email: string; blockedAt: string | null } }
  export interface AdminCommentItem { id: number; createdAt: string; title: string; link: string; isReply: boolean;
    authorName: string; authorEmail: string; userId: string; authorBlocked: boolean; body: string | null; state: AdminState; replies: number }
  export function parseAdminFilter(raw: unknown): AdminFilter;                 // défaut 'tous'
  export function buildAdminList(rows: AdminCommentRow[], title: (k: Kind, s: string) => string | null, filter: AdminFilter): AdminCommentItem[];
  export function topLiked(likes: { kind: Kind; slug: string }[], title: (k: Kind, s: string) => string | null, limit?: number):
    { title: string; link: string; likes: number }[];                          // défaut 10
  // admin-queries.ts (server-only)
  export async function getAdminComments(): Promise<AdminCommentRow[]>;        // 1000 plus récents
  export async function getAllLikes(): Promise<{ kind: Kind; slug: string }[]>;
  export async function setCommentHidden(id: number, hidden: boolean): Promise<boolean>; // false si absent
  export async function deleteCommentForever(id: number): Promise<boolean>;
  export async function setUserBlocked(userId: string, blocked: boolean): Promise<boolean>;
  ```

- [ ] **Étape 1 : écrire les tests qui échouent** (`admin-list.test.ts`) :
  - tri du plus récent au plus ancien ; `link` = `/fr/<rubrique>/<slug>#commentaire-<id>` ; `title` repli sur le slug si la publication n'existe plus ;
  - état : `deletedAt` → `supprime` (prioritaire), puis `hiddenAt` → `masque`, puis auteur bloqué → `auteur_bloque`, sinon `visible` ; `body: null` pour `supprime` ;
  - `replies` = nombre de réponses de chaque commentaire ; `isReply` pour une réponse ;
  - filtre `masques` → seulement `masque` et `auteur_bloque` ; `parseAdminFilter('masques')` → `'masques'`, toute autre valeur → `'tous'` ;
  - `topLiked` : regroupe par publication, trie par likes décroissants, coupe à `limit`.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `admin-list.ts`, puis `admin-queries.ts`** (`import 'server-only'`, `createAdminClient`).
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : écrire les routes admin.** `requireAdminApi()` d'abord ; identifiant invalide → 404 ; corps invalide → 400. `PATCH /api/admin/comments/[id]` `{ action: 'masquer' | 'reafficher' }` ; `DELETE /api/admin/comments/[id]` (définitif, réponses comprises par la cascade) ; `PATCH /api/admin/users/[id]` `{ blocked: boolean }`. Erreur de base → 503.
- [ ] **Étape 6 : écrire `AdminTabs`** (« Statistiques » → `/admin`, « Commentaires » → `/admin/commentaires`, onglet actif par `usePathname`, `aria-current="page"`) et l'ajouter dans `AdminHeader`.
- [ ] **Étape 7 : écrire la page et `CommentModeration`.** Page : `ConfigMissing` sans variables ; `requireAdmin()` ; filtre lu dans `searchParams.filtre` ; en haut, total des commentaires visibles, total des likes, publications les plus likées ; liste avec date (Douala), publication (lien), auteur et adresse email, texte, état, nombre de réponses ; base injoignable → `UNREACHABLE_MESSAGE`. `CommentModeration` (client) : « Masquer » / « Réafficher », « Supprimer » avec confirmation en ligne qui dit « définitif, réponses comprises », « Bloquer l'auteur » / « Débloquer l'auteur » ; après chaque action `router.refresh()` ; erreur affichée sur la ligne.
- [ ] **Étape 8 : `npm run build`, puis vérifier dans le navigateur** que `/admin/commentaires` sans session renvoie vers `/admin/connexion`, et que les onglets s'affichent sur `/admin/connexion` sans erreur de console (la page connectée se vérifie à la tâche 10, avec Balbino).
- [ ] **Étape 9 : commiter** `feat: add comment moderation to the admin`.

---

### Task 10: Mise en service et essai complet

**Fichiers :** aucun nouveau, sauf correctifs.

- [ ] **Étape 1 : revue finale de la branche** selon la skill d'exécution choisie, puis correctifs éventuels.
- [ ] **Étape 2 : Balbino suit `docs/setup/commentaires-et-likes.md`** (Google Cloud, Supabase, migration 003, variables Vercel). Claude guide, ne crée aucun compte, ne saisit aucun secret, ne lit aucune valeur de `.env.local` (seulement la présence des noms).
- [ ] **Étape 3 : pousser la branche**, avec l'accord explicite de Balbino, et attendre la prévisualisation Vercel (statut « Vercel » du commit par l'API publique GitHub).
- [ ] **Étape 4 : essai complet par Balbino sur la prévisualisation**, Claude vérifie la base au fur et à mesure (lecture seule) :
  1. connexion Google depuis « J'aime » : retour sur l'article, like posé automatiquement, nom et photo Google affichés ;
  2. connexion par email avec une adresse jamais utilisée : code reçu (modèle « Confirm signup »), nom demandé, texte tapé avant la connexion publié ;
  3. réponse, modification (« modifié »), suppression avec et sans réponse ;
  4. email de notification reçu, liens valides ; aucun email pour un commentaire de Balbino ;
  5. depuis `/admin/commentaires` : masquer, réafficher, bloquer (commentaires disparus, like refusé), débloquer, supprimer ;
  6. visiteur connecté qui ouvre `/admin` : renvoyé vers `/admin/connexion` ;
  7. six commentaires en moins de 10 minutes avec un compte visiteur : le sixième refusé avec le message clair ;
  8. mode sombre, anglais, téléphone ;
  9. adresse email du visiteur absente du HTML et des réponses de `/api/reactions` (onglet réseau) ;
  10. commentaire publié sur une publication de recherche (vérifie que les fichiers MDX sont bien embarqués dans les routes `/api` sur Vercel).
- [ ] **Étape 5 : fusion** dans `main` seulement avec l'accord de Balbino (skill finishing-a-development-branch), statistiques d'abord si elles ne sont pas encore fusionnées.

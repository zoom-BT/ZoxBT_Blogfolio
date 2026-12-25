# Commentaires et likes des visiteurs connectés

Date : 26 décembre 2026
Statut : en attente de validation

## Intention

Balbino veut que les visiteurs réagissent à ses publications (articles de blog, publications de recherche, projets) en commentant et en likant. Lire reste libre, sans compte. La connexion, par Google ou par code reçu par email, n'est demandée qu'au moment de commenter ou de liker : ce sont les seules actions qui l'exigent. Elle permet de savoir qui commente et qui like.

Ce chantier est le deuxième de l'ordre convenu dans `2026-12-25-visitor-analytics-admin-design.md`. Il réutilise la base Supabase, la connexion par code et la page admin construites pour les statistiques.

## Objectifs

- Un bloc « réactions » en bas de chaque page de publication : un bouton like avec son total, puis les commentaires.
- De vrais likes : un par compte et par publication, total visible de tous, connecté ou non.
- Des commentaires publiés tout de suite, avec un seul niveau de réponses.
- Une connexion visiteur en deux choix : « Continuer avec Google » ou « Recevoir un code par email ».
- Un email à Balbino pour chaque nouveau commentaire ou réponse.
- Un onglet « Commentaires » dans la page admin pour masquer, réafficher ou supprimer.
- Le retrait de Giscus et du faux bouton like actuel.

## Hors périmètre

- Likes sur les commentaires.
- Email aux visiteurs quand quelqu'un leur répond : ils verront la réponse à leur prochaine visite.
- Connexion par GitHub ou par mot de passe.
- Suppression de compte en libre-service : sur demande par email (voir « Page Confidentialité »).
- Relier les statistiques de visite aux comptes visiteurs (parcours sur plusieurs jours, promis comme piste par le document des statistiques) : pour plus tard.
- Construire le contenu des pages projet (voir « Pages concernées »).
- Les onglets d'édition et de publication d'articles dans l'admin (reportés par Balbino).

## Anti-objectifs (échec même si « ça marche »)

- L'adresse email d'un visiteur visible ailleurs que dans l'admin.
- Demander un compte pour lire.
- Perdre le texte qu'un visiteur a tapé parce qu'on lui demande de se connecter.
- Un compte visiteur qui ouvre la page admin.
- Des pages de publication qui ne sont plus générées à l'avance, ou plus lentes à s'afficher : les réactions se chargent après la page.
- Casser la page si Supabase est en panne ou en pause : l'article s'affiche, le bloc dit que les réactions sont indisponibles pour le moment.
- Un bandeau de cookies.
- Du HTML ou du script injecté par un commentaire.

## Contraintes

- **Tout ce qui est dans le document des statistiques reste vrai** : Next.js 16, segment `[locale]` qui capture les adresses de premier niveau (les nouvelles routes `auth` et `api` sont des segments statiques), base fermée au public avec la sécurité au niveau des lignes activée et aucune règle, accès par le serveur avec la clé secrète uniquement.
- **Inscriptions Supabase** : elles sont fermées aujourd'hui pour protéger l'admin. Les visiteurs ont besoin de créer un compte, il faut donc les rouvrir. Vérifié dans le code : l'admin reste protégé, car chaque page admin (`requireAdmin`) et chaque route `/api/admin` (`requireAdminApi`) compare l'adresse connectée à `ADMIN_EMAIL`. Le proxy, lui, ne vérifie que la présence d'une session : un visiteur connecté qui ouvre `/admin` passe le proxy puis est renvoyé vers `/admin/connexion` par `requireAdmin`. Le formulaire admin garde `shouldCreateUser: false`.
- **Même session pour Balbino** : l'admin et le site partagent le domaine et la session Supabase. Connecté à l'admin, Balbino est connecté sur le site, et inversement.
- **Google** : l'écran de choix du compte Google affiche l'adresse du projet Supabase (`xxxx.supabase.co`), pas celle du site. Afficher le site demanderait un domaine personnalisé Supabase, payant. Accepté. L'application Google doit être publiée (sortie du mode « Test »), sinon seuls les comptes de test peuvent se connecter. Les autorisations de base (nom, email, photo) ne demandent pas de vérification par Google.
- **Emails de connexion** : envoyés par Supabase via le SMTP Gmail déjà en place. Supabase plafonne à 30 emails par heure, Gmail à environ 500 par jour : largement assez pour ce site. Pour un tout nouveau compte, Supabase utilise probablement le modèle « Confirm signup » au lieu de « Magic Link » : les deux modèles doivent contenir `{{ .Token }}` pour envoyer un code, en français et en anglais dans le même email.
- **Emails de notification** : Supabase n'envoie que les emails de connexion. Le serveur du site envoie lui-même la notification par le SMTP Gmail, avec un mot de passe d'application rangé dans Vercel (variable serveur, jamais dans le navigateur, jamais collé dans la conversation).
- **Publications identiques en deux langues** : les noms de fichiers (et donc les slugs) sont les mêmes en français et en anglais pour le blog, la recherche et les projets (vérifié). Un fil de discussion est identifié par la rubrique et le slug, et il est partagé entre les deux langues.
- **Lecture des contenus sur Vercel** : `src/lib/content.ts` lit les fichiers MDX sur le disque. Une route serveur qui l'appelle au moment de la requête doit embarquer ces fichiers dans son déploiement, sinon elle ne les trouve pas.
- **Style d'écriture du site** : tout texte visible (bloc réactions, fenêtre de connexion, page Confidentialité, onglet admin, email de notification) suit la skill `blog-writing-style`, notamment l'interdiction du tiret cadratin.
- **Commits** : au nom de Balbino uniquement, sans aucune mention de Claude.

## Approches considérées

| Approche | Principe | Pour | Contre |
|---|---|---|---|
| **A. Tout passe par le site (retenue)** | Le navigateur envoie chaque commentaire ou like au serveur du site. Le serveur vérifie la session, contrôle le texte, écrit en base avec la clé secrète et envoie l'email. | Même méthode que les statistiques, déjà en production. Tous les contrôles (longueur, rythme, compte bloqué) au même endroit. Base fermée au public. Modération simple depuis l'admin. | Un nouveau commentaire n'apparaît chez les autres qu'au rechargement. |
| B. Le navigateur écrit directement dans Supabase | Des règles de sécurité dans la base décident qui écrit quoi. Une fonction hébergée chez Supabase envoie l'email. | Moins de code sur le site, affichage en direct possible. | Sécurité éclatée entre règles SQL et une fonction de plus à déployer et surveiller. Limiter le spam plus difficile. |

Écartés d'emblée : garder Giscus (connexion GitHub seulement, alors que Balbino veut Google ou email) ; Disqus (publicité et traceurs, contraire à la page Confidentialité) ; les services hébergés payants (abonnement, comptes séparés de l'admin).

Choix de Balbino : **A**.

## Décisions prises avec Balbino

- Lecture libre. Connexion par Google ou par code email, demandée seulement pour commenter ou liker.
- Commentaires publiés tout de suite. Email à Balbino à chaque nouveau commentaire. Masquer ou supprimer depuis l'admin.
- Bloc réactions sur le blog, la recherche et les projets. Pour les projets, le bloc n'apparaît qu'une fois que chaque page projet montrera son projet (aujourd'hui « Coming Soon »).
- Un seul niveau de réponses. Les réponses de Balbino portent un badge « Auteur ».
- Chacun peut modifier ou supprimer ses propres commentaires. Un commentaire modifié affiche « modifié ».
- Likes sur les publications seulement.
- Pas d'email aux visiteurs quand on leur répond.
- Le commentaire Giscus existant devait être recopié, puis Giscus retiré. Vérifié depuis : c'est un essai de Balbino lui-même (« Great ! », 7 avril 2026). Il n'est donc pas recopié. *(Choix de Claude, à confirmer.)*
- Méthode A.

## Conception

### Vue d'ensemble

```
Page de publication (générée à l'avance, inchangée)
  └─ Bloc réactions (composant client, chargé après la page)
       ├─ GET  /api/reactions?kind=blog&slug=...   → likes, commentaires, qui je suis
       ├─ POST /api/likes                          → like / retrait du like
       ├─ POST /api/comments                       → nouveau commentaire ou réponse
       ├─ PATCH / DELETE /api/comments/[id]        → modifier / supprimer le sien
       └─ Fenêtre de connexion
            ├─ Google → Supabase → /auth/callback → retour sur la page
            └─ Email → code à 6 chiffres → connecté sur place

Serveur du site : vérifie la session (cookies Supabase), contrôle, écrit avec la clé secrète,
                  envoie l'email de notification par Gmail.
Admin : /admin/commentaires (nouvel onglet à côté de « Statistiques »).
```

### 1. Pages concernées

- **Blog** : le bloc remplace le `LikeButton` actuel (faux, stocké dans le navigateur) et le `CommentSection` Giscus, au même endroit, sous les boutons de partage.
- **Recherche** : le bloc s'ajoute sous l'article.
- **Projets** : les pages projet affichent aujourd'hui « Coming Soon » au lieu du projet (commit `d34ea8c`). Décision de Balbino : le bloc est prêt pour les projets (rubrique `projects` acceptée par le serveur), mais il ne s'affiche sur une page projet que lorsque celle-ci montre vraiment son projet. Construire ces pages est un chantier séparé.
- **Certifications** : pas de page par certification, donc pas de bloc.

Rubriques acceptées par le serveur : `blog`, `research`, `projects`. Le serveur refuse un slug qui ne correspond à aucune publication existante.

### 2. Données (Supabase, migration `supabase/migrations/003_comments_likes.sql`)

Sécurité au niveau des lignes activée, aucune règle : seul le serveur, avec la clé secrète, lit et écrit.

- **`profiles`** : un par compte. `user_id` (clé, référence `auth.users`, suppression en cascade), `display_name` (2 à 40 caractères), `avatar_url` (photo Google, ou vide), `blocked_at` (vide sauf si Balbino bloque le compte), `created_at`.
  - Compte Google : nom et photo pris dans le profil Google à la première connexion.
  - Compte email : le visiteur choisit son nom avant son premier commentaire ou like.
- **`comments`** : `id`, `kind`, `slug`, `parent_id` (vide pour un commentaire, l'`id` d'un commentaire de premier niveau pour une réponse), `user_id` (référence `profiles`, suppression en cascade), `body` (1 à 2000 caractères après retrait des espaces), `created_at`, `edited_at`, `hidden_at`, `deleted_at`.
  - Une réponse à une réponse est refusée (contrôle serveur, doublé d'une contrainte en base).
  - Index sur (`kind`, `slug`, `created_at`).
- **`likes`** : `kind`, `slug`, `user_id`, `created_at`. Clé (`kind`, `slug`, `user_id`) : un like par compte et par publication.

Supprimer un compte dans Supabase (Authentication, Users) supprime en cascade son profil, ses commentaires et ses likes.

### 3. Bloc réactions (site public, français et anglais selon la langue de la page)

Sketch :

```
  ♥ 12   J'aime                                    (rempli si j'ai liké)

  Commentaires (4)
  ┌──────────────────────────────────────────────┐
  │ Écrire un commentaire...                     │
  └──────────────────────────────────────────────┘
  Connecté en tant que Awa · Modifier mon nom · Se déconnecter   [Publier]

  (A) Awa · il y a 2 jours
      Très clair, merci pour l'exemple sur le Medumba.
      Répondre · Modifier · Supprimer
        (B) Balbino [Auteur] · il y a 1 jour
            Merci Awa !
  (J) Jean · il y a 3 heures · modifié
      Une question sur le jeu de données...
      Répondre
```

- Commentaires du plus ancien au plus récent ; réponses en retrait sous leur commentaire, du plus ancien au plus récent.
- Photo Google ronde, ou pastille avec l'initiale pour un compte email.
- Badge « Auteur » sur les commentaires du compte dont l'adresse est `ADMIN_EMAIL`.
- Texte affiché comme du texte brut, retours à la ligne conservés. Les adresses web deviennent des liens avec `rel="nofollow ugc noopener"`. *(Choix de Claude : les liens utiles, vers GitHub par exemple, restent cliquables ; `nofollow ugc` retire l'intérêt du spam pour le référencement.)*
- « Répondre », « Modifier » et « Supprimer » ouvrent la saisie sur place. « Modifier » et « Supprimer » n'apparaissent que sur ses propres commentaires.
- Un commentaire supprimé par son auteur disparaît. S'il a des réponses visibles, il reste à sa place sous la forme « Commentaire supprimé », pour que les réponses gardent leur sens ; quand il n'en a plus, il disparaît.
- Un commentaire masqué par Balbino disparaît pour tout le monde, auteur compris, avec ses réponses.
- Les commentaires d'un compte bloqué disparaissent aussi. Cet effet est calculé à l'affichage, sans toucher à `hidden_at` : débloquer le compte les fait réapparaître.
- Chaque commentaire a une ancre (`#commentaire-123`), utilisée par l'email de notification et par l'admin.
- Si les réactions ne se chargent pas (Supabase en pause, réseau), le bloc affiche « Les réactions sont indisponibles pour le moment. » et la page reste intacte.
- Pas de pagination pour l'instant : tous les commentaires visibles sont chargés.

### 4. Connexion des visiteurs

- **Quand** : au clic sur « J'aime », « Publier » ou « Répondre » sans être connecté. La fenêtre de connexion s'ouvre.
- **La fenêtre** : « Continuer avec Google » ou « Recevoir un code par email ». Un lien vers la page Confidentialité.
- **Google** : `signInWithOAuth` vers Google, retour par la route `src/app/auth/callback/route.ts` qui échange le code contre une session puis renvoie sur la page de départ (paramètre `next`, limité aux chemins du site pour éviter une redirection ailleurs).
- **Email** : adresse, puis code à 6 chiffres saisi dans la même fenêtre (`signInWithOtp` avec `shouldCreateUser: true`, puis `verifyOtp`). Pas de lien à cliquer : beaucoup de visiteurs arrivent par LinkedIn ou WhatsApp, dont le navigateur intégré ne recevrait pas la session.
- **Nom d'affichage** : après la première connexion par email, la fenêtre demande « Votre nom tel qu'il apparaîtra » (2 à 40 caractères). Le profil est créé à ce moment. Pour Google, le profil est créé automatiquement avec le nom et la photo Google.
- **Action en attente** : l'action qui a ouvert la fenêtre s'exécute après la connexion. Le texte tapé et l'action en attente sont gardés dans le stockage de session du navigateur, pour survivre à l'aller-retour vers Google, puis effacés.
- **Session** : cookies de session Supabase, posés seulement quand quelqu'un se connecte. Cookies strictement nécessaires, sans bandeau. « Modifier mon nom » et « Se déconnecter » sous la zone de saisie.
- **Noms réservés** : « Balbino », « Tchoutzine » et « ZoxBT » (sans tenir compte des majuscules) sont refusés comme nom d'affichage pour tout autre compte que celui de Balbino, pour qu'on ne puisse pas se faire passer pour lui. *(Choix de Claude.)*
- **Messages d'erreur** en français et en anglais, sur le modèle de `src/lib/auth/login-errors.ts` (Supabase injoignable, envoi de l'email impossible, code invalide ou expiré, trop de demandes).

### 5. Routes serveur

Toutes publiques (hors `/api/admin`), toutes avec des dépendances injectées pour les tests, sur le modèle de `src/lib/analytics/handle-track.ts`.

- **`GET /api/reactions?kind=&slug=`** : total des likes, « j'ai liké » si connecté, commentaires visibles avec leurs réponses (nom, photo, badge auteur, date, « modifié », « c'est le mien »), et le profil du visiteur connecté s'il existe. Jamais d'adresse email. Réponse jamais mise en cache.
- **`POST /api/likes`** `{ kind, slug }` : ajoute ou retire le like du visiteur. Renvoie le nouveau total et l'état.
- **`POST /api/comments`** `{ kind, slug, body, parentId? }` : contrôles dans l'ordre :
  1. session valide, sinon 401 ;
  2. profil existant (sinon le navigateur demande d'abord le nom) et compte non bloqué ;
  3. rubrique et slug existants ;
  4. texte de 1 à 2000 caractères après retrait des espaces ;
  5. `parentId`, s'il est donné, désigne un commentaire visible de premier niveau de la même publication ;
  6. rythme : au plus 5 commentaires par 10 minutes et 30 par jour par compte, commentaires supprimés compris (Balbino exempté), sinon 429 avec un message clair. Les modifications ne sont pas limitées.

  Puis écriture, puis email de notification (sauf pour les commentaires de Balbino). Un échec d'envoi de l'email n'annule pas le commentaire : il est seulement journalisé.
- **`PATCH /api/comments/[id]`** `{ body }` : son propre commentaire seulement, même contrôle du texte, `edited_at` mis à jour.
- **`DELETE /api/comments/[id]`** : son propre commentaire seulement (règle « Commentaire supprimé » ci-dessus).
- **`POST /api/profile`** `{ displayName }` : crée ou modifie son nom d'affichage (2 à 40 caractères, noms réservés refusés).
- Un compte bloqué ne peut plus commenter, répondre, modifier ni liker ; ses likes existants restent comptés. *(Choix de Claude.)*

### 6. Email de notification à Balbino

Envoyé par le serveur du site (Gmail, SMTP) à `ADMIN_EMAIL`.

- Objet : `Nouveau commentaire sur « <titre de la publication> »` (ou `Nouvelle réponse sur « ... »`).
- Corps, en texte simple : nom de l'auteur, son adresse email, date, la rubrique, le texte du commentaire (et, pour une réponse, le début du commentaire auquel il répond), un lien vers le commentaire sur le site (`/fr/...#commentaire-123`) et un lien vers `/admin/commentaires`.

### 7. Admin : onglet « Commentaires » (`/admin/commentaires`, en français)

- L'en-tête admin gagne deux onglets : « Statistiques » (`/admin`) et « Commentaires ». Les futurs onglets d'édition d'articles viendront s'y ajouter.
- Liste de tous les commentaires, du plus récent au plus ancien, avec un filtre « Tous / Masqués ». Chaque ligne : date, publication (lien vers le commentaire sur le site), auteur avec son adresse email, texte, état, nombre de réponses.
- Actions par commentaire : « Masquer » / « Réafficher » ; « Supprimer » (définitif, avec ses réponses, après une confirmation qui le dit).
- Action par auteur : « Bloquer » / « Débloquer ». *(Choix de Claude : contre un visiteur qui insiste, masquer un à un ne suffit pas. Bloquer un compte masque aussi tous ses commentaires.)*
- En haut : nombre total de commentaires et de likes, et la liste des publications les plus likées.
- Protégé par `requireAdmin` et `requireAdminApi`, comme le reste de l'admin. Balbino répond aux commentaires depuis le site lui-même, où il est déjà connecté.

### 8. Retrait de Giscus

- La seule discussion Giscus (`en/blog/introduction-nlp-langues-africaines`, discussion n° 1 du dépôt) ne contient qu'un essai de Balbino. Rien n'est recopié.
- Retrait de `src/components/blog/CommentSection.tsx`, de `LikeButton.tsx` et du paquet `@giscus/react`. La discussion GitHub reste en place.

### 9. Page Confidentialité

Mise à jour en français et en anglais :
- Nouvelle section « Comptes, commentaires et likes » : ce qui est gardé (adresse email, jamais affichée en public ; nom d'affichage ; photo Google ; commentaires ; likes), pourquoi (savoir qui commente et qui like), qui le voit (le nom, la photo et les commentaires sont publics ; l'adresse email n'est vue que par Balbino).
- Connexion Google : Google sait que vous vous êtes connecté à ce site.
- Cookies : un cookie de session, posé seulement si vous vous connectez, pour rester connecté. Toujours aucun cookie de suivi.
- Suppression : écrire à Balbino (lien email existant) pour supprimer son compte, ses commentaires et ses likes.
- La ligne sur Giscus est retirée.

### 10. Mise en place par Balbino (guidée pas à pas, une seule fois)

Ajoutée au guide `docs/setup/` (nouveau fichier `commentaires-et-likes.md`). Claude ne crée aucun compte et ne tape aucun mot de passe ni code.

1. Google Cloud : créer un projet, l'écran de consentement (externe, nom « ZoxBT », domaine `zoxbt.is-a.dev`), un identifiant OAuth « Application Web » avec l'adresse de retour `https://<projet>.supabase.co/auth/v1/callback`, puis **publier l'application**.
2. Supabase, Authentication, Sign In / Providers : activer Google avec l'identifiant et le secret ; **rouvrir les inscriptions**.
3. Supabase, URL Configuration, Redirect URLs : `https://zoxbt.is-a.dev/auth/callback`, l'adresse des prévisualisations Vercel `https://*-zoxbt-projects.vercel.app/auth/callback`, et `http://localhost:3001/auth/callback`.
4. Supabase, Emails : modèles « Confirm signup » et « Magic Link » avec `{{ .Token }}`, en français et en anglais.
5. Supabase, SQL Editor : exécuter `003_comments_likes.sql`.
6. Vercel : `SMTP_USER` (l'adresse Gmail) et `SMTP_APP_PASSWORD` (un mot de passe d'application Gmail, le même que pour Supabase ou un nouveau nommé « Blogfolio site »), cochés pour Production et Preview. Même chose dans `.env.local` pour le développement.

### 11. Tests

- Tests unitaires (Vitest, comme le reste) : contrôle du texte et du nom d'affichage, noms réservés compris ; rubriques et slugs acceptés ; règle du seul niveau de réponses ; limites de rythme et exemption de Balbino ; construction du fil (réponses rangées, masqués exclus avec leurs réponses, comptes bloqués exclus, « Commentaire supprimé » seulement s'il reste des réponses) ; badge auteur ; absence d'adresse email dans la réponse de `GET /api/reactions` ; compte bloqué refusé ; contenu de l'email ; chemin `next` du retour Google limité au site.
- Routes testées avec des dépendances injectées, sans vraie base.
- Essai complet sur une prévisualisation Vercel : connexion Google, connexion par email avec un compte neuf (vérifie le modèle « Confirm signup »), like, commentaire, réponse, modification, suppression, email reçu, masquage et blocage depuis l'admin, visiteur connecté renvoyé hors de `/admin`, page intacte quand Supabase ne répond pas.

## Laissé au constructeur

- Le découpage exact en composants et en fichiers, sur le modèle des statistiques.
- La bibliothèque d'envoi d'email (par exemple `nodemailer`).
- La façon d'embarquer les fichiers MDX dans les routes serveur, ou de construire à la compilation la liste des slugs valides.
- Le rafraîchissement de la session visiteur sur les pages publiques (le proxy ne couvre que `/admin` et `/api/admin`).
- Les textes exacts des boutons et messages, dans le respect du style du site.
- Le style visuel du bloc, dans l'esprit du site (variables CSS existantes, mode sombre compris).

## Pistes pour plus tard

- Pages projet avec leur vrai contenu, puis le bloc réactions dessus.
- Likes sur les commentaires.
- Email aux visiteurs quand on leur répond, avec désabonnement.
- Nombre de commentaires et de likes sur les cartes des listes.
- Suppression de compte en libre-service.
- Commentaires et likes comptés comme actions dans les statistiques, et parcours sur plusieurs jours des visiteurs connectés.

## Ordre de travail

Ce chantier s'appuie sur la branche `feat/visitor-analytics` (clients Supabase, connexion, admin). Proposition : fusionner d'abord cette branche dans `main`, avec l'accord de Balbino, puis construire les commentaires sur une nouvelle branche partie de `main`.

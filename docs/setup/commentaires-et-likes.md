# Mise en place des commentaires et des likes

Ce guide se suit une seule fois, après celui des statistiques (`statistiques-supabase.md`). Il ouvre la connexion des visiteurs par Google et par code email, crée les tables et branche l'email qui vous prévient de chaque commentaire. Compter environ 30 minutes.

Les menus de Google Cloud, de Supabase et de Vercel changent de temps en temps : si un intitulé diffère un peu, cherchez le réglage le plus proche.

## 1. Créer l'accès « Continuer avec Google »

Dans https://console.cloud.google.com :

1. Créez un projet nommé par exemple `ZoxBT Blogfolio`.
2. **APIs & Services**, **OAuth consent screen** (parfois **Google Auth Platform**, **Branding**) :
   - type **External** ;
   - nom de l'application `ZoxBT`, adresse d'assistance `tchoutzine@gmail.com` ;
   - domaine autorisé `zoxbt.is-a.dev`, et lien vers la page Confidentialité `https://zoxbt.is-a.dev/fr/privacy` ;
   - autorisations : seulement `openid`, `email` et `profile` (nom, adresse, photo). Ces autorisations de base ne demandent aucune vérification par Google.
3. **Credentials** (ou **Clients**), **Create credentials**, **OAuth client ID** :
   - type **Web application** ;
   - **Authorized JavaScript origins** : `https://zoxbt.is-a.dev` ;
   - **Authorized redirect URIs** : `https://<projet>.supabase.co/auth/v1/callback`, avec l'adresse de votre projet Supabase (celle de `NEXT_PUBLIC_SUPABASE_URL`).
   - Notez l'identifiant (**Client ID**) et le secret (**Client secret**). Le secret ne se colle jamais dans un message.
4. Revenez à l'écran de consentement (**Audience**) et cliquez sur **Publish app**. Tant que l'application reste en mode « Testing », seuls les comptes de test peuvent se connecter.

Note : l'écran de choix du compte Google affichera l'adresse du projet Supabase (`xxxx.supabase.co`) et non celle du site. L'éviter demanderait un domaine personnalisé Supabase, payant.

## 2. Activer Google et rouvrir les inscriptions dans Supabase

**Authentication**, **Sign In / Providers** :

1. **Google** : activez-le, collez l'identifiant et le secret de l'étape 1, enregistrez.
2. **Allow new users to sign up** : activez-le. Les visiteurs doivent pouvoir se créer un compte pour commenter.

L'admin reste protégé : chaque page de `/admin` et chaque route `/api/admin` vérifie que l'adresse connectée est `ADMIN_EMAIL`. Un visiteur connecté qui ouvre `/admin` est renvoyé vers la page de connexion admin, et le formulaire de connexion admin refuse toujours les adresses inconnues.

## 3. Autoriser le retour sur le site

**Authentication**, **URL Configuration**, **Redirect URLs**, ajoutez ces trois adresses :

- `https://zoxbt.is-a.dev/auth/callback**`
- `https://*-zoxbt-projects.vercel.app/auth/callback**` (les prévisualisations Vercel)
- `http://localhost:3001/auth/callback**` (le développement sur votre ordinateur)

Le `**` final est nécessaire : l'adresse de retour porte la page d'où vient le visiteur (`?next=...`). Laissez **Site URL** à `https://zoxbt.is-a.dev`.

## 4. Envoyer un code aux visiteurs aussi

**Authentication**, **Emails**, onglet **Templates**. Un tout nouveau compte reçoit le modèle **Confirm signup**, un compte existant le modèle **Magic Link** : modifiez les deux de la même façon.

- Objet : `Votre code de connexion / Your sign-in code`
- Corps :

  ```html
  <p>Bonjour,</p>
  <p>Votre code de connexion au Blogfolio de Balbino Tchoutzine :</p>
  <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
  <p>Il expire dans quelques minutes. Si vous n'avez rien demandé, ignorez cet email.</p>
  <hr>
  <p>Hello,</p>
  <p>Your sign-in code for Balbino Tchoutzine's Blogfolio:</p>
  <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
  <p>It expires in a few minutes. If you did not ask for it, ignore this email.</p>
  ```

Vérifiez que « Email OTP Length » vaut toujours **6** (**Sign In / Providers**, fournisseur **Email**).

## 5. Créer les tables

**SQL Editor**, nouvelle requête : collez le contenu de `supabase/migrations/003_comments_likes.sql`, exécutez.

Vérification : **Table Editor** affiche les tables `profiles`, `comments` et `likes`, vides.

## 6. Brancher l'email de notification

Le site vous envoie lui-même un email à chaque nouveau commentaire, par Gmail.

1. Créez un mot de passe d'application Gmail sur https://myaccount.google.com/apppasswords, nommé par exemple `Blogfolio site`. Vous pouvez aussi réutiliser celui de Supabase, mais un mot de passe à part se révoque sans toucher aux codes de connexion.
2. Dans Vercel, projet du site, **Settings**, **Environment Variables**, cochez **Production** et **Preview** :

   | Nom | Valeur |
   |---|---|
   | `SMTP_USER` | `tchoutzine@gmail.com` |
   | `SMTP_APP_PASSWORD` | le mot de passe d'application, sans espaces |

3. Ajoutez les mêmes lignes dans `.env.local` pour tester sur votre ordinateur.
4. Redéployez (ou poussez un commit) : les variables ne comptent qu'à la compilation suivante.

Ne collez jamais ce mot de passe dans une conversation, un fichier commité ou une page web. Sans ces variables, tout fonctionne, mais vous ne recevez pas d'email.

## 7. Supprimer un compte sur demande

La page Confidentialité invite les visiteurs à vous écrire pour supprimer leur compte. Pour le faire : **Authentication**, **Users**, cherchez l'adresse, **Delete user**. Son profil, ses commentaires et ses likes sont supprimés avec lui.

Pour simplement faire taire un compte, utilisez plutôt **Bloquer l'auteur** dans l'onglet **Commentaires** de l'admin : c'est réversible.

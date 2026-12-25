# Mise en place des statistiques de visite

Ce guide se suit une seule fois. Il prépare la base de données, l'envoi des codes de connexion et les réglages Vercel. Compter environ 30 minutes.

Les menus de Supabase et de Vercel changent de temps en temps : si un intitulé diffère un peu, cherchez le réglage le plus proche.

## 1. Créer le projet Supabase

1. Créez un compte sur https://supabase.com (connexion avec GitHub possible).
2. Créez un projet nommé par exemple `blogfolio`, région **West EU (Paris)**. Notez le mot de passe de la base dans un endroit sûr.
3. Une fois le projet prêt, ouvrez **Project Settings**, puis la page des clés d'API. Notez :
   - l'adresse du projet (`https://xxxx.supabase.co`) ;
   - la clé publique, qui commence par `sb_publishable_` ;
   - la clé secrète, qui commence par `sb_secret_`. Elle donne tous les droits sur la base : ne la collez jamais dans un message, un fichier commité ou une page web.

## 2. Créer un mot de passe d'application Gmail

Supabase enverra les codes de connexion depuis votre adresse Gmail.

1. Activez la validation en deux étapes sur votre compte Google si ce n'est pas déjà fait.
2. Ouvrez https://myaccount.google.com/apppasswords et créez un mot de passe d'application nommé `Blogfolio`.
3. Notez les 16 caractères affichés : Google ne les remontrera plus.

## 3. Brancher Gmail dans Supabase

Dans Supabase, **Authentication**, puis **Emails**, onglet **SMTP Settings** :

| Réglage | Valeur |
|---|---|
| Enable custom SMTP | activé |
| Sender email | `tchoutzine@gmail.com` |
| Sender name | `Blogfolio` |
| Host | `smtp.gmail.com` |
| Port | `465` |
| Username | `tchoutzine@gmail.com` |
| Password | le mot de passe d'application de l'étape 2 |

## 4. Envoyer un code plutôt qu'un lien

Toujours dans **Authentication**, **Emails**, onglet **Templates**, modèle **Magic Link** :

- Objet : `Votre code de connexion Blogfolio`
- Corps :

  ```html
  <p>Bonjour,</p>
  <p>Votre code de connexion au Blogfolio est :</p>
  <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
  <p>Il expire dans quelques minutes. Si vous n'avez rien demandé, ignorez cet email.</p>
  ```

C'est la présence de `{{ .Token }}` qui fait envoyer un code. Dans les réglages du fournisseur **Email** (**Authentication**, **Sign In / Providers**), vérifiez que la longueur du code (« Email OTP Length ») vaut **6**.

## 5. Fermer les inscriptions et créer votre compte

1. **Authentication**, **Sign In / Providers** : désactivez **Allow new users to sign up**. Personne d'autre que vous ne pourra se connecter pour l'instant.
2. **Authentication**, **Users**, **Add user**, **Create new user** : adresse `tchoutzine@gmail.com`, cochez la confirmation automatique. Le mot de passe demandé ne servira pas : la connexion se fait par code.

## 6. Créer les tables

**SQL Editor**, nouvelle requête : collez le contenu de `supabase/migrations/001_analytics_events.sql`, exécutez. Faites de même avec `supabase/migrations/002_analytics_functions.sql`.

Vérification : **Table Editor** affiche les tables `events` et `daily_salts`, vides.

## 7. Renseigner les variables dans Vercel

Dans Vercel, projet du site, **Settings**, **Environment Variables**, cochez **Production** et **Preview** pour chacune :

| Nom | Valeur |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | l'adresse du projet |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | la clé publique |
| `SUPABASE_SECRET_KEY` | la clé secrète |
| `ADMIN_EMAIL` | `tchoutzine@gmail.com` |

Pour tester en local, copiez `.env.example` en `.env.local` et remplissez les mêmes valeurs. Ce fichier n'est jamais commité.

## 8. Rapprocher le site de la base

Vercel, **Settings**, **Functions**, **Function Region** : choisissez **Paris (cdg1)**, la même zone que la base. Les pages admin se chargeront plus vite.

## 9. Facultatif : le réseau d'origine

Pour voir le réseau d'où vient un visiteur (opérateur, université, entreprise), créez un compte gratuit sur https://ipinfo.io, copiez votre jeton et ajoutez la variable `IPINFO_TOKEN` dans Vercel. Sans elle, cette colonne reste simplement vide.

## 10. Si Supabase se met en pause

Sur l'offre gratuite, Supabase met un projet en pause après 7 jours de faible activité, et prévient par email une semaine avant. Avec des visites enregistrées chaque jour, cela ne devrait pas arriver.

Si c'est le cas, le site continue de s'afficher normalement, mais les visites ne sont plus enregistrées et la page admin affiche un message. Pour relancer : ouvrez https://supabase.com, choisissez le projet et cliquez sur **Restore project**.

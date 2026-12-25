# Statistiques de visite et page admin privée

Date : 25 décembre 2026
Statut : en attente de validation

## Intention

Balbino veut savoir le plus de choses possible sur les personnes qui visitent son blogfolio (https://zoxbt.is-a.dev), et le consulter dans une page admin privée sur son propre site, réservée à lui seul.

Ce chantier pose aussi la base technique des deux suivants : la connexion par email des visiteurs pour commenter les articles, puis les vrais likes. La base de données et la connexion construites ici serviront telles quelles.

Ordre des chantiers convenu :
1. **Ce document** : base commune (Supabase et connexion admin), suivi des visites, page admin, carte animée, page Confidentialité.
2. Connexion des visiteurs et commentaires (chantier à concevoir ensuite, modération depuis la même page admin).
3. Corrections du bilan du site (pages fantômes, sitemap, langue, chiffres, images, lint) : chantier séparé, voir la fin du document.

## Objectifs

- Enregistrer chaque page vue et chaque action importante des visiteurs humains, sans cookie de suivi.
- Afficher tout cela dans une page admin privée, avec des graphiques, des filtres croisés et une carte du monde animée.
- Protéger la page admin par une connexion par code à 6 chiffres envoyé par email, réservée au propriétaire.
- Informer les visiteurs avec une page Confidentialité en français et en anglais.

## Hors périmètre

- Comptes visiteurs, commentaires, likes réels : chantier suivant. Giscus reste en place d'ici là.
- Reconnaître un visiteur anonyme d'un jour à l'autre (décision : pas de cookie, pas de bandeau).
- Notifications ou résumés par email.
- Les corrections du bilan du site.
- Google Analytics ou tout autre traceur tiers.

## Anti-objectifs (échec même si « ça marche »)

- Un bandeau de cookies sur le site public.
- Stocker des adresses IP en clair, même temporairement en base.
- Ralentir le site public : le script de suivi doit être minuscule, chargé après la page, et ne jamais bloquer l'affichage.
- Casser le site si Supabase est en panne ou en pause : le suivi échoue en silence, le site s'affiche normalement.
- Une page admin accessible ou indexable par quelqu'un d'autre que le propriétaire.
- Compter les robots, ou les propres visites du propriétaire, comme des visiteurs.

## Contraintes

- **Site** : Next.js 16 (App Router), React 19, Tailwind 4, hébergé sur Vercel (offre Hobby). Le segment dynamique `src/app/[locale]` capture aujourd'hui toute adresse de premier niveau : les nouvelles routes `admin` et `api` doivent être des segments statiques (qui ont priorité sur `[locale]`). `src/app/layout.tsx` ne rend pas de `<html>` : la page admin doit avoir son propre layout avec `<html>` et `<body>`.
- **Supabase, offre gratuite** : 500 Mo de base, 2 projets actifs, mise en pause après 7 jours de faible activité. Le site enregistrant des visites en continu, la pause ne devrait pas arriver. Si elle arrive, le suivi échoue en silence et la page admin affiche un message expliquant comment relancer le projet.
- **Emails** : le service d'envoi par défaut de Supabase n'envoie qu'aux membres de l'équipe du projet et plafonne à 2 emails par heure. Il faut un SMTP personnalisé : Gmail avec un mot de passe d'application (la validation en deux étapes doit être activée sur le compte Google).
- **Code à 6 chiffres** : Supabase envoie un code plutôt qu'un lien quand le modèle d'email contient `{{ .Token }}`. Choix du code : beaucoup de visiteurs arrivent par LinkedIn ou WhatsApp, qui ouvrent le site dans un navigateur intégré ; un lien cliqué depuis l'email ouvrirait un autre navigateur.
- **Géolocalisation** : Vercel fournit gratuitement, sur toutes les offres, le pays, la région, la ville, la latitude et la longitude de chaque requête reçue par une fonction (en-têtes `x-vercel-ip-*`, ou `geolocation()` de `@vercel/functions`). Ces en-têtes n'existent pas en local : il faut une géolocalisation factice en développement, et tester la vraie sur un déploiement de prévisualisation Vercel.
- **RGPD** : les visiteurs européens imposent une information claire (page Confidentialité). Le suivi sans cookie et sans IP stockée suit le modèle des outils de mesure respectueux de la vie privée (Plausible, Umami), qui fonctionnent sans bandeau.
- **Style d'écriture du site** : tout texte visible (page Confidentialité, libellés de la page admin) suit la skill `blog-writing-style`, notamment l'interdiction du tiret cadratin.

## Approches considérées

| Approche | Principe | Pour | Contre |
|---|---|---|---|
| **A. Suivi maison (retenue)** | Le site enregistre lui-même les visites dans sa base Supabase ; la page admin lit cette base. | Tout au même endroit ; données possédées ; croisements libres (sources × pages × pays × actions) ; même base pour la connexion et les commentaires à venir ; aucun tiers. | Le plus à construire (suivi, filtrage des robots, graphiques). |
| B. Umami intégré | Umami Cloud fait le suivi ; la page admin affiche son tableau de bord. | Moins de travail, suivi éprouvé. | Deux systèmes ; impossible de croiser avec les futurs comptes visiteurs ; historique gratuit limité à 6 mois ; on affiche leur interface, pas la sienne. |
| C. Google Analytics | Traceur Google et rapport intégré. | Le plus riche sur le papier. | Bandeau de cookies obligatoire ; données démographiques masquées sur un petit site ; difficile à intégrer à une page admin. |

Choix de Balbino : **A**.

## Décisions prises avec Balbino

- Approche A, suivi maison.
- Pas de cookie de suivi, pas de bandeau. Un visiteur qui revient le lendemain compte comme nouveau. Le parcours sur plusieurs jours sera disponible pour les visiteurs connectés (chantier suivant).
- Connexion par code à 6 chiffres envoyé par email, envoi via Gmail.
- Page admin conforme à la maquette texte validée (voir « Page admin »).
- Carte animée **C** : bulles pour la période choisie, points en direct par-dessus, bouton « Rejouer » (maquette validée en navigateur, conservée dans `.superpowers/brainstorm/13968-1798193505/content/map-animation.html`).

## Conception

### Vue d'ensemble

```
Visiteur ──(page vue, clics, temps, défilement)──► POST /api/track (fonction Vercel)
                                                        │  géolocalisation Vercel, analyse du navigateur,
                                                        │  filtrage des robots, empreinte du jour
                                                        ▼
                                                 Supabase Postgres (table events)
                                                        ▲
Propriétaire ──(code par email, Supabase Auth)──► /admin (pages serveur, vérification admin)
```

### 1. Collecte côté navigateur

Un petit composant client chargé dans `src/app/[locale]/layout.tsx`, après l'affichage :

- **Page vue** à chaque navigation (y compris les navigations internes de l'App Router) : chemin, langue (`fr`/`en`), référent, paramètres `utm_*` et `ref`, largeur d'écran, langue du navigateur, et un identifiant de page vue tiré au hasard et gardé en mémoire (pas dans le stockage du navigateur).
- **Engagement**, envoyé quand la page est quittée ou masquée (`visibilitychange`/`pagehide`, via `navigator.sendBeacon`), et aussi lors d'une navigation interne vers une autre page, qui ne déclenche pas ces événements : temps passé avec la page visible, et défilement maximal en pourcentage. Il complète la page vue correspondante grâce à son identifiant.
- **Clics importants** :
  - téléchargement du CV (FR ou EN) ;
  - liens sortants (GitHub, LinkedIn, X, Zindi, dépôts de solutions, etc.), avec l'adresse cible ;
  - boutons de partage (X, LinkedIn, WhatsApp, copie du lien) ;
  - formulaire de contact envoyé avec succès ;
  - changement de langue.
- Rien n'est envoyé depuis `/admin`, ni si l'appareil porte le drapeau « ne pas me compter » (voir section 4).
- Les envois sont « tirer et oublier » : aucune erreur visible, aucun nouvel essai insistant.

### 2. Réception côté serveur (`/api/track`)

Pour chaque événement reçu :

1. **Écarter les robots** d'après le navigateur déclaré (bibliothèque du type `isbot`). Le suivi dépendant de JavaScript, la plupart des robots sont déjà absents.
2. **Écarter le propriétaire** : si la requête porte une session admin Supabase valide, ne rien enregistrer.
3. **Calculer l'empreinte du jour** : `sha256(sel_du_jour + IP + navigateur déclaré)`. Le sel change chaque jour, est stocké en base le temps de la journée puis supprimé (après 2 jours au plus). L'IP n'est jamais enregistrée. Cette empreinte permet de compter les visiteurs distincts d'une journée et de regrouper les pages d'une même visite, mais pas de reconnaître quelqu'un le lendemain.
4. **Géolocaliser** avec les données Vercel : pays, région, ville, latitude, longitude.
5. **Réseau d'origine** (facultatif) : nom de l'organisation propriétaire du réseau (opérateur, université, entreprise) si une source gratuite et fiable existe, interrogée sans stocker l'IP. Sinon la colonne reste vide. Laissé à l'appréciation du constructeur.
6. **Analyser le navigateur** : type d'appareil (mobile, tablette, ordinateur), système, navigateur.
7. **Classer la provenance** à partir du référent et des paramètres `utm_*`/`ref` : LinkedIn (dont `lnkd.in`), Google et autres moteurs, WhatsApp, Facebook, X (`t.co`), GitHub, Zindi, autre site (avec son domaine), Direct.
8. **Limiter le débit** par empreinte (par exemple 60 événements par minute au plus) pour qu'un script ne puisse pas gonfler les chiffres. Le compte se fait en base : la mémoire des fonctions Vercel n'est pas partagée entre leurs instances.
9. **Insérer** avec la clé serveur Supabase. Toute erreur est avalée : la réponse reste un succès vide.

### 3. Données (Supabase Postgres)

Esquisse, à affiner par le constructeur :

- `events` : `id`, `created_at`, `type` (`pageview`, `click`), `name` du clic, `target`, `pageview_id`, `path`, `locale`, `visitor_hash`, `referrer_host`, `source`, `utm_source`, `utm_medium`, `utm_campaign`, `country`, `region`, `city`, `lat`, `lon`, `network`, `device`, `os`, `browser`, `screen_w`, `lang`, `duration_ms`, `scroll_pct` (ces deux derniers mis à jour par l'engagement).
- `daily_salts` : `day`, `salt`.
- Index sur `created_at`, `path`, `source`, `country`.
- **Sécurité au niveau des lignes activée partout**, sans aucune politique pour les visiteurs anonymes : seules les fonctions serveur (clé serveur) écrivent et lisent. La clé serveur ne sort jamais du serveur.
- Conservation : les événements bruts sont gardés indéfiniment. À faible trafic, 500 Mo représentent plusieurs années. Si la base approche de la limite, regrouper les vieux événements par jour.
- Les visites se reconstituent à la lecture : les pages d'une même empreinte, dans l'ordre, coupées après 30 minutes d'inactivité.

### 4. Connexion admin

- Supabase Auth, connexion par email avec code à 6 chiffres. Création de compte désactivée pour l'instant (`shouldCreateUser: false`) : seul le compte admin, créé à la main dans Supabase, peut se connecter. Le chantier des commentaires ouvrira la création de comptes.
- Est admin l'adresse définie dans la variable d'environnement `ADMIN_EMAIL` (par défaut tchoutzine@gmail.com, l'adresse de contact du site). La vérification se fait côté serveur à chaque chargement de page admin et à chaque appel d'API admin, pas seulement dans le navigateur.
- Gestion des sessions par cookies avec `@supabase/ssr` (ce cookie de connexion est strictement nécessaire, il ne demande pas de consentement).
- Page `/admin/connexion` : champ email, puis champ code. Sessions longues (pour ne pas retaper un code à chaque visite).
- Bouton « Ne pas me compter sur cet appareil » dans l'admin : pose un drapeau local qui coupe le script de suivi, utile sur un téléphone où le propriétaire n'est pas connecté.
- `/admin` : absent du menu, `noindex`, et `Disallow` dans le futur `robots.txt`.

### 5. Page admin (`/admin`, en français seulement)

Maquette texte validée :

```
┌───────────────────────────────────────────────────────┐
│ Période : [Aujourd'hui] [7 j] [30 j] [Tout]           │
├─────────────┬─────────────┬─────────────┬─────────────┤
│ Visiteurs   │ Pages vues  │ Temps moyen │ CV téléch.  │
├─────────────┴─────────────┴─────────────┴─────────────┤
│ Visites par jour                                      │
├───────────────────────────┬───────────────────────────┤
│ Pages les plus lues       │ D'où ils viennent         │
├───────────────────────────┼───────────────────────────┤
│ Pays et villes            │ Appareils et navigateurs  │
├───────────────────────────┴───────────────────────────┤
│ Carte animée (section 6)                              │
├───────────────────────────────────────────────────────┤
│ En ce moment : N visiteurs · Dernières visites        │
│ 10:42 Douala · LinkedIn → Zindi Chad → CV ⬇           │
└───────────────────────────────────────────────────────┘
```

- **Période** : aujourd'hui, 7 jours, 30 jours, tout. Tous les blocs la respectent.
- **Chiffres clés** : visiteurs distincts (somme des visiteurs distincts de chaque jour), pages vues, temps moyen par page, téléchargements du CV.
- **Visites par jour** : courbe ou barres sur la période.
- **Listes** : pages les plus lues ; provenances ; pays et villes ; appareils, systèmes, navigateurs ; langues ; liens sortants les plus cliqués ; réseaux d'origine si disponibles.
- **Filtres croisés** : un clic sur une valeur (LinkedIn, Cameroun, un article, mobile…) filtre toute la page. Les filtres actifs s'affichent en étiquettes retirables et vivent dans l'adresse (`?periode=30j&source=LinkedIn`), pour pouvoir garder une vue en favori.
- **Détail d'un article** : lecteurs, temps moyen, défilement moyen (jusqu'où ils lisent), provenances, pays.
- **En ce moment** : visiteurs distincts actifs dans les 5 dernières minutes.
- **Dernières visites** : fil des visites récentes, chacune avec heure, ville, provenance et l'enchaînement de ses pages et clics.
- **Utilisable sur téléphone** : le propriétaire consultera probablement ses chiffres sur mobile.
- Respecte le thème clair/sombre et les variables CSS du site.
- Message clair si Supabase est en pause ou injoignable.

### 6. Carte animée (choix C)

Reprend la maquette validée :

- Carte du monde en SVG (projection de type Natural Earth, contours de pays `world-atlas`, sans l'Antarctique), sur fond sombre comme dans la maquette, quel que soit le thème.
- **Bulles bleues** : une par ville, de surface proportionnelle au nombre de visites sur la période et les filtres choisis.
- **Points verts en direct** : chaque nouvelle visite fait apparaître un point pulsé à sa ville, avec un bandeau « heure · ville (pays) · provenance → page ». Rafraîchissement toutes les 5 à 10 secondes (interrogation du serveur ou temps réel Supabase, au choix du constructeur).
- **Bouton « Rejouer »** : efface les bulles et rejoue les événements de la période en une douzaine de secondes, avec barre de progression, date courante et total cumulé, puis revient à l'état normal.
- **Zoom** : boutons Monde, Afrique, Cameroun, plus zoom à la molette ou au pincement. Nécessaire parce que les visites camerounaises se superposent à l'échelle du monde.
- Un clic sur une bulle filtre la page sur cette ville.

### 7. Page Confidentialité

- `/fr/confidentialite` et `/en/privacy` (ou un même segment traduit, au choix du constructeur), liée depuis le pied de page.
- Contenu : ce qui est mesuré (pages, clics, temps, défilement, provenance, localisation approximative déduite de l'IP, appareil) ; ce qui ne l'est pas (pas de cookie de suivi, IP jamais stockée, pas de revente, pas de traceur tiers) ; hébergeurs et sous-traitants (Vercel, Supabase) ; durée de conservation ; responsable et contact (Balbino Tchoutzine, adresse de contact du site) pour toute question ou demande de suppression.
- Texte relu selon la skill `blog-writing-style`.

### 8. Mise en place par Balbino (guidée pas à pas, une seule fois)

Claude ne peut pas créer de comptes ni saisir de mots de passe ou de clés : ces étapes reviennent à Balbino, avec un guide détaillé.

1. Créer un compte et un projet Supabase (région : voir « Laissé au constructeur »).
2. Créer un mot de passe d'application Gmail.
3. Dans Supabase : renseigner le SMTP Gmail, mettre `{{ .Token }}` dans le modèle d'email de connexion, créer le compte admin.
4. Exécuter le script SQL fourni (tables, index, sécurité).
5. Ajouter les variables d'environnement dans Vercel : adresse du projet, clé publique, clé serveur, `ADMIN_EMAIL`.

### 9. Tests

- Tests unitaires : classement des provenances, analyse du navigateur, filtrage des robots, empreinte du jour (même entrée et même jour donnent la même empreinte, le jour suivant en donne une autre), limitation de débit.
- Tests d'accès : `/admin` et les API admin refusent un visiteur non connecté et un compte non admin.
- Le suivi ne casse rien quand Supabase est injoignable (le site s'affiche, aucune erreur visible).
- Vérification sur un déploiement de prévisualisation Vercel : vraie géolocalisation, page vue enregistrée, engagement enregistré à la fermeture, clic CV enregistré, propres visites exclues.
- `npm run build` sans erreur.

## Laissé au constructeur

- Bibliothèques : analyse du navigateur, détection des robots, graphiques (légères de préférence, cohérentes avec le style du site), carte (d3-geo et topojson comme dans la maquette, ou équivalent).
- Interrogation du serveur ou temps réel Supabase pour le direct.
- Requêtes d'agrégation : vues SQL, fonctions Postgres ou requêtes côté serveur.
- Région Supabase et région des fonctions Vercel : les choisir proches l'une de l'autre (par exemple toutes deux en Europe, plus près des visiteurs camerounais et européens que la région américaine par défaut de Vercel).
- Source du réseau d'origine, ou son abandon s'il n'existe pas d'option gratuite fiable.
- Seuils exacts (limite de débit, coupure de visite à 30 minutes, fenêtre « en ce moment » à 5 minutes) si l'usage montre mieux.
- Découpage en fichiers et en composants.

## Pistes pour plus tard

- Ajouter `?ref=cv` aux liens présents dans les CV PDF, pour voir qui arrive depuis le CV (modification des PDF par Balbino).
- Résumé hebdomadaire par email.
- Exporter les données en CSV.

## Chantier séparé : corrections du bilan du site (25 décembre 2026)

Relevées pendant le tour complet du site, à traiter dans un chantier à part :

1. Toute adresse de premier niveau inventée (`/xyz`, `/robots.txt`, `/sitemap.xml`) affiche l'accueil avec `lang="xyz"` : restreindre `[locale]` à `fr`/`en` et ajouter une vraie page 404.
2. Pas de `robots.txt` ni de `sitemap.xml`.
3. La racine redirige toujours vers `/fr`, sans tenir compte de la langue du navigateur.
4. Statistiques de l'accueil et catégories de compétences en français sur la version anglaise ; « 15+ certifications » et « 10+ projets » ne correspondent plus au contenu (11 et 5).
5. Les liens `hreflang` de chaque page pointent vers l'accueil ; pas d'adresse canonique.
6. Couvertures des cartes du blog et de la recherche en `<img>` brut (jusqu'à 2,1 Mo) ; images d'aperçu au partage non optimisées (aperçu WhatsApp souvent absent).
7. Pas de configuration ESLint : `npm run lint` échoue.
8. Finitions : libellés du formulaire de contact non reliés aux champs, 15 images inutilisées dans `public/`, deux articles « Bientôt » datés de 2024, espace avant les deux-points dans un titre anglais, pas de flux RSS.

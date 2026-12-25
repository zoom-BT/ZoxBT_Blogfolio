# Statistiques de visite et page admin : plan de construction

> **Pour les agents :** sous-skill requise : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans pour exécuter ce plan tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** enregistrer les visites du blogfolio sans cookie dans Supabase, et les afficher dans une page admin privée (connexion par code email) avec filtres croisés et carte animée.

**Architecture :** un petit composant client envoie pages vues, clics et engagement à `POST /api/track` ; la fonction Vercel enrichit (géolocalisation Vercel, appareil, provenance, empreinte du jour) et insère dans Postgres avec la clé secrète. La page admin, protégée par Supabase Auth et un proxy Next, lit la base via des fonctions SQL d'agrégation. La carte est un composant client d3-geo qui interroge deux API admin (direct et rejeu).

**Pile technique :** Next.js 16.1.6 (App Router), React 19, Tailwind 4, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), `@vercel/functions`, `isbot`, `ua-parser-js` 1.x, d3-geo, d3-zoom, d3-selection, topojson-client, world-atlas, Vitest.

**Spec :** `docs/superpowers/specs/2026-12-25-visitor-analytics-admin-design.md`

## Contraintes globales

- Travail sur la branche `feat/visitor-analytics` créée depuis `main`. Jamais de commit sur `main`, jamais de push sans l'accord explicite de Balbino.
- **Commits au nom de Balbino uniquement : aucune ligne `Co-Authored-By`, aucune mention de Claude dans les messages.** Format conventionnel : `feat:`, `fix:`, `test:`, `docs:`, `chore:`.
- Next 16 : le proxy est `src/proxy.ts` et exporte une fonction nommée `proxy`. `cookies()` de `next/headers` est asynchrone.
- `src/app/admin/**` et `src/app/api/**` sont des segments statiques (prioritaires sur `[locale]`). `src/app/admin/layout.tsx` rend son propre `<html lang="fr">` et `<body>`, car `src/app/layout.tsx` n'en rend pas.
- Pas de cookie de suivi, pas de stockage navigateur pour suivre les visiteurs. Seule exception : le drapeau local `blogfolio-no-track`, posé volontairement par le propriétaire.
- L'IP n'est jamais écrite en base ni dans les logs.
- `/api/track` répond toujours `204` sans corps, ne lève jamais d'erreur, et le script client n'affiche jamais rien.
- Variables d'environnement : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `ADMIN_EMAIL` (défaut `tchoutzine@gmail.com`), `IPINFO_TOKEN` (facultative). Si l'une des trois premières manque : le suivi ne fait rien, l'admin affiche « Configuration Supabase manquante ».
- Fuseau horaire de l'admin et du découpage par jour : `Africa/Douala` (UTC+1, sans heure d'été).
- Les modules purs testés par Vitest n'importent ni `server-only`, ni `next/headers`, ni un client Supabase. Tout module qui touche la clé secrète commence par `import 'server-only'`.
- `ua-parser-js` en 1.x (MIT). La 2.x est sous AGPL : interdite.
- Texte visible : skill `blog-writing-style` (aucun tiret cadratin `—`). Admin en français seulement.
- Couleurs de la carte (maquette validée) : fond `#0d1117`, terres `#1c2330`, frontières `#2d3644`, bulles `#58a6ff`, direct `#3fb950`.
- Graphiques : consulter la skill `dataviz` avant d'écrire le premier graphique.
- Chaque tâche qui touche `src/app` ou `src/components` se termine par `npm run build` sans erreur.

## Points de vigilance

1. **Supabase en pause, injoignable ou non configuré** : le site public s'affiche normalement, `/api/track` répond 204, rien dans la console du visiteur ; l'admin affiche un message clair. Tests : tâche 5 (`getSupabaseEnv` renvoie `null`), tâche 6 (`handleTrack` avale une insertion qui échoue).
2. **Navigations internes et effets doublés en mode strict** : exactement une page vue par changement de chemin, et l'engagement de la page précédente envoyé au changement. Test : tâche 7 (`shouldSendPageview`).
3. **Navigateurs intégrés LinkedIn ou WhatsApp sans `navigator.sendBeacon`** : repli sur `fetch` avec `keepalive: true`. Test : tâche 7 (`send`).
4. **Données reçues hostiles** : chemin de 10 000 caractères, types faux, engagement visant la page vue d'un autre visiteur. Tests : tâche 3 (`parseTrackPayload`), tâche 6 (l'engagement n'est appliqué qu'avec l'empreinte du même visiteur).
5. **Casse de l'adresse admin** (`Tchoutzine@Gmail.com`) et futurs comptes non admin : contrôle insensible à la casse, refus pour les autres. Test : tâche 5 (`isAdminEmail`).

---

## Structure des fichiers

```
vitest.config.ts                         configuration des tests (alias @ → src)
.env.example                             liste des variables, sans valeurs
supabase/migrations/001_analytics_events.sql     tables, index, sécurité
supabase/migrations/002_analytics_functions.sql  fonctions d'agrégation
docs/setup/statistiques-supabase.md      guide de mise en place pour Balbino
src/proxy.ts                             session Supabase et garde de /admin
src/lib/analytics/
  source.ts            classement des provenances (pur)
  device.ts            appareil, système, navigateur, robots (pur)
  types.ts             types partagés des événements (pur)
  validate.ts          validation des données reçues (pur)
  hash.ts              empreinte du jour (pur)
  handle-track.ts      logique de réception, dépendances injectées (pur)
  track-deps.ts        dépendances réelles de handleTrack (serveur)
  client.ts            suivi côté navigateur
  dashboard-query.ts   période, filtres, adresses de l'admin (pur)
  dashboard-types.ts   types des données du tableau de bord (pur)
  visits.ts            regroupement des événements en visites (pur)
  labels.ts            libellés lisibles (pur)
  titles.ts            titres des pages à partir du contenu MDX (serveur)
  queries.ts           lectures Supabase pour l'admin (serveur)
src/lib/supabase/
  env.ts               lecture des variables (pur)
  admin-client.ts      client clé secrète (serveur)
  server.ts            client avec cookies de session (serveur)
  browser.ts           client navigateur
src/lib/auth/
  admin.ts             isAdminEmail (pur)
  require-admin.ts     gardes des pages et API admin (serveur)
src/components/analytics/Tracker.tsx
src/components/admin/   LoginForm, AdminHeader, NoTrackToggle, ConfigMissing,
                        PeriodPicker, FilterChips, KpiCards, DailyChart, RankList,
                        LiveFeed, AutoRefresh, TrafficMap, map-geometry.ts
src/app/api/track/route.ts
src/app/api/admin/live/route.ts
src/app/api/admin/replay/route.ts
src/app/admin/layout.tsx, page.tsx, connexion/page.tsx, article/page.tsx
src/app/[locale]/privacy/page.tsx
```

Les tests sont placés à côté de leur module : `source.test.ts` à côté de `source.ts`, etc.

---

### Task 1: Outillage de test et classement des provenances

**Fichiers :**
- Créer : `vitest.config.ts`, `.env.example`, `src/lib/analytics/source.ts`, `src/lib/analytics/source.test.ts`
- Modifier : `package.json` (script `"test": "vitest run"`, dépendance de dev `vitest@^5.1.2`)

**Interfaces :**
- Produit :
  ```ts
  export const SITE_HOSTS: string[]; // ['zoxbt.is-a.dev', 'localhost', '127.0.0.1']
  export const INTERNAL_SOURCE = 'Interne';
  export function classifySource(input: {
    referrer: string | null; utmSource: string | null; ref: string | null; siteHosts: string[];
  }): { source: string; referrerHost: string | null };
  ```

- [ ] **Étape 1 : créer la branche et commiter la spec et ce plan**

  `git checkout -b feat/visitor-analytics`, puis `git add docs/superpowers/specs/2026-12-25-visitor-analytics-admin-design.md docs/superpowers/plans/2026-12-25-visitor-analytics-admin.md` et `git commit -m "docs: add visitor analytics design and implementation plan"`.

- [ ] **Étape 2 : installer Vitest et le configurer**

  `npm i -D vitest@^5.1.2`. `vitest.config.ts` : `resolve.alias` `@` vers `./src`, `test.environment: 'node'`, `test.include: ['src/**/*.test.ts']`.

- [ ] **Étape 3 : écrire les tests qui échouent** (`source.test.ts`)

  ```ts
  const site = ['zoxbt.is-a.dev', 'localhost', 'blogfolio-git-x.vercel.app'];
  const c = (referrer: string | null, utmSource: string | null = null, ref: string | null = null) =>
    classifySource({ referrer, utmSource, ref, siteHosts: site });

  it.each([
    ['https://www.linkedin.com/feed/', 'LinkedIn', 'www.linkedin.com'],
    ['https://lnkd.in/abc', 'LinkedIn', 'lnkd.in'],
    ['android-app://com.linkedin.android/', 'LinkedIn', 'com.linkedin.android'],
    ['https://www.google.cm/', 'Google', 'www.google.cm'],
    ['https://www.bing.com/', 'Bing', 'www.bing.com'],
    ['https://duckduckgo.com/', 'DuckDuckGo', 'duckduckgo.com'],
    ['https://web.whatsapp.com/', 'WhatsApp', 'web.whatsapp.com'],
    ['android-app://com.whatsapp/', 'WhatsApp', 'com.whatsapp'],
    ['https://l.facebook.com/l.php', 'Facebook', 'l.facebook.com'],
    ['https://l.instagram.com/', 'Instagram', 'l.instagram.com'],
    ['https://t.co/xyz', 'X', 't.co'],
    ['https://github.com/zoom-BT', 'GitHub', 'github.com'],
    ['https://zindi.africa/users/x', 'Zindi', 'zindi.africa'],
    ['https://www.youtube.com/watch?v=1', 'YouTube', 'www.youtube.com'],
    ['https://medium.com/@someone', 'medium.com', 'medium.com'],
    ['https://zoxbt.is-a.dev/fr/blog', 'Interne', 'zoxbt.is-a.dev'],
    ['https://blogfolio-git-x.vercel.app/fr', 'Interne', 'blogfolio-git-x.vercel.app'],
  ])('référent %s → %s', (referrer, source, referrerHost) => {
    expect(c(referrer)).toEqual({ source, referrerHost });
  });
  it('sans référent → Direct', () => expect(c(null)).toEqual({ source: 'Direct', referrerHost: null }));
  it('référent illisible → Direct', () => expect(c('pas une url')).toEqual({ source: 'Direct', referrerHost: null }));
  it('ref=cv l’emporte sur le référent', () =>
    expect(c('https://www.google.com/', null, 'cv')).toEqual({ source: 'CV', referrerHost: 'www.google.com' }));
  it('utm_source=linkedin → LinkedIn', () => expect(c(null, 'linkedin').source).toBe('LinkedIn'));
  it('utm_source inconnu gardé en minuscules', () => expect(c(null, 'Newsletter').source).toBe('newsletter'));
  ```

- [ ] **Étape 4 : lancer `npm test`.** Attendu : échec, `classifySource` introuvable.

- [ ] **Étape 5 : implémenter `classifySource` dans `src/lib/analytics/source.ts`**

  Ordre : `ref`, puis `utmSource`, puis référent. Table des valeurs `ref`/`utm_source` connues (insensible à la casse) : `linkedin`→LinkedIn, `whatsapp`→WhatsApp, `google`→Google, `github`→GitHub, `x` et `twitter`→X, `facebook`→Facebook, `zindi`→Zindi, `cv`→CV. Hôte du référent comparé par suffixe de domaine (`linkedin.com`, `lnkd.in`, `com.linkedin.android`, `google.*`, `bing.com`, `duckduckgo.com`, `whatsapp.com`, `wa.me`, `com.whatsapp`, `facebook.com`, `fb.com`, `instagram.com`, `t.co`, `x.com`, `twitter.com`, `github.com`, `zindi.africa`, `youtube.com`, `youtu.be`). Hôte présent dans `siteHosts` → `Interne`. Autre hôte → l'hôte lui-même. `referrerHost` reste l'hôte du référent même quand `ref`/`utm` décide la source.

- [ ] **Étape 6 : lancer `npm test`.** Attendu : tout passe.

- [ ] **Étape 7 : créer `.env.example`** avec les cinq variables des contraintes globales, sans valeurs, une ligne de commentaire en français par variable.

- [ ] **Étape 8 : commiter**

  `git add package.json package-lock.json vitest.config.ts .env.example src/lib/analytics/source.ts src/lib/analytics/source.test.ts` puis `git commit -m "feat: classify visitor traffic sources"`.

---

### Task 2: Appareil, système, navigateur et robots

**Fichiers :**
- Créer : `src/lib/analytics/device.ts`, `src/lib/analytics/device.test.ts`
- Modifier : `package.json` (`ua-parser-js@^1.0.42`, `isbot@^5.2.7` ; `@types/ua-parser-js` en dev si la 1.x n'embarque pas ses types)

**Interfaces :**
- Produit :
  ```ts
  export type Device = 'mobile' | 'tablet' | 'desktop';
  export function parseUserAgent(ua: string): { device: Device; os: string | null; browser: string | null };
  export function isBot(ua: string | null): boolean;
  ```

- [ ] **Étape 1 : écrire les tests qui échouent**

  ```ts
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A146P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

  it('iPhone', () => { const r = parseUserAgent(IPHONE); expect(r.device).toBe('mobile'); expect(r.os).toBe('iOS'); expect(r.browser).toMatch(/Safari/); });
  it('iPad', () => expect(parseUserAgent(IPAD).device).toBe('tablet'));
  it('Windows', () => { const r = parseUserAgent(WIN); expect(r).toMatchObject({ device: 'desktop', os: 'Windows' }); expect(r.browser).toMatch(/Chrome/); });
  it('Android', () => expect(parseUserAgent(ANDROID)).toMatchObject({ device: 'mobile', os: 'Android' }));
  it('Googlebot est un robot', () => expect(isBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true));
  it('aperçu de lien Facebook est un robot', () => expect(isBot('facebookexternalhit/1.1')).toBe(true));
  it('aperçu de lien WhatsApp est un robot', () => expect(isBot('WhatsApp/2.23.20.0 A')).toBe(true));
  it('navigateur vide ou absent est un robot', () => { expect(isBot('')).toBe(true); expect(isBot(null)).toBe(true); });
  it('un iPhone n’est pas un robot', () => expect(isBot(IPHONE)).toBe(false));
  ```

- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec, module introuvable.
- [ ] **Étape 3 : implémenter** `parseUserAgent` (type d'appareil `mobile`/`tablet` de ua-parser, sinon `desktop`) et `isBot` (`isbot` de la bibliothèque, plus chaîne vide ou `null`).
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : commiter** `feat: parse visitor devices and filter bots`.

---

### Task 3: Validation des données reçues et empreinte du jour

**Fichiers :**
- Créer : `src/lib/analytics/types.ts`, `validate.ts`, `validate.test.ts`, `hash.ts`, `hash.test.ts` (dans `src/lib/analytics/`)

**Interfaces :**
- Produit (`types.ts`, qui importe `type Device` de `./device`) :
  ```ts
  export type ClickName = 'cv_download' | 'outbound' | 'share' | 'contact_submit' | 'lang_switch';
  export const CLICK_NAMES: readonly ClickName[];
  export interface EntryContext {
    path: string; locale: 'fr' | 'en' | null; referrer: string | null;
    utmSource: string | null; utmMedium: string | null; utmCampaign: string | null;
    ref: string | null; screenW: number | null; lang: string | null;
  }
  export type TrackPayload =
    | ({ type: 'pageview'; pageviewId: string } & EntryContext)
    | ({ type: 'click'; pageviewId: string; name: ClickName; target: string | null } & EntryContext)
    | { type: 'engagement'; pageviewId: string; durationMs: number; scrollPct: number };
  export interface EventRow {
    type: 'pageview' | 'click'; name: ClickName | null; target: string | null; pageview_id: string;
    path: string; locale: string | null; visitor_hash: string; referrer_host: string | null; source: string;
    utm_source: string | null; utm_medium: string | null; utm_campaign: string | null;
    country: string | null; region: string | null; city: string | null; lat: number | null; lon: number | null;
    network: string | null; device: Device; os: string | null; browser: string | null;
    screen_w: number | null; lang: string | null;
  }
  ```
- Produit : `parseTrackPayload(body: unknown): TrackPayload | null` (`validate.ts`) ; `visitorHash(salt: string, ip: string, ua: string): Promise<string>` et `dayKey(date: Date): string` (`hash.ts`).

- [ ] **Étape 1 : écrire les tests qui échouent**

  `validate.test.ts`, avec `base` = une page vue valide (`pageviewId: '3f2b8c1e-1111-4222-8333-444455556666'`, `path: '/fr/blog/x'`, `locale: 'fr'`, le reste à `null`) :
  - page vue valide → objet identique ;
  - `path: 'fr/blog'` → `null` ;
  - `path` de 10 000 caractères `'/' + 'a'.repeat(9999)` → `path.length === 300` ;
  - `referrer` de 2 000 caractères → longueur 500 ; `utmSource` de 300 → 100 ; `lang` de 100 → 35 ;
  - `locale: 'de'` → `locale: null` ; `screenW: -3` → `null` ; `screenW: 1080.6` → `1081` ;
  - clic avec `name: 'hack'` → `null` ; clic valide `cv_download` avec `target` de 900 caractères → longueur 500 ;
  - `pageviewId: 'x'` → `null` ; `pageviewId: '<script>alert(1)</script>'` → `null` ;
  - engagement `durationMs: -5` → `0` ; `durationMs: 1e12` → `86400000` ; `scrollPct: 140` → `100` ; `scrollPct: 33.4` → `33` ;
  - `type: 'autre'` → `null` ; corps `'hello'`, `null`, `[]` → `null`.

  `hash.test.ts` :
  - `visitorHash('s1', '41.202.207.1', 'UA')` deux fois → même valeur, qui correspond à `/^[0-9a-f]{64}$/` ;
  - sel différent (`'s2'`) → valeur différente ;
  - `dayKey(new Date('2026-12-25T23:30:00Z'))` → `'2026-12-25'`.

- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter.** Règles de `parseTrackPayload` : chaînes tronquées (pas rejetées) aux longueurs ci-dessus ; `pageviewId` doit valider `/^[A-Za-z0-9-]{8,40}$/` sinon rejet ; `path` doit commencer par `/` sinon rejet ; nombres hors bornes ramenés aux bornes puis arrondis ; champ absent ou du mauvais type → `null`. `visitorHash` : SHA-256 de `salt + '|' + ip + '|' + ua` via `crypto.subtle`, en hexadécimal. `dayKey` : date UTC `AAAA-MM-JJ`.
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : commiter** `feat: validate tracking payloads and hash daily visitors`.

---

### Task 4: Schéma Supabase et guide de mise en place

**Fichiers :**
- Créer : `supabase/migrations/001_analytics_events.sql`, `docs/setup/statistiques-supabase.md`

**Interfaces :**
- Produit : tables `public.events` et `public.daily_salts`, consommées par les tâches 6 et 9.

- [ ] **Étape 1 : écrire `001_analytics_events.sql`**

  ```sql
  create table public.events (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    type text not null check (type in ('pageview', 'click')),
    name text check (name in ('cv_download', 'outbound', 'share', 'contact_submit', 'lang_switch')),
    target text,
    pageview_id text not null,
    path text not null,
    locale text,
    visitor_hash text not null,
    referrer_host text,
    source text not null,
    utm_source text, utm_medium text, utm_campaign text,
    country text, region text, city text,
    lat double precision, lon double precision,
    network text,
    device text not null check (device in ('mobile', 'tablet', 'desktop')),
    os text, browser text,
    screen_w int, lang text,
    duration_ms int, scroll_pct smallint
  );
  create index events_created_at_idx on public.events (created_at desc);
  create index events_visitor_idx on public.events (visitor_hash, created_at desc);
  create index events_pageview_idx on public.events (pageview_id);
  create index events_path_idx on public.events (path);
  create index events_source_idx on public.events (source);
  create index events_country_idx on public.events (country);

  create table public.daily_salts (day date primary key, salt text not null);

  alter table public.events enable row level security;
  alter table public.daily_salts enable row level security;
  -- Aucune politique : seule la clé secrète (rôle service_role, qui contourne RLS) lit et écrit.
  revoke all on public.events, public.daily_salts from anon, authenticated;
  ```

- [ ] **Étape 2 : écrire le guide `docs/setup/statistiques-supabase.md`** (en français, sans tiret cadratin), une section numérotée par étape :
  1. Créer le compte et le projet Supabase, région Europe (Paris, `eu-west-3`) ; noter l'adresse du projet, la clé publique (`sb_publishable_…`) et la clé secrète (`sb_secret_…`).
  2. Activer la validation en deux étapes Google puis créer un mot de passe d'application Gmail.
  3. Supabase, Authentication, SMTP : hôte `smtp.gmail.com`, port `465`, utilisateur `tchoutzine@gmail.com`, mot de passe d'application, nom d'expéditeur `Blogfolio`.
  4. Modèle d'email « Magic Link » : objet « Votre code de connexion Blogfolio », corps contenant `{{ .Token }}` ; vérifier que le code fait 6 chiffres.
  5. Désactiver « Allow new users to sign up », puis Authentication, Users, Add user : `tchoutzine@gmail.com`, confirmé automatiquement.
  6. SQL Editor : exécuter `001_analytics_events.sql`, puis `002_analytics_functions.sql`.
  7. Vercel, Settings, Environment Variables (Production et Preview) : les variables de `.env.example`.
  8. Vercel, Settings, Functions, Region : Paris (`cdg1`), proche de la base.
  9. Facultatif : compte IPinfo et variable `IPINFO_TOKEN` pour le réseau d'origine.
  10. Rappel : sur l'offre gratuite, Supabase met en pause après 7 jours de faible activité ; comment relancer le projet.

- [ ] **Étape 3 : relire le SQL** contre `EventRow` (tâche 3) : mêmes noms de colonnes, mêmes valeurs autorisées. La vérification réelle a lieu à la tâche 13.
- [ ] **Étape 4 : commiter** `feat: add analytics database schema and setup guide`.

---

### Task 5: Clients Supabase, contrôle admin et proxy

**Fichiers :**
- Créer : `src/lib/supabase/env.ts`, `env.test.ts`, `admin-client.ts`, `server.ts`, `browser.ts` ; `src/lib/auth/admin.ts`, `admin.test.ts`, `require-admin.ts` ; `src/proxy.ts`
- Modifier : `package.json` (`@supabase/supabase-js@^2.121.0`, `@supabase/ssr@^0.12.7`, `server-only`)

**Interfaces :**
- Produit :
  ```ts
  // env.ts (pur)
  export interface SupabaseEnv { url: string; publishableKey: string; secretKey: string }
  export function getSupabaseEnv(env?: Record<string, string | undefined>): SupabaseEnv | null; // défaut process.env
  export function getAdminEmail(env?: Record<string, string | undefined>): string;          // minuscules, défaut 'tchoutzine@gmail.com'
  // auth/admin.ts (pur)
  export function isAdminEmail(email: string | null | undefined, adminEmail: string): boolean;
  // admin-client.ts (serveur) : clé secrète, sans session persistée
  export function createAdminClient(): SupabaseClient | null;
  // server.ts (serveur) : @supabase/ssr avec les cookies de next/headers
  export async function createServerSupabase(): Promise<SupabaseClient | null>;
  // browser.ts
  export function createBrowserSupabase(): SupabaseClient;
  // auth/require-admin.ts (serveur)
  export async function getAdminUser(): Promise<User | null>;
  export async function requireAdmin(): Promise<User>;              // sinon redirect('/admin/connexion')
  export async function requireAdminApi(): Promise<User | Response>; // sinon Response 401 { error: 'unauthorized' }
  ```

- [ ] **Étape 1 : écrire les tests qui échouent**
  - `isAdminEmail('Tchoutzine@Gmail.com', 'tchoutzine@gmail.com')` → `true` ; `' tchoutzine@gmail.com '` → `true` ; `'autre@gmail.com'` → `false` ; `null` → `false` ; `''` → `false`.
  - `getSupabaseEnv({})` → `null` ; avec seulement l'adresse → `null` ; avec les trois variables → `{ url, publishableKey, secretKey }`.
  - `getAdminEmail({})` → `'tchoutzine@gmail.com'` ; `getAdminEmail({ ADMIN_EMAIL: 'X@Y.com' })` → `'x@y.com'`.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `env.ts` et `auth/admin.ts`**, puis lancer `npm test`. Attendu : tout passe.
- [ ] **Étape 4 : implémenter les clients et les gardes.** `getAdminUser` : `auth.getUser()` puis `isAdminEmail(user.email, getAdminEmail())`. Les fonctions renvoient `null` quand `getSupabaseEnv()` est `null`.
- [ ] **Étape 5 : écrire `src/proxy.ts`.** `config.matcher = ['/admin/:path*', '/api/admin/:path*']`. Crée un client `createServerClient` avec le schéma `getAll`/`setAll` sur la requête et la réponse, appelle `auth.getUser()` pour rafraîchir la session. Pour `/admin` hors `/admin/connexion` sans utilisateur : redirection vers `/admin/connexion`. Ajoute `X-Robots-Tag: noindex, nofollow` à toutes les réponses concernées. Variables absentes : laisse passer.
- [ ] **Étape 6 : `npm test` et `npm run build`.** Attendu : tout passe, la compilation reconnaît le proxy.
- [ ] **Étape 7 : commiter** `feat: add supabase clients, admin guard and proxy`.

---

### Task 6: Réception des événements (`/api/track`)

**Fichiers :**
- Créer : `src/lib/analytics/handle-track.ts`, `handle-track.test.ts`, `track-deps.ts` ; `src/app/api/track/route.ts`
- Modifier : `package.json` (`@vercel/functions@^4.0.8`)

**Interfaces :**
- Consomme : `classifySource`, `INTERNAL_SOURCE`, `SITE_HOSTS` (tâche 1) ; `parseUserAgent`, `isBot` (tâche 2) ; `parseTrackPayload`, `visitorHash`, `dayKey`, `EventRow` (tâche 3) ; `createAdminClient`, `createServerSupabase`, `getAdminUser` (tâche 5).
- Produit :
  ```ts
  export interface TrackContext {
    ip: string; userAgent: string | null; now: Date; siteHosts: string[];
    geo: { country: string | null; region: string | null; city: string | null; lat: number | null; lon: number | null };
  }
  export interface TrackDeps {
    isAdminRequest(): Promise<boolean>;
    getDailySalt(day: string): Promise<string>;
    countRecentEvents(visitorHash: string, since: Date): Promise<number>;
    lastSourceToday(visitorHash: string): Promise<string | null>;
    lookupNetwork(ip: string): Promise<string | null>;
    insertEvent(row: EventRow): Promise<void>;
    updateEngagement(pageviewId: string, visitorHash: string, durationMs: number, scrollPct: number): Promise<void>;
  }
  export const RATE_LIMIT_PER_MINUTE = 60;
  export async function handleTrack(body: unknown, ctx: TrackContext, deps: TrackDeps): Promise<void>; // ne lève jamais
  export function createTrackDeps(): TrackDeps | null; // track-deps.ts, null si Supabase non configuré
  ```

- [ ] **Étape 1 : écrire les tests qui échouent** (`handle-track.test.ts`), avec des dépendances factices `vi.fn()` (sel `'sel'`, 0 événement récent, `lastSourceToday` → `null`, réseau `null`, non admin) et `ctx` = IP `'41.202.207.1'`, iPhone, Douala (`CM`, `LT`, `Douala`, `4.05`, `9.7`) :
  - page vue avec référent LinkedIn → `insertEvent` appelé une fois avec un objet contenant `{ type: 'pageview', source: 'LinkedIn', device: 'mobile', city: 'Douala' }`, `visitor_hash` conforme à `/^[0-9a-f]{64}$/`, et `JSON.stringify(row)` ne contient pas `'41.202.207.1'` ;
  - navigateur Googlebot → `insertEvent` jamais appelé ;
  - `isAdminRequest` → `true` → `insertEvent` jamais appelé ;
  - `countRecentEvents` → `60` → `insertEvent` jamais appelé ;
  - engagement `{ durationMs: 1200, scrollPct: 80 }` → `updateEngagement` appelé avec `(pageviewId, empreinte, 1200, 80)`, où l'empreinte égale celle de la page vue du même `ctx` ; `insertEvent` jamais appelé ;
  - référent interne avec `lastSourceToday` → `'LinkedIn'` → ligne `source: 'LinkedIn'` ; avec `null` → `source: 'Direct'` ;
  - `insertEvent` qui rejette → `handleTrack` se résout sans erreur ;
  - corps invalide → aucune dépendance appelée.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `handleTrack`.** Ordre : valider ; écarter les robots ; écarter l'admin ; sel du jour ; empreinte ; engagement → `updateEngagement` et fin ; limite de débit sur la dernière minute ; provenance (`Interne` → `lastSourceToday` ou `'Direct'`) ; appareil ; réseau ; insertion. Le tout dans un `try`/`catch` qui avale l'erreur.
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : implémenter `track-deps.ts`** (commence par `import 'server-only'`) :
  - `isAdminRequest` : ne crée un client de session que si un cookie commence par `sb-`, puis `getAdminUser() !== null` ;
  - `getDailySalt` : lit `daily_salts` ; s'il manque, insère un sel aléatoire (`crypto.randomUUID()` deux fois concaténé) avec `ignoreDuplicates`, relit, puis supprime les jours antérieurs à J-2 ;
  - `countRecentEvents` : `count` exact (en-tête seulement) sur `visitor_hash` et `created_at >= since` ;
  - `lastSourceToday` : `source` de l'événement le plus récent de cette empreinte, différent de `Interne` ;
  - `lookupNetwork` : `null` sans `IPINFO_TOKEN` ; sinon `GET https://api.ipinfo.io/lite/{ip}?token=…` avec `AbortSignal.timeout(500)`, champ `as_name` ; toute erreur → `null`. Vérifier l'adresse et le champ dans la doc IPinfo au moment de coder ; si l'offre gratuite n'existe plus, renvoyer toujours `null` ;
  - `updateEngagement` : `update({ duration_ms, scroll_pct })` filtré par `pageview_id`, `visitor_hash` **et** `type = 'pageview'`.
- [ ] **Étape 6 : écrire `src/app/api/track/route.ts`.** `POST` : `content-length` supérieur à 4096 → 204 ; corps lu en texte puis `JSON.parse` protégé (`sendBeacon` envoie du `text/plain`) ; `ip = ipAddress(request) ?? '0.0.0.0'` ; `geolocation(request)` converti en nombres ; en développement sans pays, géolocalisation factice Yaoundé (`CM`, `CE`, `Yaoundé`, `3.87`, `11.52`) ; `siteHosts = [...SITE_HOSTS, hôte de la requête]` ; `createTrackDeps()` nul → 204. Renvoie toujours `new Response(null, { status: 204 })`.
- [ ] **Étape 7 : `npm run build`, puis `npm run dev` et `curl -X POST localhost:3000/api/track -d '{}'`.** Attendu : compilation sans erreur, réponse `204`.
- [ ] **Étape 8 : commiter** `feat: receive and store tracking events`.

---

### Task 7: Suivi dans le navigateur

**Fichiers :**
- Créer : `src/lib/analytics/client.ts`, `client.test.ts`, `src/components/analytics/Tracker.tsx`
- Modifier : `src/app/[locale]/layout.tsx` (monter `<Tracker />` après `<Footer />`), `src/components/blog/ShareButtons.tsx`, `src/components/layout/LanguageSwitcher.tsx`, `src/components/contact/ContactForm.tsx`

**Interfaces :**
- Consomme : `TrackPayload`, `EntryContext`, `ClickName` (tâche 3).
- Produit :
  ```ts
  export const NO_TRACK_KEY = 'blogfolio-no-track';
  export function classifyLinkClick(href: string, siteOrigin: string): { name: 'cv_download' | 'outbound'; target: string } | null;
  export function shouldSendPageview(prevPath: string | null, nextPath: string): boolean;
  export function send(payload: TrackPayload, nav?: Pick<Navigator, 'sendBeacon'>, fetchImpl?: typeof fetch): void;
  export function getEntryContext(path: string): EntryContext;   // référent, utm et ref figés au chargement du document
  export function setCurrentPageview(pageviewId: string, ctx: EntryContext): void;
  export function trackClick(name: ClickName, target?: string | null): void;
  export function isTrackingDisabled(pathname: string): boolean; // /admin… ou drapeau NO_TRACK_KEY = '1'
  export function newPageviewId(): string;                       // crypto.randomUUID, repli hexadécimal aléatoire
  ```

- [ ] **Étape 1 : écrire les tests qui échouent** (`client.test.ts`, environnement `node`) :
  - `classifyLinkClick('https://zoxbt.is-a.dev/cv/Tchoutzine_Balbino_CV_Research_FR.pdf', 'https://zoxbt.is-a.dev')` → `{ name: 'cv_download', target: 'Tchoutzine_Balbino_CV_Research_FR.pdf' }` ;
  - `classifyLinkClick('/cv/Tchoutzine_Balbino_CV_Research_EN.pdf', 'https://zoxbt.is-a.dev')` → `cv_download`, cible `'Tchoutzine_Balbino_CV_Research_EN.pdf'` ;
  - `classifyLinkClick('https://github.com/zoom-BT', 'https://zoxbt.is-a.dev')` → `{ name: 'outbound', target: 'https://github.com/zoom-BT' }` ;
  - `'https://zoxbt.is-a.dev/fr/blog'` → `null` ; `'mailto:a@b.c'` → `null` ;
  - `shouldSendPageview(null, '/fr')` → `true` ; `('/fr', '/fr')` → `false` ; `('/fr', '/fr/blog')` → `true` ;
  - `send(p, { sendBeacon: vi.fn(() => true) }, fetchSpy)` → `sendBeacon` appelé avec `'/api/track'` et un `Blob`, `fetchSpy` jamais appelé ;
  - `send(p, undefined, fetchSpy)` → `fetchSpy` appelé avec `'/api/track'` et `{ method: 'POST', body: JSON.stringify(p), keepalive: true, headers: { 'content-type': 'text/plain' } }` ;
  - `sendBeacon` qui lève → repli sur `fetchSpy`, aucune erreur ;
  - `isTrackingDisabled('/admin')` → `true` ; `isTrackingDisabled('/fr/blog')` → `false` (sans `localStorage`).
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `client.ts`.** `send` et `trackClick` n'ont jamais d'effet visible et avalent toute erreur.
- [ ] **Étape 4 : lancer `npm test`.** Attendu : tout passe.
- [ ] **Étape 5 : écrire `Tracker.tsx`** (`'use client'`, rend `null`) :
  - à chaque changement de `usePathname()` : si suivi désactivé, rien ; sinon envoyer l'engagement de la page vue précédente (temps visible cumulé, défilement maximal), puis, si `shouldSendPageview`, une nouvelle page vue avec `newPageviewId()` et `getEntryContext(path)`, et `setCurrentPageview` ;
  - `visibilitychange` : cumule le temps visible ; à `hidden`, envoie l'engagement courant (valeurs cumulées, la base garde la dernière) ; `pagehide` : idem ;
  - défilement (écouteur passif) : `maxScroll = max(maxScroll, (scrollY + innerHeight) / scrollHeight * 100)` ;
  - clic délégué sur `document` (phase de capture) : l'élément le plus proche portant `data-track` donne `trackClick(dataset.track, dataset.trackTarget ?? null)` ; sinon le lien `a[href]` le plus proche passe par `classifyLinkClick`.
- [ ] **Étape 6 : brancher les clics nommés.** `ShareButtons.tsx` : `data-track="share"` et `data-track-target` = `x`, `linkedin`, `whatsapp`, `copy`. `LanguageSwitcher.tsx` : `data-track="lang_switch"` et `data-track-target={lang}`. `ContactForm.tsx` : `trackClick('contact_submit')` quand `data.success`.
- [ ] **Étape 7 : `npm run build`, puis vérifier dans `npm run dev`.** Onglet réseau : un `POST /api/track` à l'ouverture de `/fr`, un engagement puis une page vue à chaque navigation par le menu, un clic `cv_download` sur « CV FR » du pied de page, rien sur `/admin`.
- [ ] **Étape 8 : commiter** `feat: track page views, engagement and key clicks`.

---

### Task 8: Espace admin et connexion par code

**Fichiers :**
- Créer : `src/app/admin/layout.tsx`, `src/app/admin/page.tsx` (provisoire), `src/app/admin/connexion/page.tsx`, `src/components/admin/LoginForm.tsx`, `AdminHeader.tsx`, `NoTrackToggle.tsx`, `ConfigMissing.tsx`

**Interfaces :**
- Consomme : `createBrowserSupabase`, `getSupabaseEnv`, `requireAdmin`, `getAdminUser` (tâche 5) ; `NO_TRACK_KEY` (tâche 7).
- Produit : `AdminHeader` (titre, bouton de déconnexion, `NoTrackToggle`), `ConfigMissing`, réutilisés à la tâche 10.

- [ ] **Étape 1 : écrire `admin/layout.tsx`.** Importe `../globals.css`, `ThemeProvider` de `next-themes` avec `storageKey="portfolio-theme"` comme le site, `metadata = { title: 'Admin', robots: { index: false, follow: false } }` (le modèle `%s | Blogfolio` du layout racine complète le titre), `<html lang="fr" suppressHydrationWarning>`.
- [ ] **Étape 2 : écrire `LoginForm.tsx`.** Étape email : `signInWithOtp({ email, options: { shouldCreateUser: false } })`, message en cas d'échec « Adresse non autorisée ou envoi impossible. » (sans dire laquelle des deux). Étape code : champ `inputMode="numeric"`, `autoComplete="one-time-code"`, `maxLength={6}`, `verifyOtp({ email, token, type: 'email' })`, puis `router.replace('/admin')` ; échec : « Code invalide ou expiré. » Libellés reliés aux champs par `htmlFor`.
- [ ] **Étape 3 : écrire `connexion/page.tsx`.** Variables absentes → `ConfigMissing` ; admin déjà connecté → `redirect('/admin')` ; sinon `LoginForm`.
- [ ] **Étape 4 : écrire `NoTrackToggle` et `AdminHeader`.** Case « Ne pas me compter sur cet appareil » qui lit et écrit `localStorage[NO_TRACK_KEY] = '1'`. Déconnexion : `auth.signOut()` puis `router.replace('/admin/connexion')`.
- [ ] **Étape 5 : écrire `admin/page.tsx` provisoire.** Variables absentes → `ConfigMissing` ; sinon `await requireAdmin()` puis `AdminHeader` et « Tableau de bord » (remplacé à la tâche 10).
- [ ] **Étape 6 : `npm run build`, puis `npm run dev` sans variables.** Attendu : `/admin` et `/admin/connexion` affichent « Configuration Supabase manquante », le site public est inchangé.
- [ ] **Étape 7 : commiter** `feat: add admin area with email code sign-in`.

---

### Task 9: Données du tableau de bord

**Fichiers :**
- Créer : `src/lib/analytics/dashboard-query.ts`, `dashboard-query.test.ts`, `dashboard-types.ts`, `visits.ts`, `visits.test.ts`, `queries.ts` ; `supabase/migrations/002_analytics_functions.sql`

**Interfaces :**
- Produit (`dashboard-query.ts`, pur) :
  ```ts
  export type Period = 'aujourdhui' | '7j' | '30j' | 'tout';      // défaut '7j'
  export const FILTER_COLUMNS = { source: 'source', pays: 'country', ville: 'city', page: 'path',
    appareil: 'device', navigateur: 'browser', systeme: 'os', langue: 'lang', reseau: 'network' } as const;
  export type FilterKey = keyof typeof FILTER_COLUMNS;
  export interface DashboardQuery { period: Period; from: Date | null; filters: Partial<Record<FilterKey, string>> }
  export function parseDashboardQuery(sp: Record<string, string | string[] | undefined>, now: Date): DashboardQuery;
  export function adminHref(q: Pick<DashboardQuery, 'period' | 'filters'>, base?: string): string; // base '/admin'
  export function withFilter(q: DashboardQuery, key: FilterKey, value: string | null): DashboardQuery; // même valeur → retire
  export function withPeriod(q: DashboardQuery, period: Period): DashboardQuery;
  export function filtersToJson(filters: DashboardQuery['filters']): Record<string, string>;       // clés = colonnes
  ```
- Produit (`dashboard-types.ts`, pur) :
  ```ts
  export interface Kpis { visitors: number; pageviews: number; avgDurationMs: number | null; cvDownloads: number }
  export interface DailyPoint { day: string; visitors: number; pageviews: number }
  export interface RankRow { value: string; visitors: number; pageviews: number }
  export type Dimension = 'source' | 'country' | 'city' | 'path' | 'device' | 'browser' | 'os' | 'lang' | 'network' | 'outbound';
  export interface MapBubble { city: string; country: string | null; lat: number; lon: number; visitors: number }
  export interface LiveEvent { id: number; created_at: string; type: 'pageview' | 'click'; name: string | null; target: string | null;
    path: string; city: string | null; country: string | null; lat: number | null; lon: number | null; source: string }
  export interface ReplayPoint { t: string; city: string; lat: number; lon: number }
  export interface ArticleStats { readers: number; avgDurationMs: number | null; avgScrollPct: number | null }
  ```
- Produit (`visits.ts`, pur) :
  ```ts
  export interface VisitEvent { created_at: string; visitor_hash: string; type: 'pageview' | 'click'; name: string | null;
    target: string | null; path: string; city: string | null; country: string | null; source: string }
  export interface Visit { visitorHash: string; start: string; end: string; city: string | null; country: string | null; source: string;
    steps: { at: string; kind: 'page' | 'click'; path: string; name: string | null; target: string | null }[] }
  export const VISIT_GAP_MS = 30 * 60 * 1000;
  export function groupVisits(events: VisitEvent[], gapMs?: number): Visit[]; // visites les plus récentes d'abord
  ```
- Produit (`queries.ts`, serveur, `import 'server-only'`) : `getKpis(q): Promise<Kpis>`, `getDaily(q): Promise<DailyPoint[]>`, `getBreakdown(q, dim: Dimension, limit = 10): Promise<RankRow[]>`, `getMapBubbles(q): Promise<MapBubble[]>`, `getRecentEvents(limit: number): Promise<VisitEvent[]>`, `getOnlineCount(now: Date): Promise<number>`, `getArticleStats(path: string, q): Promise<ArticleStats>`, `getLiveEvents(sinceId: number | null): Promise<{ lastId: number; events: LiveEvent[] }>`, `getReplayPoints(q): Promise<ReplayPoint[]>`. Toute erreur Supabase est levée : la page l'attrape (tâche 10).

- [ ] **Étape 1 : écrire les tests qui échouent**

  `dashboard-query.test.ts`, avec `now = new Date('2026-12-25T10:00:00Z')` :
  - `parseDashboardQuery({}, now)` → `{ period: '7j', from: new Date('2026-12-18T10:00:00Z'), filters: {} }` ;
  - `{ periode: 'aujourdhui' }` → `from` = `new Date('2026-12-24T23:00:00Z')` (minuit à Douala) ;
  - `{ periode: '30j' }` → `new Date('2026-11-25T10:00:00Z')` ; `{ periode: 'tout' }` → `from: null` ; `{ periode: 'nimporte' }` → `'7j'` ;
  - `{ source: 'LinkedIn', pays: 'CM', inconnu: 'x' }` → `filters: { source: 'LinkedIn', pays: 'CM' }` ; `{ source: ['a', 'b'] }` → `source: 'a'` ; valeur de 500 caractères → tronquée à 200 ;
  - `adminHref(withFilter(q30, 'source', 'LinkedIn'))` → `'/admin?periode=30j&source=LinkedIn'` ; appliqué deux fois → `'/admin?periode=30j'` ;
  - `adminHref({ period: '7j', filters: {} })` → `'/admin'` ; `adminHref(q, '/admin/article')` garde la base ;
  - `filtersToJson({ pays: 'CM', page: '/fr/blog/x' })` → `{ country: 'CM', path: '/fr/blog/x' }`.

  `visits.test.ts` :
  - trois événements de la même empreinte à 10:00, 10:05, 10:12 → une visite de trois étapes dans l'ordre, `start` 10:00, `end` 10:12 ;
  - même empreinte à 10:00 et 10:40 → deux visites ;
  - deux empreintes → deux visites, la plus récente d'abord ;
  - `source`, `city`, `country` d'une visite = ceux de son premier événement ; un clic donne une étape `kind: 'click'`.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `dashboard-query.ts`, `dashboard-types.ts` et `visits.ts`**, puis `npm test`. Attendu : tout passe.
- [ ] **Étape 4 : écrire `002_analytics_functions.sql`.** Toutes en `language sql stable`. Un filtre vaut pour une colonne quand `p_filters ->> 'colonne'` n'est pas nul ; colonnes filtrables : `source, country, city, path, device, browser, os, lang, network`. `p_from` nul = depuis le début. Jours calculés avec `(created_at at time zone 'Africa/Douala')::date`.
  - `analytics_match(e public.events, p_filters jsonb) returns boolean` : le prédicat de filtre commun ;
  - `analytics_kpis(p_from timestamptz, p_filters jsonb) returns table(visitors bigint, pageviews bigint, avg_duration_ms numeric, cv_downloads bigint)` : visiteurs = `count(distinct visitor_hash)` (l'empreinte change chaque jour, c'est donc la somme des visiteurs de chaque jour) ; temps moyen sur les pages vues où `duration_ms` existe ;
  - `analytics_daily(p_from timestamptz, p_filters jsonb) returns table(day date, visitors bigint, pageviews bigint)`, jours sans visite inclus à zéro ;
  - `analytics_breakdown(p_from timestamptz, p_filters jsonb, p_dimension text, p_limit int) returns table(value text, visitors bigint, pageviews bigint)` : `p_dimension` contrôlé par `case` sur les colonnes filtrables, plus `outbound` (cible des clics `name = 'outbound'`, comptés dans `pageviews`) ; valeurs nulles exclues ; tri par visiteurs puis pages vues, décroissant ; dimension inconnue → aucune ligne ;
  - `analytics_map(p_from timestamptz, p_filters jsonb) returns table(city text, country text, lat double precision, lon double precision, visitors bigint)` : par ville et pays, coordonnées moyennes, lignes sans coordonnées exclues ;
  - `analytics_article(p_path text, p_from timestamptz) returns table(readers bigint, avg_duration_ms numeric, avg_scroll_pct numeric)` ;
  - `analytics_replay(p_from timestamptz, p_filters jsonb, p_limit int) returns table(t timestamptz, city text, lat double precision, lon double precision)` : pages vues avec coordonnées, les `p_limit` plus récentes, renvoyées dans l'ordre chronologique ;
  - pour chaque fonction : `revoke execute ... from public, anon, authenticated;` puis `grant execute ... to service_role;`.
- [ ] **Étape 5 : implémenter `queries.ts`** avec `createAdminClient()` et `.rpc(nom, { p_from: q.from?.toISOString() ?? null, p_filters: filtersToJson(q.filters), ... })`. `getReplayPoints` : `p_limit` 5000. `getOnlineCount` : empreintes distinctes vues depuis `now - 5 min`. `getLiveEvents(null)` : les 20 derniers événements, ordre chronologique ; `getLiveEvents(id)` : jusqu'à 50 événements d'`id` supérieur, ordre chronologique ; `lastId` = plus grand `id` connu.
- [ ] **Étape 6 : `npm test` et `npm run build`.** Attendu : tout passe. Le SQL est vérifié sur la vraie base à la tâche 13.
- [ ] **Étape 7 : commiter** `feat: add dashboard queries and aggregation functions`.

---

### Task 10: Tableau de bord

**Fichiers :**
- Créer : `src/lib/analytics/labels.ts`, `labels.test.ts`, `titles.ts` ; `src/components/admin/PeriodPicker.tsx`, `FilterChips.tsx`, `KpiCards.tsx`, `DailyChart.tsx`, `RankList.tsx`, `LiveFeed.tsx`, `AutoRefresh.tsx` ; `src/app/admin/article/page.tsx`
- Modifier : `src/app/admin/page.tsx` (remplace la page provisoire)

**Interfaces :**
- Consomme : tâche 9 (requêtes, types, `adminHref`, `withFilter`, `withPeriod`, `groupVisits`) ; `AdminHeader`, `ConfigMissing` (tâche 8) ; `getPosts`, `getProjects`, `getResearch` (`src/lib/content.ts`).
- Produit :
  ```ts
  // labels.ts (pur)
  export function pathLabel(path: string, titles: Record<string, string>): string;
  export function countryName(code: string | null): string;          // Intl.DisplayNames(['fr'], { type: 'region' })
  export function formatDuration(ms: number | null): string;
  export function clickLabel(name: string, target: string | null): string;
  export const DIMENSION_FILTER: Partial<Record<Dimension, FilterKey>>; // source→source, country→pays, city→ville, path→page,
                                                                        // device→appareil, browser→navigateur, os→systeme,
                                                                        // lang→langue, network→reseau (outbound : non filtrable)
  // titles.ts (serveur)
  export function buildTitleMap(): Record<string, string>; // '/fr/blog/<slug>' → titre, idem projets et recherche, fr et en
  ```

- [ ] **Étape 1 : écrire les tests qui échouent** (`labels.test.ts`) :
  - `pathLabel('/fr', {})` → `'Accueil'` ; `pathLabel('/en', {})` → `'Accueil'` ; `pathLabel('/en/blog/x', { '/en/blog/x': 'Titre' })` → `'Titre'` ; `pathLabel('/fr/projects', {})` → `'/projects'` ;
  - `countryName('CM')` → `'Cameroun'` ; `countryName(null)` → `'Inconnu'` ;
  - `formatDuration(130000)` → `'2 min 10 s'` ; `formatDuration(45000)` → `'45 s'` ; `formatDuration(null)` → `'-'` ;
  - `clickLabel('cv_download', 'Tchoutzine_Balbino_CV_Research_FR.pdf')` → `'CV FR ⬇'` ; `clickLabel('outbound', 'https://github.com/zoom-BT')` → `'github.com'` ; `clickLabel('share', 'whatsapp')` → `'Partage WhatsApp'` ; `clickLabel('contact_submit', null)` → `'Message envoyé'` ; `clickLabel('lang_switch', 'en')` → `'Langue EN'`.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `labels.ts` et `titles.ts`**, puis `npm test`. Attendu : tout passe.
- [ ] **Étape 4 : écrire les composants.** Consulter d'abord la skill `dataviz`.
  - `PeriodPicker` : liens Aujourd'hui, 7 j, 30 j, Tout (`adminHref(withPeriod(q, p))`), le choix courant mis en avant ;
  - `FilterChips` : une étiquette retirable par filtre actif (`adminHref(withFilter(q, k, null))`) ;
  - `KpiCards` : Visiteurs, Pages vues, Temps moyen (`formatDuration`), CV téléchargés ;
  - `DailyChart` : barres SVG des visiteurs par jour, largeur fluide, info-bulle avec visiteurs et pages vues ;
  - `RankList` : titre, lignes avec libellé, barre proportionnelle et visiteurs ; chaque ligne d'une dimension filtrable est un lien `adminHref(withFilter(q, DIMENSION_FILTER[dim], value))` ; pour `path`, un lien « détail » vers `adminHref(withFilter(q, 'page', value), '/admin/article')` ;
  - `LiveFeed` : « En ce moment : N visiteurs », puis les 15 visites les plus récentes de `groupVisits(await getRecentEvents(300))` : heure (`Africa/Douala`), ville, provenance, puis étapes jointes par `→` (`pathLabel` ou `clickLabel`) ;
  - `AutoRefresh` (client) : `router.refresh()` toutes les 60 s quand l'onglet est visible.
- [ ] **Étape 5 : écrire `admin/page.tsx`.** `ConfigMissing` si variables absentes ; `await requireAdmin()` ; `parseDashboardQuery(await searchParams, new Date())`. Disposition de la maquette validée : période et filtres ; chiffres clés ; visites par jour ; Pages les plus lues et D'où ils viennent ; Pays (`countryName`) et Villes ; Appareils, Systèmes et Navigateurs ; Langues, Liens sortants, Réseaux d'origine (masqué si vide) ; emplacement de la carte (rempli à la tâche 11) ; `LiveFeed`. Une colonne sur téléphone, deux sur grand écran. Les requêtes partent en parallèle (`Promise.all`) ; en cas d'erreur, afficher « Impossible de joindre Supabase. Le projet est peut-être en pause : ouvrez supabase.com pour le relancer. »
- [ ] **Étape 6 : écrire `admin/article/page.tsx`.** Même garde ; la page lue est `q.filters.page`, obligatoire (sinon `redirect('/admin')`) ; titre `pathLabel`, `getArticleStats(q.filters.page, q)` (lecteurs, temps moyen, défilement moyen en %), puis provenances et pays via `getBreakdown(q, …)`, déjà filtrés sur cette page ; lien retour `adminHref(withFilter(q, 'page', null))`.
- [ ] **Étape 7 : `npm test` et `npm run build`.** Attendu : tout passe.
- [ ] **Étape 8 : commiter** `feat: build the analytics dashboard`.

---

### Task 11: Carte animée

**Fichiers :**
- Créer : `src/components/admin/TrafficMap.tsx`, `src/components/admin/map-geometry.ts`, `map-geometry.test.ts` ; `src/app/api/admin/live/route.ts`, `src/app/api/admin/replay/route.ts`
- Modifier : `src/app/admin/page.tsx` (insère la carte) ; `package.json` (`d3-geo@^3.1.2`, `d3-zoom@^3.0.1`, `d3-selection@^3.0.1`, `topojson-client@^3.1.0`, `world-atlas@^2.0.2` ; en dev `@types/d3-geo`, `@types/d3-zoom`, `@types/d3-selection`, `@types/topojson-client`)

**Interfaces :**
- Consomme : `MapBubble`, `LiveEvent`, `ReplayPoint` (tâche 9) ; `getLiveEvents`, `getOnlineCount`, `getReplayPoints`, `parseDashboardQuery`, `withFilter`, `adminHref` (tâche 9) ; `requireAdminApi` (tâche 5) ; `countryName`, `pathLabel`, `clickLabel` (tâche 10).
- Produit :
  ```ts
  // map-geometry.ts (pur)
  export const ZOOM_BOUNDS: { afrique: [[number, number], [number, number]]; cameroun: [[number, number], [number, number]] };
  //   afrique : [[-20, -36], [55, 38]] ; cameroun : [[8, 1.6], [16.5, 13.1]]  ([[lonMin, latMin], [lonMax, latMax]])
  export function bubbleRadius(visitors: number, k: number): number;          // (2 + 1.5 * sqrt(visitors)) / k
  export function replaySchedule(points: { t: string }[], durationMs: number): number[];
  // TrafficMap.tsx (client)
  export default function TrafficMap(props: { bubbles: MapBubble[]; query: DashboardQuery; titles: Record<string, string>; initialOnline: number }): JSX.Element;
  // GET /api/admin/live?since=<id>   → { online: number; lastId: number; events: LiveEvent[] }
  // GET /api/admin/replay?<requête du tableau de bord> → { points: ReplayPoint[] }
  ```

- [ ] **Étape 1 : écrire les tests qui échouent** (`map-geometry.test.ts`) :
  - `bubbleRadius(0, 1)` → `2` ; `bubbleRadius(100, 1)` → `17` ; `bubbleRadius(100, 2)` → `8.5` ;
  - `replaySchedule([{ t: '2026-12-01T00:00:00Z' }, { t: '2026-12-02T00:00:00Z' }, { t: '2026-12-03T00:00:00Z' }], 12000)` → `[0, 6000, 12000]` ; un seul point → `[0]` ; liste vide → `[]`.
- [ ] **Étape 2 : lancer `npm test`.** Attendu : échec.
- [ ] **Étape 3 : implémenter `map-geometry.ts`**, puis `npm test`. Attendu : tout passe.
- [ ] **Étape 4 : écrire les deux routes API.** `export const dynamic = 'force-dynamic'` ; `const r = await requireAdminApi(); if (r instanceof Response) return r;`. `live` : `since` absent ou non numérique → `null` ; renvoie `getOnlineCount(new Date())` et `getLiveEvents(since)`. `replay` : `parseDashboardQuery` sur les paramètres de l'adresse puis `getReplayPoints`. Erreur Supabase → 503 `{ error: 'unavailable' }`.
- [ ] **Étape 5 : écrire `TrafficMap.tsx`** en reprenant la maquette validée (`.superpowers/brainstorm/13968-1798193505/content/map-animation.html`, présente dans le dossier principal du dépôt, non versionnée) :
  - panneau sombre aux couleurs des contraintes globales, projection `geoNaturalEarth1` ajustée aux pays de `world-atlas/countries-110m.json` sans l'Antarctique (`id` `'010'`) ;
  - bulles bleues `bubbleRadius(visitors, k)` ; clic sur une bulle → `router.push(adminHref(withFilter(query, 'ville', city)))` ;
  - direct : `GET /api/admin/live` toutes les 8000 ms (en pause quand l'onglet est masqué) ; chaque nouvel événement avec coordonnées fait pulser un point vert et met à jour le bandeau « HH:MM · Ville (Pays) · Source → page » (`pathLabel` ou `clickLabel`) ; compteur « N visiteurs en ce moment » ;
  - bouton « ▶ Rejouer » : `GET adminHref(query, '/api/admin/replay')`, efface les bulles, rejoue les points sur 12 000 ms selon `replaySchedule`, avec barre de progression, date courante (`fr-FR`, jour et mois court) et total cumulé, puis remet les bulles de la période ;
  - zoom : boutons Monde, Afrique, Cameroun (`ZOOM_BOUNDS`, transition animée), molette et pincement via `d3-zoom` avec `scaleExtent([1, 40])` ;
  - aucune bulle et aucun événement : message « Pas encore de visite sur cette période ».
- [ ] **Étape 6 : insérer la carte dans `admin/page.tsx`** à l'emplacement prévu, avec `getMapBubbles(q)`, `buildTitleMap()` et `getOnlineCount(new Date())`.
- [ ] **Étape 7 : `npm test` et `npm run build`.** Attendu : tout passe ; les données de carte ne sont chargées que par l'admin (vérifier dans la sortie de compilation que les pages publiques n'ont pas grossi).
- [ ] **Étape 8 : commiter** `feat: add animated traffic map to the dashboard`.

---

### Task 12: Page Confidentialité

**Fichiers :**
- Créer : `src/app/[locale]/privacy/page.tsx`
- Modifier : `src/components/layout/Footer.tsx` (lien « Confidentialité » / « Privacy » vers `/${locale}/privacy`, dans la rangée du bas)

- [ ] **Étape 1 : écrire la page**, avec `generateStaticParams` `fr`/`en` et `generateMetadata` (titre « Confidentialité » / « Privacy »). Contenu en français et en anglais, selon la section 7 de la spec : ce qui est mesuré (pages, clics, temps, défilement, provenance, localisation approximative déduite de l'IP, appareil) ; ce qui ne l'est pas (pas de cookie de suivi, IP jamais stockée, pas de revente, pas de traceur tiers) ; hébergeurs et sous-traitants (Vercel, Supabase) ; conservation ; responsable et contact (Balbino Tchoutzine, `SITE_CONFIG.author.email`) pour toute question ou demande de suppression. Relire avec la skill `blog-writing-style`.
- [ ] **Étape 2 : ajouter le lien du pied de page.**
- [ ] **Étape 3 : `npm run build` et `grep -c "—" "src/app/[locale]/privacy/page.tsx"`.** Attendu : `/fr/privacy` et `/en/privacy` prérendues, `0` tiret cadratin.
- [ ] **Étape 4 : commiter** `feat: add privacy page`.

---

### Task 13: Mise en service et vérification de bout en bout

- [ ] **Étape 1 : mise en place par Balbino** en suivant `docs/setup/statistiques-supabase.md`, accompagné pas à pas. Claude ne crée aucun compte et ne saisit ni mot de passe ni clé.
- [ ] **Étape 2 : avec l'accord de Balbino, pousser la branche** pour obtenir un déploiement de prévisualisation Vercel.
- [ ] **Étape 3 : vérifier sur la prévisualisation**, puis confirmer dans l'éditeur SQL de Supabase :
  - visite de `/fr` depuis un téléphone → une ligne `pageview` avec ville et pays réels ;
  - navigation vers un article → deuxième page vue, même `visitor_hash` ;
  - sortie de la page → `duration_ms` et `scroll_pct` remplis ;
  - clic « CV FR » → `click` `cv_download` ; partage WhatsApp → `click` `share` ;
  - `select * from events order by id desc limit 5` → aucune adresse IP nulle part ;
  - `/admin` sans connexion → redirection vers `/admin/connexion` ; code reçu par email depuis Gmail ; connexion réussie ;
  - une adresse non admin → refus sans envoi de code ;
  - chiffres du tableau de bord cohérents avec la base ; filtre par provenance puis par pays ; détail d'un article ;
  - carte : bulles, point vert lors d'une visite depuis un autre appareil, rejeu, zoom Cameroun, clic sur une bulle ;
  - connecté en admin, ou avec « Ne pas me compter », ses propres visites ne sont pas enregistrées ;
  - `curl -A "Googlebot/2.1" -X POST …/api/track -d '<page vue valide>'` → 204 et aucune ligne.
- [ ] **Étape 4 : `npm test` et `npm run build`.** Attendu : tout passe.
- [ ] **Étape 5 : décider de la fusion** avec la skill superpowers:finishing-a-development-branch.

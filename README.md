# Fiches.ma — by Ousstadi.com

Générateur de **joudadas** (جذاذات تربوية) pour les enseignants au Maroc : primaire, collège et lycée.
Site public : **https://youssefdevelopper10.github.io/add_new_students/**

Dossier local unique : **`C:\Users\LENOVO\Documents\Ousstadi`** (dépôt Git local connecté à GitHub, branche `gh-pages`).
Voir `docs/GITHUB_ET_DEPLOIEMENT.md` pour Git et le déploiement.

## Architecture (100 % cloud, sans serveur à héberger)

| Brique | Rôle |
|---|---|
| **GitHub Pages** (branche `gh-pages`) | Héberge les pages statiques (HTML/CSS/JS) |
| **Supabase Auth** | Comptes : inscription, connexion, mot de passe, session |
| **Supabase PostgreSQL** | Tables `profiles`, `fiches`, `generations`, `settings`, `library_fiches`, `notifications`, `audit_log`, `page_views` |
| **Supabase Edge Function `api`** | Toute l'API : `/api/auth/*`, `/api/fiches`, `/api/generate` (DeepSeek), `/api/admin/*`, `/api/library`, `/api/share/:slug`, `/api/notifications`, `/api/analytics`, `/api/settings` |
| **DeepSeek API** | Rédaction des fiches (clé secrète stockée dans les secrets Supabase) |

Aucun secret dans le code : les clés vivent dans les secrets Supabase et dans `.env` (ignoré par git).

## Fonctionnalités

- **Génération IA** : n'importe quelle leçon, 12 niveaux (Primaire / Collège / Lycée-Bac), 18 matières filtrées par cycle, langue de fiche automatique (arabe, français, anglais, espagnol, éducation islamique → arabe) ou manuelle.
- **Génération réservée aux comptes connectés** (protection des tokens IA) : un visiteur non connecté voit la page d'accueil, et s'il tente de générer, une modale « Compte requis » l'invite à se connecter / créer un compte.
- **Design & couleur** : 4 designs (Classique, Moderne, Minimal, Prestigieux) + 8 couleurs prédéfinies ou couleur personnalisée ; conservés dans la fiche et appliqués aux exports.
- **Éditeur complet de fiche** : modifier titre, unité, leçon, objectifs, matériel, phases, étapes, notes, design, couleur, visibilité.
- **Exports** : **Télécharger Word** et **Télécharger PDF** (PDF direct via html2pdf, repli impression A4) ; plus d'export HTML.
- **Partage** : lien public lecture seule `partage.html?t=...` + QR code, révocable par le propriétaire.
- **Comptes** : inscription/connexion/déconnexion, profil (nom, école), changer mot de passe, mot de passe oublié, réinitialisation par lien e-mail.
- **Fiches par compte** : synchronisation cloud (Supabase), cache local par utilisateur, reprise des fiches invité à la connexion.
- **Écran de blocage violet** : si l'admin suspend un compte avec un message personnalisé, l'utilisateur voit un écran plein violet « Accès bloqué » avec le message, et n'a plus accès à l'application ni à l'API.
- **Bibliothèque** : fiches de démonstration + bibliothèque officielle gérée par l'admin (ajout depuis une fiche, mise « À la une », renommage, suppression).
- **Interface FR / AR (RTL) / EN**, contenu ES, **PWA installable** (manifest + service worker + cache hors-ligne), notifications navigateur.
- **Pages légales** : CGU, confidentialité (loi 09-08), contact.
- **Administration V2** (`admin.html`, rôle `admin`) :
  - Vue d'ensemble : utilisateurs, fiches, générations IA, tokens, coût estimé, **visites**, graphiques par période (7 j / 30 j / tout), coût & tokens par utilisateur, journal d'audit, exports CSV.
  - Utilisateurs : créer, détails (fiches, générations, tokens, coût), impersonation (« Devenir » + bouton « Revenir admin »), rôle admin/professeur, suspension avec message personnalisé, réinitialisation du mot de passe, suppression.
  - Fiches : recherche/filtre, aperçu avec **Télécharger Word / PDF**, édition complète, publier/rendre privée, ajout à la bibliothèque officielle, suppression.
  - Bibliothèque officielle : voir, à la une, renommer, supprimer.
  - Messages : notification ciblée ou à tous les utilisateurs (popup + notification navigateur).
  - Réglages : IA activée, modèle (`deepseek-chat` / `deepseek-flash`), repli local, limites par visiteur et par utilisateur/heure (durables en base), inscriptions on/off, mode maintenance + message, Turnstile anti-spam, analytics, design/couleur par défaut, nom/couleur/slogan du site, annonce globale, URL du site.
- **Sécurité** : CORS restreint à l'origine du site, quotas durables (table `generations`), RLS Supabase, service_role uniquement côté Edge Function, mots de passe hachés, sessions signées (HMAC), admin protégé (`requireAdmin`), journal d'audit.

## Structure

```
Ousstadi/
├─ *.html                  pages du site (index, generator, joudada, bibliotheque,
│                          mes-fiches, editeur, partage, auth, reset-password,
│                          settings, admin, tarifs, faq, a-propos, cgu, cgv,
│                          mentions-legales, remboursement, confidentialite, contact)
├─ manifest.webmanifest    PWA
├─ sw.js                   service worker (cache hors-ligne)
├─ robots.txt / sitemap.xml SEO
├─ assets/css/             base, layout, components, rtl, print, admin
├─ assets/js/              config, core, data, cloud, api, affiche, auth, settings,
│                          generator, library, mes-fiches, joudada-view, modal,
│                          editeur, partage, export-word, export-pdf, admin, reset-password
├─ assets/images/ + video/    logo, icônes, avatars, vidéo promo
├─ locales/                fr, ar, en, es
├─ supabase/
│  ├─ functions/api/index.ts   API complète (Edge Function Deno)
│  └─ migrations/              0001_init.sql → 0008_profile_avatar.sql
├─ docs/schema-joudada.md  schéma du contenu d'une joudada
├─ .env.example            variables d'environnement (Supabase, DeepSeek)
└─ README.md
```

## Déploiement

### 1. Base Supabase (déjà fait sur le projet `bqkpmqfctcqyxdiwuwjf`)
Exécuter les migrations dans l'ordre dans **SQL Editor** :
`supabase/migrations/0001_init.sql`, `0002_admin.sql`, `0003_v2.sql`, `0004_final.sql`.

### 2. Edge Function
```bash
# avec le CLI Supabase et un Personal Access Token
supabase functions deploy api --project-ref bqkpmqfctcqyxdiwuwjf --no-verify-jwt
```
Secrets à définir (Dashboard → Edge Functions → Secrets, ou CLI `supabase secrets set`) :
```
SECRET_KEY=...
FICHES_SUPABASE_URL=https://bqkpmqfctcqyxdiwuwjf.supabase.co
FICHES_SERVICE_KEY=sb_secret_...
FICHES_ANON_KEY=sb_publishable_...
DEEPSEEK_API_KEY=sk-...
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_TIMEOUT=45
GENERATE_LIMIT_PER_HOUR=30
ALLOWED_ORIGIN=https://youssefdevelopper10.github.io
```
Optionnel : configurer le SMTP dans Supabase (Authentication → SMTP) pour garantir la réception des e-mails de « mot de passe oublié ». Configurer aussi l'URL du site et les Redirect URLs (`.../reset-password.html`).

### 3. Site statique (GitHub Pages)
La branche **`gh-pages`** contient uniquement le frontend (HTML/CSS/JS/locales). Un `git push` sur `gh-pages` redéploie automatiquement le site.
La branche **`joudada`** contient le projet complet (frontend + Edge Function + migrations + docs).

## Variables `.env` locales (pour scripts d'administration uniquement)
Copier `.env.example` vers `.env` (ignoré par git) et renseigner les clés Supabase / DeepSeek.

## Tests / vérifications effectués
Parcours vérifiés en réel sur le site public : génération sans compte bloquée (401 + modale), connexion admin, création/détails/impersonation/suspension/suppression d'utilisateurs, écran violet de blocage avec message personnalisé, notifications, édition de fiche, bibliothèque officielle + À la une, aperçu Word/PDF, mode maintenance, réglages, partage public + révocation, analytics, PWA.

## Compte admin
Le compte administrateur est défini dans `public.profiles.role = 'admin'`.
Le propriétaire peut gérer les utilisateurs, les fiches, la bibliothèque, les messages et les réglages depuis `admin.html`.

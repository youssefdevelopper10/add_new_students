# Fiches.ma — by Ousstadi.com

Plateforme de génération et de consultation de **joudadas** (جذاذات تربوية) pour l'enseignement primaire au Maroc.

Charte violette et mise en page de référence : tableau méta (Domaine, Niveau, Unité, Durée, Leçon, Matériel, Objectifs) puis phases avec tableau **Étapes / Activités du Professeur / Activités de l'Apprenant**.

## Fonctionnalités

- **Génération de n'importe quelle leçon** : le professeur choisit le niveau, la matière, saisit librement une leçon (ou une suggestion), la durée et le matériel pédagogique.
- **IA côté serveur (DeepSeek)** : `POST /api/generate` rédige la joudada complète via l'API DeepSeek. La clé reste dans `.env`, jamais dans le JS.
- **Repli automatique** : sans clé API, hors ligne, ou si l'IA renvoie une réponse inutilisable → modèle local (backend puis navigateur) qui produit la même structure. L'interface indique la source (« IA (DeepSeek) » ou « Modèle local »).
- **Modale plein écran** (`100vw × 100vh`) pour lire la fiche sans quitter la page, avec RTL automatique dès qu'un script arabe est détecté (ou matière arabe / éducation islamique).
- **Téléchargement 1 clic `.html`** : fichier autonome (CSS inline, RTL inclus) généré via `Blob` + `URL.createObjectURL()`, sans boîte d'impression.
- **Mes fiches générées** : historique local (`localStorage`) des fiches créées ou ouvertes, avec ouverture, téléchargement et suppression.
- **Bibliothèque** : filtres niveau / matière et recherche sur le titre, l'unité, la leçon, les objectifs et la matière. Les fiches s'ouvrent dans la modale.
- Exports **PDF** (impression A4) et **Word** (`.doc` compatible) conservés.
- Interface trilingue **FR (défaut) / AR / EN**, responsive mobile-first (aucun débordement horizontal).

## Lancer le projet

```powershell
cd C:\Users\LENOVO\Documents\python\joudada-app
pip install -r requirements.txt
python run.py
```

Ouvrir <http://127.0.0.1:5000>.

Sans clé API, l'application fonctionne déjà (modèle local). Pour activer l'IA :

1. Copier `.env.example` en `.env`.
2. Renseigner `DEEPSEEK_API_KEY=sk-...` (et éventuellement `DEEPSEEK_MODEL`, par défaut `deepseek-chat`).

```ini
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_TIMEOUT=45
PORT=5000
```

`.env` est ignoré par git. Le frontend peut aussi être ouvert directement en double-clic (`index.html`) : il bascule alors automatiquement en génération locale sans réseau.

## API

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/api/health` | `{ ok, ai_configured, provider, model }` |
| `POST` | `/api/generate` | Génère une joudada : `{ level, subject, title, unit?, duration?, material?, language?, notes? }` → `{ content, provider }` |

- `provider` vaut `"deepseek"` (IA) ou `"template"` (repli serveur).
- `language` vide/`auto` → détection automatique : script arabe (`/[\u0600-\u06FF]/`) ou matière `arabe`/`islamique` → `ar`, sinon `fr`.
- Le serveur valide et nettoie tout (longueurs, phases, étapes, suppression du HTML) avant de répondre.
- Seuls les fichiers publics du frontend sont servis (jamais `server/`, `.env`, etc.).

## Tests

```powershell
python -m unittest discover -s server/tests -v
```

Couvre la validation des requêtes, la détection de langue, le repli local (sans clé, panne réseau, JSON invalide), l'appel DeepSeek simulé, la santé de l'API et la protection des fichiers privés.

## Structure

```
joudada-app/
├─ index.html              accueil : générateur rapide, historique, bibliothèque, modale
├─ generator.html          générateur complet
├─ joudada.html            page joudada (liens directs)
├─ run.py                  démarrage local (Flask)
├─ requirements.txt        Flask
├─ .env.example            variables d'environnement (DeepSeek)
├─ server/
│  ├─ app.py               Flask : fichiers publics + /api/*
│  ├─ engine.py            service : DeepSeek puis repli
│  ├─ deepseek.py          adaptateur DeepSeek (urllib, JSON strict)
│  ├─ fallback.py          modèle local (fr / ar / en)
│  ├─ schema.py            validation + nettoyage
│  ├─ env.py               lecture de .env
│  └─ tests/test_api.py
├─ assets/css/             base, layout, components, rtl, print
├─ assets/js/              core, data, affiche, api, generator, library,
│                          modal, history, export-html, export-word, export-pdf
├─ locales/                fr.js, ar.js, en.js
├─ docs/                   schéma de la joudada + décisions techniques
└─ supabase/               ancienne piste Edge Function (non utilisée par défaut)
```

## Notes

- L'export Word produit un `.doc` HTML compatible Word/LibreOffice (RTL inclus).
- L'export PDF passe par l'impression A4 du navigateur ; le téléchargement `.html` est instantané et sans boîte de dialogue.
- Les comptes restent des comptes de démonstration stockés dans le navigateur.

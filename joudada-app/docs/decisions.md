# Décisions techniques

## D1 — Frontend sans framework

HTML + CSS + JavaScript classique (scripts globaux sous `window.Joudada`).
Raison : simplicité, ouverture directe des fichiers, aucun build.

## D2 — Backend Flask léger, même origine

`server/app.py` sert le frontend et expose `/api/generate` + `/api/health`.
Raison : la clé API reste côté serveur sans configurer CORS ni service externe ;
un seul `python run.py` suffit. L'ancienne piste Supabase (`supabase/`) n'est
plus nécessaire pour le MVP.

## D3 — Clé API côté serveur uniquement

La clé DeepSeek est lue depuis `joudada-app/.env` (ou les variables
d'environnement). `.env` est ignoré par git et jamais exposé par le serveur
(seuls les fichiers publics `*.html`, `assets/`, `locales/` sont servis).

## D4 — Fournisseur IA interchangeable

`server/deepseek.py` appelle l'API DeepSeek (compatible OpenAI Chat Completions)
avec `response_format: json_object`. Changer de fournisseur = ajouter un
adaptateur dans `server/` et l'appeler dans `server/engine.py`.

## D5 — Format de contenu unique

L'IA renvoie un JSON strict (voir `schema-joudada.md`), jamais du HTML.
`server/schema.py` valide, limite les longueurs et retire le HTML ; le front
échappe aussi à l'affichage. Ce JSON alimente l'affiche, la modale, le `.html`
autonome, le PDF, le Word et l'historique.

## D6 — Repli local à deux niveaux

1. **Serveur** : sans clé, en cas d'erreur réseau/API ou de JSON inexploitable,
   `server/fallback.py` construit la joudada (fr / ar / en) à partir du niveau,
   de la matière, de la leçon, de la durée et du matériel fournis.
2. **Navigateur** : si l'API est injoignable (fichier ouvert en `file://` ou
   serveur arrêté), `assets/js/api.js` utilise `data.js` pour générer localement.

Le champ `provider` (`deepseek` | `template` | `local`) est renvoyé et affiché.

## D7 — Modale plein écran

La fiche s'ouvre dans `#joudada-modal` (`position: fixed; inset: 0; 100vw × 100vh`)
depuis l'accueil et la bibliothèque. Le rendu est partagé (`assets/js/affiche.js`)
entre la modale et `joudada.html`.

## D8 — RTL automatique

Langue par défaut : français. Si un script arabe est détecté dans le contenu
(ou matière `arabe` / `islamique` côté génération), la langue de la fiche passe
à `ar` et l'article reçoit `dir="rtl"` ; les tableaux s'alignent à droite.

## D9 — Téléchargement `.html` par Blob

`assets/js/export-html.js` assemble un document autonome (CSS inline, `lang`,
`dir`) puis déclenche le téléchargement via `Blob` + `URL.createObjectURL()`,
sans boîte d'impression. PDF (impression A4) et Word (`.doc`) restent disponibles.

## D10 — Historique local

« Mes fiches générées » s'appuie sur `localStorage` (`joudada.fiches` pour les
fiches créées, `joudada.history` pour les fiches ouvertes). Une persistance
serveur pourra être ajoutée plus tard sans changer le format de contenu.

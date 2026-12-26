# GitHub & Déploiement — Fiches.ma (Ousstadi)

## Dépôt GitHub
**https://github.com/youssefdevelopper10/add_new_students**

Ce dossier `C:\Users\LENOVO\Documents\Ousstadi` est maintenant un dépôt Git local
connecté à GitHub, sur la branche **`gh-pages`**.

| Branche GitHub | Contenu | Utilisation |
|---|---|---|
| `gh-pages` | Le site public complet (`index.html`, `assets`, `locales`, `supabase`, `docs`…) | Site en ligne : https://youssefdevelopper10.github.io/add_new_students/ |
| `joudada` | Ancienne sauvegarde du code source complet du site | Archive |
| `main` | Ancienne application Flask Oustadi (Render) — **plus utilisée** | Archive |

## Commandes Git utiles
```powershell
cd C:\Users\LENOVO\Documents\Ousstadi

git status                 # voir les fichiers modifiés
git add -A                 # ajouter toutes les modifications
git commit -m "message"    # enregistrer
git push origin gh-pages   # publier sur GitHub Pages
```

Après `git push origin gh-pages`, GitHub Pages met à jour automatiquement le site :
**https://youssefdevelopper10.github.io/add_new_students/**

## Le dossier `.git`
Le dossier caché `.git` est dans `C:\Users\LENOVO\Documents\Ousstadi\.git`.
- Il garde l'historique et la connexion à GitHub.
- **Ne pas supprimer** si tu veux continuer à faire `git push`.
- Le fichier `.env` est ignoré par Git (il reste seulement en local, avec tes secrets).

## Backend (Supabase)
- API du site : `supabase/functions/api/index.ts` (Edge Function Supabase).
- Base de données : Supabase (projet `bqkpmqfctcqyxdiwuwjf`), structure dans `supabase/migrations/`.
- E-mails : Brevo configuré dans Supabase Auth.
- Anti-robot : Cloudflare Turnstile (réglages admin).

## Ancienne application Flask (Render)
Elle n'est **plus dans ce dossier** car tu ne travailles plus avec Render.
Elle reste disponible dans l'historique GitHub (branche `main`) si tu en as besoin un jour.

# Schéma d'une joudada

L'API de génération ne renvoie **jamais du HTML**. Elle renvoie un objet JSON validé,
puis l'application le met en page (affiche, PDF, Word).

Le format reprend la structure du document de référence :

- un tableau méta : **Domaine, Niveau, Unité, Durée, Leçon, Matériel, Objectifs** ;
- des **phases**, chacune avec un tableau **Étapes / Activités du Professeur / Activités de l'Apprenant**.

## Exemple complet

```json
{
  "meta": {
    "level": "ce2",
    "subject": "arabe",
    "unit": "الوحدة 3",
    "title": "الجملة الفعلية",
    "duration_min": 45,
    "language": "ar",
    "date": "2026-12-03"
  },
  "lecon": "درس « الجملة الفعلية » في مادة اللغة العربية، مع التركيز على المفاهيم الأساسية وتوظيفها في وضعيات دالة.",
  "objectifs": [
    "التعرف على المفاهيم الأساسية لدرس « الجملة الفعلية ».",
    "تطبيق المعارف المكتسبة في تمارين متنوعة.",
    "التعبير عن الفهم شفويا وكتابيا."
  ],
  "materiel": "الكتاب المدرسي، السبورة والطباشير، أوراق العمل، صور ووسائل سمعية بصرية",
  "phases": [
    {
      "titre": "المرحلة 1: الانطلاق والاكتشاف (15 دقيقة)",
      "etapes": [
        {
          "nom": "وضعية الانطلاق",
          "prof": "يطرح سؤالا محفزا ويربط الدرس بالمكتسبات السابقة.",
          "eleve": "يستمع ويجيب ويقترح فرضيات."
        }
      ]
    }
  ],
  "notes": "يُكيَّف الدرس حسب وتيرة القسم."
}
```

## Requête de génération (`POST /api/generate`)

```json
{
  "level": "ce2",
  "subject": "sciences",
  "unit": "Unité 1",
  "title": "Le cycle de l'eau",
  "duration": 45,
  "material": "Bécher, eau, images",
  "language": "",
  "notes": ""
}
```

- `title` : **toute** leçon (suggestion ou saisie libre), 3 à 120 caractères.
- `duration` : 15 à 180 minutes (45 par défaut si omis).
- `material` : matériel pédagogique saisi par le professeur (optionnel).
- `language` : `ar`, `fr`, `en`, ou vide/`auto` → détection automatique
  (script arabe ou matière `arabe`/`islamique` → `ar`, sinon `fr`).

## Champs du contenu

| Champ | Type | Obligatoire | Rôle |
|---|---|---|---|
| `meta.level` | `cp \| ce1 \| ce2 \| cm1 \| cm2` | oui | Niveau scolaire |
| `meta.subject` | clé matière | oui | `sciences`, `maths`, `francais`, `arabe`, `islamique`, `art`, `sport` (`social` accepté pour compatibilité) |
| `meta.unit` | string | non | Unité / séquence |
| `meta.title` | string | oui | Titre de la leçon |
| `meta.duration_min` | number | oui | Durée totale |
| `meta.language` | `ar \| fr \| en` | oui | Langue de la fiche (pilote le RTL) |
| `meta.date` | `YYYY-MM-DD` | non | Date de création |
| `lecon` | string | oui | Résumé de la leçon affiché dans le tableau méta |
| `objectifs` | string[] | oui | Objectifs d'apprentissage (1 à 6) |
| `materiel` | string | non | Matériel didactique (texte lisible, séparé par des virgules) |
| `phases` | Phase[] | oui | Phases du déroulement (1 à 4, 1 à 3 étapes chacune) |
| `notes` | string | non | Notes libres |
| `competence`, `prerequis`, `evaluation`, `remediation`, `prolongement` | string | non | Champs pédagogiques optionnels |

Le serveur impose les valeurs de `meta` envoyées dans la requête (niveau,
matière, titre, durée, langue) afin que l'IA ne puisse pas les modifier.

## Phase

| Champ | Type | Rôle |
|---|---|---|
| `titre` | string | Titre de la phase, avec sa durée |
| `etapes` | Step[] | Étapes de la phase |

## Step

| Champ | Type | Rôle |
|---|---|---|
| `nom` | string | Nom de l'étape |
| `prof` | string | Activité du professeur |
| `eleve` | string | Activité de l'apprenant |

## Règles de validation

- `meta.title` : 3 à 120 caractères.
- `meta.duration_min` : 15 à 180.
- `objectifs` : au moins 1 entrée (6 maximum).
- `phases` : au moins 1 phase avec étapes (4 phases et 3 étapes maximum).
- Le HTML est retiré côté serveur (`<script>`, `<style>`, balises) et tout est échappé à l'affichage.
- Si la réponse IA ne respecte pas ces règles, le serveur bascule sur le modèle local.

## Compatibilité

Les anciennes fiches enregistrées avec un champ `deroulement` restent lisibles :
l'affichage les convertit automatiquement en phases (une étape par ligne de déroulement).

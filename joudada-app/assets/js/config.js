/* Configuration centrale.
   Le backend Flask (server/app.py) sert ce frontend et expose /api/generate.
   La clé API (DeepSeek) reste côté serveur, dans joudada-app/.env. */
window.JOUDADA_CONFIG = {
  appName: "Fiches.ma",
  parentBrand: "Ousstadi.com",

  /* Backend : même origine par défaut. Renseigner une URL si le front est servi ailleurs. */
  apiBase: "",
  /* Endpoint complet optionnel (prioritaire sur apiBase s'il est renseigné). */
  generateEndpoint: "",

  /* true = forcer la génération locale, sans aucun appel réseau (test hors ligne). */
  offlineDemo: false,

  /* Délai max d'attente de l'API avant repli local (ms). */
  requestTimeoutMs: 60000,

  defaultLocale: "fr",
  /* Langues de l'interface */
  locales: ["fr", "ar", "en"],
  /* Langues possibles pour le contenu d'une fiche */
  contentLocales: ["fr", "ar", "en", "es"],

  /* Designs et couleurs disponibles pour la fiche générée */
  designs: ["classic", "modern", "minimal", "royal"],
  designColors: [
    "#6A3D9A",
    "#2563EB",
    "#0F766E",
    "#C2414B",
    "#D97706",
    "#DB2777",
    "#0891B2",
    "#334155"
  ],
  defaultDesign: "classic",
  defaultColor: "#6A3D9A",

  /* En mode automatique, chaque matière linguistique donne sa propre langue.
     Les autres matières suivent l'interface / le script saisi (arabe ou français). */
  subjectLanguages: {
    arabe: "ar",
    francais: "fr",
    anglais: "en",
    espagnol: "es",
    islamique: "ar"
  },

  /* Tous les niveaux du système éducatif marocain */
  levels: ["cp", "ce1", "ce2", "cm1", "cm2", "6ap", "1ac", "2ac", "3ac", "tc", "1bac", "2bac"],
  levelGroups: [
    { key: "primaire", levels: ["cp", "ce1", "ce2", "cm1", "cm2", "6ap"] },
    { key: "college", levels: ["1ac", "2ac", "3ac"] },
    { key: "lycee", levels: ["tc", "1bac", "2bac"] }
  ],

  /* Toutes les matières réellement enseignées au Maroc */
  subjects: [
    "arabe",
    "francais",
    "anglais",
    "espagnol",
    "amazigh",
    "maths",
    "sciences",
    "svt",
    "pc",
    "informatique",
    "social",
    "islamique",
    "philosophie",
    "economie",
    "gestion",
    "droit",
    "art",
    "sport"
  ],

  /* Matières autorisées selon le cycle (on n'affiche que celles du niveau choisi) */
  subjectsByCycle: {
    primaire: ["arabe", "francais", "anglais", "amazigh", "maths", "sciences", "social", "islamique", "art", "sport"],
    college: ["arabe", "francais", "anglais", "espagnol", "amazigh", "maths", "svt", "pc", "informatique", "social", "islamique", "art", "sport"],
    lycee: ["arabe", "francais", "anglais", "espagnol", "amazigh", "maths", "svt", "pc", "informatique", "social", "islamique", "philosophie", "economie", "gestion", "droit", "art", "sport"]
  },

  storageKeys: {
    locale: "joudada.locale",
    session: "joudada.session",
    users: "joudada.users",
    fiches: "joudada.fiches",
    favorites: "joudada.favorites",
    history: "joudada.history"
  }
};

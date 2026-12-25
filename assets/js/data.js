/* ============================================================
   data.js — modèle de joudada, contenu d'exemple, stockage local
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const KEYS = NS.config.storageKeys;

  /* ---------- Répartition de la durée ---------- */
  function splitDuration(total) {
    const p1 = Math.max(5, Math.round((total * 0.3) / 5) * 5);
    const p3 = Math.max(5, Math.round((total * 0.2) / 5) * 5);
    const p2 = Math.max(5, total - p1 - p3);
    return [p1, p2, p3];
  }

  function phaseTitle(lang, index, minutes) {
    const labels = {
      ar: [
        "المرحلة 1: الانطلاق والاكتشاف",
        "المرحلة 2: البناء والتمرن",
        "المرحلة 3: التقويم والختام"
      ],
      fr: [
        "Phase 1 : Mise en situation et découverte",
        "Phase 2 : Construction et exercisation",
        "Phase 3 : Évaluation et clôture"
      ],
      en: [
        "Phase 1: Warm-up and discovery",
        "Phase 2: Construction and practice",
        "Phase 3: Assessment and wrap-up"
      ]
    };
    const minutesLabel = { ar: "دقيقة", fr: "min", en: "min" };
    return labels[lang][index] + " (" + minutes + " " + minutesLabel[lang] + ")";
  }

  /* ---------- Modèles de contenu par langue ---------- */
  const TPL = {
    ar: {
      lecon: function (p) {
        return "درس « " + p.title + " » في مادة " + p.subjectLabel + "، مع التركيز على المفاهيم الأساسية وتوظيفها في وضعيات دالة.";
      },
      objectifs: function (p) {
        return [
          "التعرف على المفاهيم الأساسية لدرس « " + p.title + " ».",
          "تطبيق المعارف المكتسبة في تمارين متنوعة.",
          "التعبير عن الفهم شفويا وكتابيا."
        ];
      },
      materiel: function (p) {
        return p.material || "الكتاب المدرسي، السبورة والطباشير، أوراق العمل، صور ووسائل سمعية بصرية";
      },
      phases: function (p, durations) {
        return [
          {
            titre: phaseTitle("ar", 0, durations[0]),
            etapes: [
              {
                nom: "وضعية الانطلاق",
                prof: "يطرح سؤالا محفزا ويربط الدرس بالمكتسبات السابقة.",
                eleve: "يستمع ويجيب ويقترح فرضيات."
              },
              {
                nom: "الاكتشاف",
                prof: "يعرض الوضعية" + (p.material ? " باستعمال: " + p.material : "") + " ويوجه الملاحظة.",
                eleve: "يلاحظ ويصف ويكتشف."
              }
            ]
          },
          {
            titre: phaseTitle("ar", 1, durations[1]),
            etapes: [
              {
                nom: "بناء القاعدة",
                prof: "يبني القاعدة مع المتعلمين ويشرح.",
                eleve: "يشارك ويستنتج ويطبق."
              },
              {
                nom: "التمرن",
                prof: "يقترح تمارين ويصحح.",
                eleve: "ينجز التمارين في المجموعة."
              }
            ]
          },
          {
            titre: phaseTitle("ar", 2, durations[2]),
            etapes: [
              {
                nom: "التقويم",
                prof: "يقوّم المكتسبات ويسجل الملاحظات.",
                eleve: "ينجز التقويم ويصحح أخطاءه."
              },
              {
                nom: "الختام",
                prof: "يذكر بخلاصة الدرس ويقترح تمرينا منزليا.",
                eleve: "يستمع ويسجل الخلاصة."
              }
            ]
          }
        ];
      }
    },

    fr: {
      lecon: function (p) {
        return "Leçon « " + p.title + " » en " + p.subjectLabel + " : notions essentielles et réinvestissement dans des situations concrètes.";
      },
      objectifs: function (p) {
        return [
          "Identifier les notions essentielles de « " + p.title + " ».",
          "Réinvestir les acquis dans des exercices variés.",
          "Exprimer sa compréhension à l'oral et à l'écrit."
        ];
      },
      materiel: function (p) {
        return p.material || "Manuel scolaire, tableau et craie, fiches d'exercices, supports visuels";
      },
      phases: function (p, durations) {
        return [
          {
            titre: phaseTitle("fr", 0, durations[0]),
            etapes: [
              {
                nom: "Mise en situation",
                prof: "Pose une question déclencheuse et relie la leçon aux acquis.",
                eleve: "Écoute, répond et propose des hypothèses."
              },
              {
                nom: "Découverte",
                prof: "Présente la situation" + (p.material ? " à l'aide de : " + p.material : "") + " et guide l'observation.",
                eleve: "Observe, décrit et découvre."
              }
            ]
          },
          {
            titre: phaseTitle("fr", 1, durations[1]),
            etapes: [
              {
                nom: "Construction de la règle",
                prof: "Construit la règle avec les élèves et explique.",
                eleve: "Participe, déduit et applique."
              },
              {
                nom: "Exercisation",
                prof: "Propose des exercices et corrige.",
                eleve: "Réalise les exercices en groupe."
              }
            ]
          },
          {
            titre: phaseTitle("fr", 2, durations[2]),
            etapes: [
              {
                nom: "Évaluation",
                prof: "Évalue les acquis et note les observations.",
                eleve: "Réalise l'évaluation et corrige ses erreurs."
              },
              {
                nom: "Synthèse",
                prof: "Rappelle la synthèse et propose un exercice à la maison.",
                eleve: "Écoute et note la synthèse."
              }
            ]
          }
        ];
      }
    },

    en: {
      lecon: function (p) {
        return "Lesson “" + p.title + "” in " + p.subjectLabel + ": key concepts and reinvestment in meaningful situations.";
      },
      objectifs: function (p) {
        return [
          "Identify the key concepts of “" + p.title + "”.",
          "Apply the knowledge in varied exercises.",
          "Express understanding orally and in writing."
        ];
      },
      materiel: function (p) {
        return p.material || "Textbook, board and chalk, worksheets, visual aids";
      },
      phases: function (p, durations) {
        return [
          {
            titre: phaseTitle("en", 0, durations[0]),
            etapes: [
              {
                nom: "Warm-up",
                prof: "Asks a trigger question and links the lesson to prior knowledge.",
                eleve: "Listens, answers and suggests hypotheses."
              },
              {
                nom: "Discovery",
                prof: "Presents the learning situation" + (p.material ? " using: " + p.material : "") + " and guides observation.",
                eleve: "Observes, describes and discovers."
              }
            ]
          },
          {
            titre: phaseTitle("en", 1, durations[1]),
            etapes: [
              {
                nom: "Building the rule",
                prof: "Builds the rule with learners and explains.",
                eleve: "Participates, infers and applies."
              },
              {
                nom: "Practice",
                prof: "Proposes exercises and corrects.",
                eleve: "Completes the exercises in groups."
              }
            ]
          },
          {
            titre: phaseTitle("en", 2, durations[2]),
            etapes: [
              {
                nom: "Assessment",
                prof: "Assesses learning and records observations.",
                eleve: "Takes the assessment and corrects mistakes."
              },
              {
                nom: "Wrap-up",
                prof: "Summarises the lesson and gives a homework exercise.",
                eleve: "Listens and writes down the summary."
              }
            ]
          }
        ];
      }
    }
  };

  function buildContent(payload) {
    /* Langue : explicite > script arabe / matière arabe > langue de l'interface. */
    const lang = NS.detectLanguage ? NS.detectLanguage(payload) : (payload.language || "fr");
    const tpl = TPL[lang] || TPL.fr;
    const p = {
      title: (payload.title || "").trim() || "…",
      subjectLabel: NS.i18n.t("subjects." + (payload.subject || "francais"), null, lang),
      levelLabel: NS.i18n.t("levels." + (payload.level || "ce2"), null, lang),
      unit: NS.localizeUnit ? NS.localizeUnit((payload.unit || "").trim(), lang) : (payload.unit || "").trim(),
      material: String(payload.material || "").trim().slice(0, 500)
    };

    const total = Math.min(180, Math.max(15, Number(payload.duration) || 45));
    const durations = splitDuration(total);

    return {
      meta: {
        level: payload.level || "ce2",
        subject: payload.subject || "francais",
        unit: p.unit,
        title: p.title,
        duration_min: total,
        language: lang,
        date: new Date().toISOString().slice(0, 10)
      },
      lecon: tpl.lecon(p),
      objectifs: tpl.objectifs(p),
      materiel: tpl.materiel(p),
      phases: tpl.phases(p, durations),
      notes: payload.notes ? String(payload.notes).slice(0, 500) : ""
    };
  }

  /* ---------- Fiches d'exemple (primaire, collège, lycée) ---------- */
  const SEED_DEFS = [
    { id: "seed-ar-1", level: "ce2", subject: "arabe", unit: "الوحدة 3", title: "الجملة الفعلية", language: "ar", duration: 45 },
    { id: "seed-ar-2", level: "cm1", subject: "maths", unit: "الوحدة 2", title: "جمع الأعداد العشرية", language: "ar", duration: 45 },
    { id: "seed-fr-1", level: "ce1", subject: "francais", unit: "Unité 4", title: "La phrase négative", language: "fr", duration: 40 },
    { id: "seed-fr-2", level: "cm2", subject: "sciences", unit: "Unité 1", title: "Le cycle de l'eau", language: "fr", duration: 50 },
    { id: "seed-en-1", level: "cm1", subject: "maths", unit: "Unit 5", title: "Fractions on a number line", language: "en", duration: 45 },
    { id: "seed-ar-3", level: "cp", subject: "islamique", unit: "الوحدة 1", title: "أركان الإسلام", language: "ar", duration: 30 },
    { id: "seed-col-1", level: "3ac", subject: "maths", unit: "Unité 3", title: "Les équations du premier degré", language: "fr", duration: 55 },
    { id: "seed-col-2", level: "2ac", subject: "svt", unit: "Unité 2", title: "La digestion et l'absorption", language: "fr", duration: 50 },
    { id: "seed-col-3", level: "1ac", subject: "social", unit: "Unité 1", title: "La civilisation de l'Égypte ancienne", language: "fr", duration: 50 },
    { id: "seed-tc-1", level: "tc", subject: "francais", unit: "Module 1", title: "Le texte argumentatif", language: "fr", duration: 55 },
    { id: "seed-1bac-1", level: "1bac", subject: "pc", unit: "Unité 2", title: "Les ondes mécaniques progressives", language: "fr", duration: 55 },
    { id: "seed-2bac-1", level: "2bac", subject: "philosophie", unit: "المجزوءة 1", title: "La liberté", language: "fr", duration: 60 },
    { id: "seed-2bac-2", level: "2bac", subject: "svt", unit: "الوحدة 3", title: "علم الوراثة البشرية", language: "ar", duration: 55 },
    { id: "seed-2bac-3", level: "2bac", subject: "economie", unit: "Unité 1", title: "La croissance économique", language: "fr", duration: 55 }
  ];

  const SEEDS = SEED_DEFS.map(function (def) {
    return {
      id: def.id,
      author: "fiche.ma",
      status: "published",
      visibility: "public",
      created_at: "2026-11-20T10:00:00.000Z",
      content: buildContent(def)
    };
  });

  /* ---------- Stockage des fiches utilisateur ----------
     Compte connecté : cache local par compte (clé .u<id>), la base SQLite du
     serveur reste la source de vérité (voir cloud.js).
     Sans compte : les fiches restent sur l'appareil (clé joudada.fiches). */
  function currentUserId() {
    const user = NS.session && NS.session.get ? NS.session.get() : null;
    return user && user.id ? String(user.id) : null;
  }

  function fichesKey() {
    const id = currentUserId();
    return id ? KEYS.fiches + ".u" + id : KEYS.fiches;
  }

  function historyKey() {
    const id = currentUserId();
    return id ? KEYS.history + ".u" + id : KEYS.history;
  }

  function readUserFiches() {
    const value = NS.store.get(fichesKey(), []);
    return Array.isArray(value) ? value : [];
  }

  function writeUserFiches(list) {
    NS.store.set(fichesKey(), list);
  }

  function replaceUserFiches(list) {
    writeUserFiches(Array.isArray(list) ? list : []);
  }

  /* Fiches invité (créées avant la connexion) : reprises dans le compte. */
  function getGuestFiches() {
    const value = NS.store.get(KEYS.fiches, []);
    return Array.isArray(value) ? value : [];
  }

  function clearGuestFiches() {
    NS.store.remove(KEYS.fiches);
    NS.store.remove(KEYS.history);
  }

  function getUserFiches() {
    return readUserFiches()
      .slice()
      .sort(function (a, b) {
        return String(b.created_at || "").localeCompare(String(a.created_at || ""));
      });
  }

  function getPublicFiches() {
    return SEEDS.concat(
      getUserFiches().filter(function (f) {
        return f.visibility === "public" && f.status === "published";
      })
    );
  }

  function getFiche(id) {
    if (!id) return null;
    return (
      SEEDS.find(function (f) {
        return f.id === id;
      }) ||
      readUserFiches().find(function (f) {
        return f.id === id;
      }) ||
      null
    );
  }

  function isSeed(id) {
    return SEEDS.some(function (f) {
      return f.id === id;
    });
  }

  function saveFiche(fiche) {
    const list = readUserFiches();
    const now = new Date().toISOString();
    let saved = null;

    if (fiche.id) {
      const index = list.findIndex(function (f) {
        return f.id === fiche.id;
      });
      if (index >= 0) {
        list[index] = Object.assign({}, list[index], fiche, { updated_at: now });
        writeUserFiches(list);
        saved = list[index];
      }
    }

    if (!saved) {
      saved = Object.assign({}, fiche, {
        id: fiche.id || "f-" + NS.uid(),
        created_at: fiche.created_at || now,
        updated_at: now
      });
      list.push(saved);
      writeUserFiches(list);
    }

    /* Compte connecté : enregistre aussi dans la base du serveur. */
    if (NS.cloud && NS.cloud.pushFiche) NS.cloud.pushFiche(saved);
    return saved;
  }

  function deleteFiche(id) {
    writeUserFiches(
      readUserFiches().filter(function (f) {
        return f.id !== id;
      })
    );
    removeHistory(id);
    if (NS.cloud && NS.cloud.removeFiche) NS.cloud.removeFiche(id);
  }

  /* ---------- Historique "Mes fiches générées" ---------- */
  function readHistory() {
    const value = NS.store.get(historyKey(), []);
    return Array.isArray(value) ? value : [];
  }

  function writeHistory(list) {
    NS.store.set(historyKey(), list.slice(0, 30));
  }

  function recordOpened(id) {
    if (!id || !getFiche(id)) return;
    const list = readHistory().filter(function (entry) {
      return entry && entry.id !== id;
    });
    list.unshift({ id: id, opened_at: new Date().toISOString() });
    writeHistory(list);
  }

  function removeHistory(id) {
    writeHistory(
      readHistory().filter(function (entry) {
        return entry && entry.id !== id;
      })
    );
  }

  function getHistory() {
    const seen = {};
    const items = [];

    readHistory().forEach(function (entry) {
      if (!entry || !entry.id || seen[entry.id]) return;
      const fiche = getFiche(entry.id);
      if (!fiche) return;
      seen[entry.id] = true;
      items.push({ fiche: fiche, at: entry.opened_at || fiche.created_at || "" });
    });

    getUserFiches().forEach(function (fiche) {
      if (seen[fiche.id]) return;
      seen[fiche.id] = true;
      items.push({ fiche: fiche, at: fiche.created_at || "" });
    });

    items.sort(function (a, b) {
      return String(b.at).localeCompare(String(a.at));
    });
    return items.map(function (item) {
      return item.fiche;
    });
  }

  /* ---------- Favoris ---------- */
  function getFavorites() {
    const value = NS.store.get(KEYS.favorites, []);
    return Array.isArray(value) ? value : [];
  }

  function isFavorite(id) {
    return getFavorites().indexOf(id) >= 0;
  }

  function toggleFavorite(id) {
    const list = getFavorites();
    const index = list.indexOf(id);
    let added;
    if (index >= 0) {
      list.splice(index, 1);
      added = false;
    } else {
      list.push(id);
      added = true;
    }
    NS.store.set(KEYS.favorites, list);
    return added;
  }

  NS.data = {
    buildContent: buildContent,
    getUserFiches: getUserFiches,
    getPublicFiches: getPublicFiches,
    getFiche: getFiche,
    saveFiche: saveFiche,
    deleteFiche: deleteFiche,
    replaceUserFiches: replaceUserFiches,
    getGuestFiches: getGuestFiches,
    clearGuestFiches: clearGuestFiches,
    isSeed: isSeed,
    getFavorites: getFavorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    recordOpened: recordOpened,
    removeHistory: removeHistory,
    getHistory: getHistory
  };
})();

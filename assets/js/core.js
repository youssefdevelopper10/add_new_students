/* ============================================================
   core.js — noyau partagé : i18n, stockage, session, en-tête,
   pied de page, toasts, utilitaires.
   ============================================================ */

(function () {
  "use strict";

  const NS = (window.Joudada = window.Joudada || {});
  const CFG = (NS.config = window.JOUDADA_CONFIG || {});
  const KEYS = CFG.storageKeys || {};

  /* ---------- Stockage local ---------- */
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        /* quota ou mode privé : on ignore silencieusement */
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch (e) {}
    }
  };
  NS.store = store;

  /* ---------- Utilitaires ---------- */
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function getParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name);
    } catch (e) {
      return null;
    }
  }

  NS.escapeHtml = escapeHtml;
  NS.uid = uid;
  NS.getParam = getParam;

  /* URL d'un endpoint API (Flask local : /api/... ; Supabase : /functions/v1/api/...). */
  NS.apiUrl = function (path) {
    var base = String((NS.config && NS.config.apiBase) || "").replace(/\/+$/, "");
    return base + path;
  };

  /* Jeton de session ( utilisé quand le site et l'API sont sur des domaines différents,
     ex. GitHub Pages -> Edge Function Supabase ; le cookie reste utilisé en même origine). */
  NS.authToken = {
    get: function () {
      try {
        return localStorage.getItem(KEYS.token || "joudada.token") || "";
      } catch (e) {
        return "";
      }
    },
    set: function (value) {
      try {
        if (value) localStorage.setItem(KEYS.token || "joudada.token", value);
        else localStorage.removeItem(KEYS.token || "joudada.token");
      } catch (e) {}
    },
    clear: function () {
      this.set("");
    }
  };

  NS.authHeaders = function (extra) {
    var headers = Object.assign({}, extra || {});
    var token = NS.authToken.get();
    if (token) headers.Authorization = "Bearer " + token;
    return headers;
  };

  /* ---------- Détection de langue (arabe / français / anglais) ---------- */
  const ARABIC_RE = /[\u0600-\u06FF]/;

  function detectLanguage(payload) {
    const p = payload || {};
    const supported = CFG.contentLocales || CFG.locales || ["fr"];
    const explicit = String(p.language || "").toLowerCase();
    if (supported.indexOf(explicit) >= 0) return explicit;

    /* 1) Matières linguistiques : chacune dans sa langue (anglais → en, espagnol → es…) */
    const map = CFG.subjectLanguages || {};
    if (p.subject && map[p.subject]) return map[p.subject];

    /* 2) Sinon : script arabe → arabe, sinon langue de l'interface (français par défaut) */
    const blob = [p.title, p.unit, p.material, p.notes, p.lecon].join(" ");
    if (ARABIC_RE.test(blob)) return "ar";

    const ui = i18n.locale();
    return supported.indexOf(ui) >= 0 ? ui : "fr";
  }

  NS.detectLanguage = detectLanguage;
  NS.ARABIC_RE = ARABIC_RE;

  /* Options <select> des niveaux, groupées par cycle (Primaire / Collège / Lycée). */
  NS.levelOptionsHtml = function (includeAll) {
    let html = includeAll
      ? '<option value="all">' + escapeHtml(i18n.t("filters.allLevels")) + "</option>"
      : "";
    const groups = CFG.levelGroups || [{ key: "", levels: CFG.levels || [] }];
    groups.forEach(function (group) {
      if (group.key) html += '<optgroup label="' + escapeHtml(i18n.t("cycles." + group.key)) + '">';
      group.levels.forEach(function (level) {
        html += '<option value="' + level + '">' + escapeHtml(i18n.t("levels." + level)) + "</option>";
      });
      if (group.key) html += "</optgroup>";
    });
    return html;
  };

  /* Cycle d'un niveau (primaire / college / lycee) et matières autorisées. */
  NS.cycleOfLevel = function (level) {
    const groups = CFG.levelGroups || [];
    for (let i = 0; i < groups.length; i++) {
      if (groups[i].levels.indexOf(level) >= 0) return groups[i].key;
    }
    return "primaire";
  };

  NS.subjectsForLevel = function (level) {
    const map = CFG.subjectsByCycle || {};
    const list = map[NS.cycleOfLevel(level)];
    return Array.isArray(list) && list.length ? list : CFG.subjects || [];
  };;

  /* ---------- i18n ---------- */
  const i18n = {
    dicts: window.JOUDADA_LOCALES || {},

    locale() {
      const saved = store.get(KEYS.locale, null);
      if (saved && this.dicts[saved]) return saved;
      /* Français par défaut ; l'arabe s'active automatiquement pour les leçons en arabe. */
      return CFG.defaultLocale || "fr";
    },

    set(locale) {
      if (!this.dicts[locale]) return;
      store.set(KEYS.locale, locale);
      this.apply();
      document.dispatchEvent(new CustomEvent("joudada:locale", { detail: { locale: locale } }));
    },

    dict(locale) {
      return this.dicts[locale || this.locale()] || this.dicts.en || {};
    },

    t(key, vars, locale) {
      let s = this.dict(locale)[key];
      if (s == null) return key;
      if (vars) {
        Object.keys(vars).forEach(function (k) {
          s = s.split("{" + k + "}").join(vars[k]);
        });
      }
      return s;
    },

    dir(locale) {
      return (locale || this.locale()) === "ar" ? "rtl" : "ltr";
    },

    apply(root) {
      const loc = this.locale();
      document.documentElement.lang = loc;
      document.documentElement.dir = this.dir(loc);

      /* Titre d'onglet traduit (sauf page joudada, gérée à part). */
      const titleKey = document.body && document.body.getAttribute("data-title-key");
      if (titleKey) {
        document.title = this.t(titleKey) + " — Fiches.ma";
      }

      const scope = root || document;
      scope.querySelectorAll("[data-i18n]").forEach(function (el) {
        el.textContent = i18n.t(el.getAttribute("data-i18n"));
      });
      scope.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
        el.setAttribute("placeholder", i18n.t(el.getAttribute("data-i18n-placeholder")));
      });
      scope.querySelectorAll("[data-i18n-title]").forEach(function (el) {
        el.setAttribute("title", i18n.t(el.getAttribute("data-i18n-title")));
      });
      scope.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
        el.setAttribute("aria-label", i18n.t(el.getAttribute("data-i18n-aria")));
      });
    }
  };
  NS.i18n = i18n;

  NS.levelLabel = function (level, locale) {
    return i18n.t("levels." + level, null, locale);
  };
  NS.subjectLabel = function (subject, locale) {
    return i18n.t("subjects." + subject, null, locale);
  };

  NS.formatDate = function (iso, locale) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const map = { ar: "ar-MA", fr: "fr-FR", en: "en-GB" };
    try {
      return new Intl.DateTimeFormat(map[locale] || "fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }).format(d);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  };

  /* ---------- Session (démo) ---------- */
  NS.session = {
    get() {
      return store.get(KEYS.session, null);
    },
    set(user) {
      store.set(KEYS.session, user);
    },
    clear() {
      store.remove(KEYS.session);
    },
    isLoggedIn() {
      return !!this.get();
    }
  };

  /* ---------- Toasts ---------- */
  NS.toast = function (message, type) {
    let stack = document.querySelector(".toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      document.body.appendChild(stack);
    }
    const el = document.createElement("div");
    el.className = "toast" + (type ? " toast-" + type : "");
    el.setAttribute("role", "status");
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0";
      el.style.transition = "opacity .2s ease";
      setTimeout(function () {
        el.remove();
      }, 220);
    }, 3200);
  };

  /* ---------- Icônes SVG ---------- */
  NS.icons = {
    books: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
      '<rect x="5.5" y="8" width="31" height="8.8" rx="2.6" fill="#2FB37A"/>' +
      '<rect x="34" y="9.4" width="8.2" height="6" rx="1.6" fill="#E4F7EE"/>' +
      '<rect x="9" y="10.7" width="12" height="1.6" rx="0.8" fill="#fff" opacity=".38"/>' +
      '<rect x="8" y="18.7" width="31" height="8.8" rx="2.6" fill="#E5484D"/>' +
      '<rect x="36.5" y="20.1" width="7.6" height="6" rx="1.6" fill="#FFE7E8"/>' +
      '<rect x="11.5" y="21.4" width="12" height="1.6" rx="0.8" fill="#fff" opacity=".38"/>' +
      '<rect x="4" y="29.4" width="32" height="8.8" rx="2.6" fill="#3E7BFA"/>' +
      '<rect x="33.5" y="30.8" width="8.4" height="6" rx="1.6" fill="#E5EEFF"/>' +
      '<rect x="7.5" y="32.1" width="13" height="1.6" rx="0.8" fill="#fff" opacity=".38"/>' +
      "</svg>",
    bookOpen: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 4.8 7.5 4 4.5 4H3v14h2c2.6 0 4.8.7 7 2.2 2.2-1.5 4.4-2.2 7-2.2h2V4h-1.5c-3 0-5.5.8-7.5 2.5Z"/><path d="M12 6.5V20"/></svg>',
    menu: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    search: '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    plus: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    printer: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>',
    download: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
    star: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z"/></svg>',
    back: '<svg class="icon icon-directional" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>',
    sparkles: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/></svg>',
    file: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/></svg>',
    trash: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/></svg>',
    edit: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    globe: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18Z"/></svg>',
    check: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>',
    info: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
    close: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    code: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/></svg>',
    home: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10.5 9-7.5 9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    library: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>',
    user: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    mail: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
    bell: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
    feed: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z"/><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></svg>',
    chevronDown: '<svg class="icon account-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    logout: '<svg class="icon icon-directional" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
    shield: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>',
    gear: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>'
  };

  /* Traduit le libellé d'unité selon la langue de la fiche :
     « unite 3 » -> « الوحدة 3 » (ar), « Unité 3 » (fr), « Unit 3 » (en), « Unidad 3 » (es). */
  const UNIT_WORDS = { ar: "الوحدة", fr: "Unité", en: "Unit", es: "Unidad" };
  NS.localizeUnit = function (value, lang) {
    const raw = String(value == null ? "" : value).trim();
    if (!raw) return "";
    const target = UNIT_WORDS[lang] ? lang : "fr";
    const label = UNIT_WORDS[target];
    const lower = raw.toLowerCase();
    const match = lower.match(/^(unite|unité|unit|unidad|الوحدة|الوحده|وحدة)(?=$|[\s0-9\u0660-\u0669:.\-–])/);
    if (match) {
      const tail = raw.slice(match[1].length).replace(/^[\s:\-–]+/, "").trim();
      return label + (tail ? " " + tail : "");
    }
    if (/^[0-9\u0660-\u0669]+$/.test(raw)) return label + " " + raw;
    return raw;
  };

  /* Téléchargement fiable PC + mobile (PDF / Word).
     Sur téléphone : fenêtre avec bouton Télécharger (vrai geste utilisateur),
     Partager (Web Share API) et Ouvrir. Sur PC : téléchargement direct. */
  function triggerAnchorDownload(url, filename) {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    link.style.position = "fixed";
    link.style.left = "-9999px";
    document.body.appendChild(link);
    link.click();
    setTimeout(function () {
      link.remove();
    }, 1200);
  }

  NS.deliverFile = function (blob, filename, mime) {
    if (!blob) return;
    const type = mime || blob.type || "application/octet-stream";
    let file = null;
    try {
      if (typeof File !== "undefined") file = new File([blob], filename, { type: type });
    } catch (e) {
      file = null;
    }
    const ua = (navigator && navigator.userAgent) || "";
    const mobile =
      /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua) ||
      (navigator && navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua));
    const url = URL.createObjectURL(blob);

    if (!mobile) {
      triggerAnchorDownload(url, filename);
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
      }, 60000);
      return;
    }

    const existing = document.getElementById("file-ready-modal");
    if (existing) existing.remove();
    const canShare = !!(file && navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] })));
    const overlay = document.createElement("div");
    overlay.id = "file-ready-modal";
    overlay.className = "auth-gate file-ready-gate";
    overlay.innerHTML =
      '<div class="auth-gate-card file-ready-card" role="dialog" aria-modal="true" aria-label="' + escapeHtml(i18n.t("file.readyTitle")) + '">' +
      '<button class="file-ready-close" type="button" data-file-close aria-label="' + escapeHtml(i18n.t("file.close")) + '">✕</button>' +
      '<div class="auth-gate-icon" aria-hidden="true">' + NS.icons.download + "</div>" +
      "<h2>" + escapeHtml(i18n.t("file.readyTitle")) + "</h2>" +
      "<p>" + escapeHtml(i18n.t("file.readySubtitle")) + "</p>" +
      '<div class="file-ready-name" dir="auto">' + escapeHtml(filename) + "</div>" +
      '<div class="file-ready-actions">' +
      '<a class="btn btn-primary btn-block" id="file-ready-download" href="' + url + '" download="' + escapeHtml(filename) + '">' +
      escapeHtml(i18n.t("file.download")) + "</a>" +
      (canShare
        ? '<button class="btn btn-secondary btn-block" id="file-ready-share" type="button">' + escapeHtml(i18n.t("file.share")) + "</button>"
        : "") +
      '<a class="btn btn-secondary btn-block" id="file-ready-open" href="' + url + '" target="_blank" rel="noopener">' +
      escapeHtml(i18n.t("file.open")) + "</a>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-file-close>' + escapeHtml(i18n.t("file.close")) + "</button>" +
      "</div>" +
      "</div>";
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
    const close = function () {
      overlay.remove();
      document.body.classList.remove("modal-open");
    };
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || (event.target.closest && event.target.closest("[data-file-close]"))) close();
    });
    const downloadLink = overlay.querySelector("#file-ready-download");
    if (downloadLink) {
      downloadLink.addEventListener("click", function () {
        setTimeout(close, 700);
      });
    }
    const shareBtn = overlay.querySelector("#file-ready-share");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        if (!file) return;
        navigator.share({ files: [file], title: filename }).then(close).catch(function () {});
      });
    }
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 120000);
  };

  /* Abréviation du nom (ex. « HAMID » -> « HA », « ELMANDILI Aymane » -> « EA »). */
  NS.shortDisplayName = function (name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  NS.safeAvatarUrl = function (value) {
    const s = String(value || "").trim();
    const preset = s.match(/^assets\/(?:img|images)\/avatars\/(avatar-[1-6]\.svg)$/);
    if (preset) return "assets/images/avatars/" + preset[1];
    if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= 350000) return s;
    return "";
  };

  /* ---------- En-tête horizontal public (sans sidebar) ---------- */
  function renderHeader() {
    const host = document.getElementById("site-header");
    if (!host) return;

    const page = document.body.getAttribute("data-page") || "";
    /* Navigation horizontale : Accueil, Générateur, Bibliothèque, Mes fiches, Actualités. */
    const links = [
      { href: "index.html", key: "nav.home", id: "home", icon: NS.icons.home },
      { href: "generator.html", key: "nav.generator", id: "generator", icon: NS.icons.sparkles },
      { href: "bibliotheque.html", key: "nav.library", id: "library", icon: NS.icons.library },
      { href: "mes-fiches.html", key: "nav.myfiches", id: "myfiches", icon: NS.icons.file },
      { href: "feed.html", key: "nav.feed", id: "feed", icon: NS.icons.feed }
    ];

    const activeId = page;

    const navHtml = links
      .map(function (l) {
        const active = activeId === l.id ? " is-active" : "";
        return (
          '<a class="nav-link' + active + '" href="' + l.href + '" data-nav="' + l.id + '">' +
          l.icon +
          '<span data-i18n="' + l.key + '"></span>' +
          (l.id === "messages" ? '<span class="nav-badge hidden" data-msg-badge></span>' : "") +
          (l.id === "feed" ? '<span class="nav-dot hidden" data-feed-dot aria-hidden="true"></span>' : "") +
          "</a>"
        );
      })
      .join("");

    const user = NS.session.get();
    let adminBackup = null;
    try {
      adminBackup = JSON.parse(localStorage.getItem("joudada.admin_backup") || "null");
    } catch (e) {
      adminBackup = null;
    }
    const isAdmin = !!(user && user.role === "admin");
    const userName = user ? (user.name || "") : "";
    const shortName = user ? NS.shortDisplayName(userName) : "";
    const avatarLetter = user
      ? (escapeHtml((user.name || "?").trim().charAt(0).toUpperCase()) || "?")
      : "O";
    const avatarUrl = user ? NS.safeAvatarUrl(user.avatar) : "";
    const avatarInner = avatarUrl
      ? '<img src="' + escapeHtml(avatarUrl) + '" alt="">'
      : avatarLetter;
    const accountChevron =
      '<svg class="icon account-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const headSub = user
      ? escapeHtml(user.email || "")
      : '<span data-i18n="account.guestHint"></span>';
    const labels = { ar: "AR", fr: "FR", en: "EN" };
    const langNames = { ar: "العربية", fr: "Français", en: "English" };
    const localeList = CFG.locales || ["ar", "fr", "en"];
    const currentLocale = i18n.locale();
    const accountLangHtml =
      '<div class="account-lang">' +
      '<span class="account-lang-label" data-i18n="lang.menuLabel"></span>' +
      '<div class="account-lang-options">' +
      localeList
        .map(function (l) {
          const active = currentLocale === l;
          return (
            '<button class="account-lang-btn' + (active ? " is-active" : "") + '" type="button" ' +
            'data-account-lang="' + l + '" lang="' + l + '" title="' + escapeHtml(langNames[l] || l) + '">' +
            (labels[l] || l.toUpperCase()) + "</button>"
          );
        })
        .join("") +
      "</div>" +
      "</div>";
    const accountDropdown = user
      ? '<div class="account-dropdown" id="account-dropdown" role="menu">' +
        '<div class="account-dropdown-head">' +
        '<span class="account-head-avatar' + (avatarUrl ? " has-img" : "") + '">' + avatarInner + "</span>" +
        '<div class="account-head-text">' +
        '<strong class="account-head-name">' + escapeHtml(shortName || "?") + "</strong>" +
        '<span class="account-head-sub">' + headSub + "</span>" +
        "</div>" +
        "</div>" +
        '<a class="account-item" href="profil.html" role="menuitem">' + NS.icons.user +
        '<span data-i18n="nav.profile"></span></a>' +
        '<a class="account-item" href="settings.html" role="menuitem">' + NS.icons.gear +
        '<span data-i18n="nav.settings"></span></a>' +
        (isAdmin
          ? '<a class="account-item" href="admin.html" role="menuitem">' + NS.icons.shield +
            '<span data-i18n="nav.admin"></span></a>'
          : "") +
        (adminBackup
          ? '<button class="account-item account-item-accent" id="admin-return-btn" type="button" role="menuitem">' +
            NS.icons.back + "<span>Revenir admin</span></button>"
          : "") +
        '<div class="account-divider" role="separator"></div>' +
        accountLangHtml +
        '<div class="account-divider" role="separator"></div>' +
        '<button class="account-item account-item-danger" id="logout-btn" type="button" role="menuitem">' +
        NS.icons.logout + '<span data-i18n="nav.logout"></span></button>' +
        "</div>"
      : '<div class="account-dropdown" id="account-dropdown" role="menu">' +
        '<div class="account-dropdown-head">' +
        '<span class="account-head-avatar">O</span>' +
        '<div class="account-head-text">' +
        '<strong class="account-head-name" data-i18n="account.defaultName"></strong>' +
        '<span class="account-head-sub" data-i18n="account.guest"></span>' +
        "</div>" +
        "</div>" +
        '<a class="account-item account-item-primary" href="auth.html" role="menuitem">' +
        NS.icons.user + '<span data-i18n="nav.login"></span></a>' +
        '<a class="account-item" href="auth.html?mode=signup" role="menuitem">' +
        NS.icons.plus + '<span data-i18n="nav.signup"></span></a>' +
        '<div class="account-divider" role="separator"></div>' +
        accountLangHtml +
        "</div>";
    const accountLabel = user
      ? shortName + " — " + i18n.t("account.menuLabel")
      : i18n.t("account.defaultName") + " — " + i18n.t("account.menuLabel");
    const accountHtml =
      '<div class="account-menu' + (user ? "" : " is-guest") + '" id="account-menu">' +
      '<button class="account-btn' + (user ? "" : " is-guest") + '" id="account-btn" type="button" ' +
      'aria-haspopup="true" aria-expanded="false" aria-label="' + escapeHtml(accountLabel) + '">' +
      '<span class="account-name">' +
      (user ? escapeHtml(shortName || "?") : '<span data-i18n="account.defaultName"></span>') +
      "</span>" +
      '<span class="account-avatar' + (avatarUrl ? " has-img" : "") + '">' + avatarInner + "</span>" +
      accountChevron +
      "</button>" +
      accountDropdown +
      "</div>";

    const notifHtml =
      '<div class="notif-menu" id="notif-menu">' +
      '<button class="notif-btn" id="notif-btn" type="button" aria-haspopup="true" aria-expanded="false" data-i18n-aria="notif.label">' +
      NS.icons.bell +
      '<span class="notif-badge hidden" data-notif-badge aria-hidden="true"></span>' +
      "</button>" +
      '<div class="notif-panel" id="notif-panel" role="dialog">' +
      '<div class="notif-panel-head">' +
      '<strong data-i18n="notif.title"></strong>' +
      '<button class="notif-mark-all" id="notif-mark-all" type="button" data-i18n="notif.markAll"></button>' +
      "</div>" +
      '<div class="notif-panel-list" id="notif-panel-list"></div>' +
      '<div class="notif-panel-foot" id="notif-panel-foot">' +
      '<a href="messages.html" data-i18n="notif.viewAll"></a>' +
      "</div>" +
      "</div>" +
      "</div>";

    const headerLangLabels = { ar: "AR", fr: "FR", en: "EN" };
    const headerLangHtml =
      '<div class="header-lang" role="group" aria-label="' + escapeHtml(i18n.t("lang.menuLabel")) + '">' +
      localeList
        .map(function (l) {
          return (
            '<button class="header-lang-btn' + (currentLocale === l ? " is-active" : "") + '" type="button" ' +
            'data-header-lang="' + l + '" lang="' + l + '" title="' + escapeHtml(langNames[l] || l) + '">' +
            (headerLangLabels[l] || l.toUpperCase()) + "</button>"
          );
        })
        .join("") +
      "</div>";

    const primaryCta =
      '<a class="btn btn-primary btn-sm topbar-cta" href="generator.html">' + NS.icons.plus +
      '<span class="topbar-cta-label" data-i18n="landing.header.cta"></span></a>';
    const guestActions =
      '<a class="btn btn-secondary btn-sm topbar-login" href="auth.html"><span data-i18n="nav.login"></span></a>' +
      primaryCta;
    const memberActions = notifHtml + accountHtml + primaryCta;

    host.innerHTML =
      '<div class="topbar">' +
      '<button class="menu-toggle" id="mobile-menu-btn" type="button" aria-label="Menu" aria-expanded="false">' +
      NS.icons.menu +
      '<span class="menu-toggle-label" data-i18n="nav.menu"></span>' +
      "</button>" +
      '<a class="brand" href="index.html" aria-label="Fiches.ma">' +
      '<span class="brand-mark">' + NS.icons.books + "</span>" +
      '<span class="brand-stack">' +
      '<span class="brand-text">Fiches<span>.ma</span></span>' +
      '<span class="brand-sub" data-i18n="brand.parent"></span>' +
      "</span>" +
      "</a>" +
      '<nav class="main-nav" id="main-nav" aria-label="Navigation">' + navHtml + "</nav>" +
      '<div class="topbar-actions">' +
      headerLangHtml +
      (user ? memberActions : guestActions) +
      "</div>" +
      "</div>" +
      '<div class="mobile-nav-backdrop" id="mobile-nav-backdrop"></div>';

    i18n.apply(host);

    /* Menu mobile (bouton hamburger + panneau déroulant sous l'en-tête). */
    const menuBtn = host.querySelector("#mobile-menu-btn");
    const navPanel = host.querySelector("#main-nav");
    const backdrop = host.querySelector("#mobile-nav-backdrop");
    const closeMenu = function () {
      if (navPanel) navPanel.classList.remove("is-open");
      if (backdrop) backdrop.classList.remove("is-open");
      if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    };
    if (menuBtn && navPanel) {
      menuBtn.addEventListener("click", function () {
        const open = !navPanel.classList.contains("is-open");
        navPanel.classList.toggle("is-open", open);
        if (backdrop) backdrop.classList.toggle("is-open", open);
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
        document.body.classList.toggle("nav-open", open);
      });
      if (backdrop) backdrop.addEventListener("click", closeMenu);
      Array.prototype.forEach.call(navPanel.querySelectorAll("a"), function (link) {
        link.addEventListener("click", closeMenu);
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeMenu();
      });
    }

    /* Menus déroulants de la barre : notifications et compte (langue dans le compte). */
    const headerMenus = [
      ["account-menu", "account-btn", "account-dropdown"],
      ["notif-menu", "notif-btn", "notif-panel"]
    ];
    function closeHeaderPanel(panelId) {
      const panel = document.getElementById(panelId);
      if (panel) panel.classList.remove("is-open");
      headerMenus.forEach(function (m) {
        if (m[2] === panelId) {
          const btn = document.getElementById(m[1]);
          if (btn) btn.setAttribute("aria-expanded", "false");
        }
      });
    }
    function closeAllHeaderPanels(exceptId) {
      headerMenus.forEach(function (m) {
        if (m[2] === exceptId) return;
        closeHeaderPanel(m[2]);
      });
    }
    function positionHeaderPanel(panel, btn, kind) {
      if (window.innerWidth <= 700) {
        const rect = btn.getBoundingClientRect();
        panel.style.position = "fixed";
        panel.style.top = Math.round(rect.bottom + 8) + "px";
        if (kind === "lang") {
          const width = Math.min(200, window.innerWidth - 20);
          const left = Math.max(10, Math.min(Math.round(rect.left), window.innerWidth - width - 10));
          panel.style.left = left + "px";
          panel.style.right = "auto";
          panel.style.insetInlineStart = "auto";
          panel.style.insetInlineEnd = "auto";
          panel.style.width = width + "px";
        } else {
          panel.style.left = "";
          panel.style.right = "";
          panel.style.insetInlineStart = "10px";
          panel.style.insetInlineEnd = "10px";
          panel.style.width = "auto";
        }
      } else {
        panel.removeAttribute("style");
      }
    }
    function setupHeaderMenu(btnId, panelId, kind, onOpen) {
      const btn = host.querySelector("#" + btnId);
      const panel = host.querySelector("#" + panelId);
      if (!btn || !panel) return;
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        const open = !panel.classList.contains("is-open");
        closeAllHeaderPanels(panelId);
        if (open) {
          positionHeaderPanel(panel, btn, kind);
          panel.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
          if (onOpen) onOpen();
        } else {
          panel.classList.remove("is-open");
          btn.setAttribute("aria-expanded", "false");
        }
      });
    }
    setupHeaderMenu("account-btn", "account-dropdown", "account");
    setupHeaderMenu("notif-btn", "notif-panel", "notif", function () {
      renderNotificationsPanel();
      if (NS.session.get() || NS.authToken.get()) fetchNotifications();
    });
    Array.prototype.forEach.call(host.querySelectorAll("[data-account-lang]"), function (btn) {
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        i18n.set(btn.getAttribute("data-account-lang"));
      });
    });
    Array.prototype.forEach.call(host.querySelectorAll("[data-header-lang]"), function (btn) {
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        i18n.set(btn.getAttribute("data-header-lang"));
      });
    });
    if (NS._headerClickHandler) document.removeEventListener("click", NS._headerClickHandler);
    NS._headerClickHandler = function (event) {
      headerMenus.forEach(function (m) {
        const menu = document.getElementById(m[0]);
        if (!menu || menu.contains(event.target)) return;
        closeHeaderPanel(m[2]);
      });
    };
    document.addEventListener("click", NS._headerClickHandler);
    if (!NS._headerKeyHandler) {
      NS._headerKeyHandler = function (event) {
        if (event.key !== "Escape") return;
        headerMenus.forEach(function (m) {
          closeHeaderPanel(m[2]);
        });
      };
      document.addEventListener("keydown", NS._headerKeyHandler);
    }
    if (NS._headerResizeHandler) window.removeEventListener("resize", NS._headerResizeHandler);
    NS._headerResizeHandler = function () {
      closeAllHeaderPanels();
      closeMenu();
    };
    window.addEventListener("resize", NS._headerResizeHandler);

    const markAllBtn = host.querySelector("#notif-mark-all");
    if (markAllBtn) {
      markAllBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        markAllNotificationsRead();
      });
    }

    const returnAdmin = host.querySelector("#admin-return-btn");
    if (returnAdmin) {
      returnAdmin.addEventListener("click", function () {
        try {
          if (adminBackup && adminBackup.token) NS.authToken.set(adminBackup.token);
          if (adminBackup && adminBackup.user) NS.session.set(adminBackup.user);
        } catch (e) {}
        localStorage.removeItem("joudada.admin_backup");
        window.location.href = "admin.html";
      });
    }

    const logout = host.querySelector("#logout-btn");
    if (logout) {
      logout.addEventListener("click", function () {
        function finish() {
          try { localStorage.setItem("joudada.intro_seen", "1"); } catch (e) {}
          NS.authToken.clear();
          NS.session.clear();
          NS._notifications = [];
          NS._notifUnread = 0;
          NS._shownNotifIds = {};
          window.location.href = "index.html";
        }
        if (typeof fetch === "function" && window.location.protocol !== "file:") {
          fetch(NS.apiUrl("/api/auth/logout"), {
            method: "POST",
            credentials: "same-origin",
            headers: NS.authHeaders()
          })
            .then(finish)
            .catch(finish);
        } else {
          finish();
        }
      });
    }

    renderNotificationsPanel();
    NS.updateMessageBadges(NS._notifUnread || 0);
    if (NS.updateFeedDot) NS.updateFeedDot();
  }

  /* ---------- Point rouge Feed (nouvelle actualité non vue) ---------- */
  NS._feedUnread = false;
  NS.updateFeedDot = function (unread) {
    if (typeof unread === "boolean") NS._feedUnread = unread;
    Array.prototype.forEach.call(document.querySelectorAll("[data-feed-dot]"), function (dot) {
      dot.classList.toggle("hidden", !NS._feedUnread);
    });
  };
  NS.markFeedSeen = function (iso) {
    try {
      if (iso) localStorage.setItem("joudada.feed_seen_at", String(iso));
    } catch (e) {}
    NS._feedUnread = false;
    NS.updateFeedDot(false);
  };
  NS.loadFeedLatest = function () {
    if (typeof fetch !== "function" || (typeof window !== "undefined" && window.location.protocol === "file:")) return;
    fetch(NS.apiUrl("/api/feed/latest"), { credentials: "same-origin" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        const latest = data && data.latest;
        if (!latest || !latest.created_at) {
          NS.updateFeedDot(false);
          return;
        }
        let seen = "";
        try {
          seen = localStorage.getItem("joudada.feed_seen_at") || "";
        } catch (e) {}
        NS.updateFeedDot(String(latest.created_at) > String(seen));
      })
      .catch(function () {});
  };

  /* Synchronise le compte connecté avec le serveur (cookie de session). */
  NS.syncSession = function () {
    if (typeof fetch !== "function" || (typeof window !== "undefined" && window.location.protocol === "file:")) return;
    fetch(NS.apiUrl("/api/auth/me"), {
      credentials: "same-origin",
      headers: NS.authHeaders()
    })
      .then(function (r) {
        return r
          .json()
          .catch(function () {
            return null;
          })
          .then(function (data) {
            return { ok: r.ok, status: r.status, data: data };
          });
      })
      .then(function (res) {
        if (res && res.data && res.data.blocked) {
          NS.showBlockedScreen(res.data.message);
          return;
        }
        const data = res && res.data;
        const serverUser = data && data.user ? data.user : null;
        const cached = NS.session.get();
        if (serverUser) {
          const changed =
            !cached ||
            cached.email !== serverUser.email ||
            cached.name !== serverUser.name ||
            (cached.school || "") !== (serverUser.school || "") ||
            (cached.role || "") !== (serverUser.role || "") ||
            (cached.avatar || "") !== (serverUser.avatar || "") ||
            (cached.paid === true) !== (serverUser.paid === true);
          if (changed) {
            NS.session.set(serverUser);
            renderHeader();
            if (NS.cloud) NS.cloud.sync();
          }
        } else if (cached || NS.authToken.get()) {
          try { localStorage.setItem("joudada.intro_seen", "1"); } catch (e) {}
          NS.authToken.clear();
          NS.session.clear();
          NS._notifications = [];
          NS._notifUnread = 0;
          NS._shownNotifIds = {};
          renderHeader();
          NS.updateMessageBadges(0);
        }
      })
      .catch(function () {});
  };

  NS.refreshHeader = renderHeader;

  /* ---------- Pied de page ---------- */
  function renderFooter() {
    const host = document.getElementById("site-footer");
    if (!host) return;
    const currentLocale = i18n.locale();
    const langLinks = [
      { code: "ar", label: "AR", name: "العربية" },
      { code: "fr", label: "FR", name: "Français" },
      { code: "en", label: "EN", name: "English" }
    ]
      .filter(function (item) {
        return item.code !== currentLocale;
      })
      .map(function (item) {
        return (
          '<a href="#" data-footer-lang="' + item.code + '" lang="' + item.code + '" title="' + item.name + '">' +
          item.label + "</a>"
        );
      })
      .join('<span class="footer-dot" aria-hidden="true">·</span>');
    const year = new Date().getFullYear();
    const footerLinks = [
      ["contact.html", "footer.contact"],
      ["tarifs.html", "footer.pricing"],
      ["faq.html", "footer.faq"],
      ["a-propos.html", "footer.about"],
      ["cgu.html", "footer.terms"],
      ["cgv.html", "footer.sales"],
      ["remboursement.html", "footer.refund"],
      ["mentions-legales.html", "footer.legal"],
      ["confidentialite.html", "footer.privacy"]
    ]
      .map(function (item) {
        return '<a href="' + item[0] + '" data-i18n="' + item[1] + '"></a>';
      })
      .join("");
    host.innerHTML =
      '<div class="container footer-main">' +
      '<div class="footer-brand">' +
      '<a class="brand" href="index.html" aria-label="Fiches.ma">' +
      '<span class="brand-mark">' + NS.icons.books + "</span>" +
      '<span class="brand-stack">' +
      '<span class="brand-text">Fiches<span>.ma</span></span>' +
      '<span class="brand-sub" data-i18n="brand.tagline"></span>' +
      "</span>" +
      "</a>" +
      '<p class="footer-ai" data-i18n="footer.aiNotice"></p>' +
      "</div>" +
      '<nav class="footer-links" aria-label="Footer">' + footerLinks + "</nav>" +
      "</div>" +
      '<div class="footer-bottom-bar">' +
      '<div class="container footer-bottom-row">' +
      "<span>© " + year + ' Fiches.ma — <span data-i18n="footer.rights"></span></span>' +
      '<span class="footer-langs">' +
      '<span class="footer-made" data-i18n="footer.madeIn"></span>' +
      (langLinks ? '<span class="footer-dot" aria-hidden="true">·</span>' + langLinks : "") +
      "</span>" +
      "</div>" +
      "</div>";
    i18n.apply(host);
    Array.prototype.forEach.call(host.querySelectorAll("[data-footer-lang]"), function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        i18n.set(link.getAttribute("data-footer-lang"));
      });
    });
  }

  /* ---------- Réglages publics du site (annonce, marque, maintenance…) ---------- */
  function applyAnnouncement(text) {
    const message = String(text || "").trim();
    const existing = document.getElementById("site-announcement");
    if (!message) {
      if (existing) existing.remove();
      return;
    }
    if (existing) {
      const inner = existing.querySelector(".container");
      if (inner) inner.textContent = message;
      return;
    }
    const bar = document.createElement("div");
    bar.id = "site-announcement";
    bar.className = "site-announcement";
    bar.setAttribute("role", "status");
    const inner = document.createElement("div");
    inner.className = "container";
    inner.textContent = message;
    bar.appendChild(inner);
    const header = document.getElementById("site-header");
    if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling);
  }

  function themeMix(hex, target, ratio) {
    const h = String(hex || "#3b5bfd").replace("#", "");
    const rgb = [
      parseInt(h.slice(0, 2), 16) || 106,
      parseInt(h.slice(2, 4), 16) || 61,
      parseInt(h.slice(4, 6), 16) || 154
    ];
    return (
      "#" +
      rgb
        .map(function (v) {
          const n = Math.max(0, Math.min(255, Math.round(v + (target - v) * ratio)));
          return (n < 16 ? "0" : "") + n.toString(16);
        })
        .join("")
    );
  }

  function applyThemeColor(color) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(color || ""))) return;
    const c = String(color).toUpperCase();
    const styles = document.documentElement.style;
    const set = function (name, value) {
      styles.setProperty(name, value);
    };
    set("--brand-50", themeMix(c, 255, 0.95));
    set("--brand-100", themeMix(c, 255, 0.88));
    set("--brand-200", themeMix(c, 255, 0.74));
    set("--brand-300", themeMix(c, 255, 0.54));
    set("--brand-500", themeMix(c, 255, 0.14));
    set("--brand-600", c);
    set("--brand-700", themeMix(c, 0, 0.18));
    set("--brand-800", themeMix(c, 0, 0.32));
    set("--brand-900", themeMix(c, 0, 0.48));
    set("--accent", c);
    set("--accent-soft", themeMix(c, 255, 0.88));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", c);
  }

  function applySiteBranding(settings) {
    if (!settings) return;
    const name = String(settings.site_name || "Fiches.ma");
    const safe = escapeHtml(name);
    const dot = safe.indexOf(".");
    const brandHtml = dot > 0 ? safe.slice(0, dot) + "<span>" + safe.slice(dot) + "</span>" : safe;
    Array.prototype.forEach.call(document.querySelectorAll(".brand-text"), function (el) {
      el.innerHTML = brandHtml;
    });
    document.title = document.title.replace(/Fiches\.ma/g, name);
    Array.prototype.forEach.call(document.querySelectorAll(".footer-name"), function (el) {
      el.textContent = name;
    });
    if (settings.site_tagline) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-i18n="footer.tagline"]'), function (el) {
        el.textContent = settings.site_tagline;
      });
    }
    applyThemeColor(settings.site_color || "#3b5bfd");
  }

  function showGateScreen(id, variant, title, message, footHtml) {
    if (document.getElementById(id)) return;
    const siteName = (NS.siteSettings && NS.siteSettings.site_name) || "Fiches.ma";
    const overlay = document.createElement("div");
    overlay.id = id;
    overlay.className = "gate-screen gate-" + variant;
    overlay.setAttribute("role", "alertdialog");
    overlay.setAttribute("aria-modal", "true");
    const icon =
      variant === "blocked"
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M12 15v2.5"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4Z"/></svg>';
    overlay.innerHTML =
      '<div class="gate-orb gate-orb-a" aria-hidden="true"></div>' +
      '<div class="gate-orb gate-orb-b" aria-hidden="true"></div>' +
      '<div class="gate-card">' +
      '<div class="gate-icon" aria-hidden="true">' + icon + "</div>" +
      '<span class="gate-brand">' + escapeHtml(siteName) + "</span>" +
      "<h1>" + escapeHtml(title) + "</h1>" +
      '<p class="gate-message">' + escapeHtml(message) + "</p>" +
      (footHtml ? '<div class="gate-foot">' + footHtml + "</div>" : "") +
      "</div>";
    document.body.appendChild(overlay);
    document.body.classList.add("has-gate");
  }

  NS.showBlockedScreen = function (message) {
    showGateScreen(
      "blocked-screen",
      "blocked",
      "Accès bloqué",
      String(message || "").trim() ||
        "Votre compte a été bloqué par l'administrateur. Contactez-le pour rétablir votre accès.",
      "Votre compte est temporairement suspendu."
    );
  };

  NS.showMaintenanceScreen = function (message) {
    showGateScreen(
      "maintenance-screen",
      "maintenance",
      "Maintenance en cours",
      String(message || "").trim() || "Le site est momentanément en maintenance. Revenez dans quelques minutes.",
      '<a href="auth.html?admin=1">Connexion administrateur</a>'
    );
  };

  NS.showAuthRequiredModal = function () {
    if (document.getElementById("auth-gate")) return;
    const tr = function (key) {
      return i18n.t(key);
    };
    const overlay = document.createElement("div");
    overlay.id = "auth-gate";
    overlay.className = "auth-gate";
    overlay.innerHTML =
      '<div class="auth-gate-card" role="dialog" aria-modal="true" aria-label="Fiches.ma">' +
      '<div class="auth-gate-icon" aria-hidden="true">' + NS.icons.user + "</div>" +
      "<h2>" + escapeHtml(tr("authRequired.title")) + "</h2>" +
      "<p>" + escapeHtml(tr("authRequired.message")) + "</p>" +
      '<div class="auth-gate-actions">' +
      '<a class="btn btn-primary" href="auth.html">' + escapeHtml(tr("authRequired.login")) + "</a>" +
      '<a class="btn btn-secondary" href="auth.html?tab=signup">' + escapeHtml(tr("authRequired.signup")) + "</a>" +
      "</div>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-close-gate>' + escapeHtml(tr("authRequired.cancel")) + "</button>" +
      "</div>";
    const close = function () {
      overlay.remove();
      document.body.classList.remove("modal-open");
    };
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || (event.target.closest && event.target.closest("[data-close-gate]"))) close();
    });
    document.addEventListener("keydown", function onKey(event) {
      if (event.key === "Escape") {
        close();
        document.removeEventListener("keydown", onKey);
      }
    });
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
  };

  /* ---------- Session fiable + accès payant + accueil visiteur ---------- */
  NS.ensureSession = async function () {
    const cached = NS.session.get();
    if (cached) return cached;
    if (typeof fetch !== "function" || (typeof window !== "undefined" && window.location.protocol === "file:")) {
      return null;
    }
    try {
      const response = await fetch(NS.apiUrl("/api/auth/me"), {
        credentials: "same-origin",
        headers: NS.authHeaders()
      });
      const data = await response.json().catch(function () {
        return null;
      });
      if (data && data.blocked) {
        NS.showBlockedScreen(data.message);
        return null;
      }
      if (data && data.user) {
        NS.session.set(data.user);
        renderHeader();
        return data.user;
      }
    } catch (e) {}
    return null;
  };

  NS.userNeedsPayment = function (user) {
    if (!user) return false;
    if (user.role === "admin") return false;
    if (user.paid === true) return false;
    return !(NS.siteSettings && NS.siteSettings.payment_required === false);
  };

  NS.showPaymentRequiredModal = function (message, paymentUrl) {
    let overlay = document.getElementById("payment-gate");
    if (overlay) overlay.remove();
    const url = String(paymentUrl || (NS.siteSettings && NS.siteSettings.payment_url) || "").trim();
    const msg = String(message || (NS.siteSettings && NS.siteSettings.payment_message) || "").trim() ||
      "Votre compte n'est pas encore activé. Pour générer des fiches, contactez l'administrateur afin de régler votre accès.";
    overlay = document.createElement("div");
    overlay.id = "payment-gate";
    overlay.className = "auth-gate";
    overlay.innerHTML =
      '<div class="auth-gate-card" role="dialog" aria-modal="true" aria-label="Fiches.ma">' +
      '<div class="auth-gate-icon" aria-hidden="true">' + NS.icons.star + "</div>" +
      "<h2>Compte non activé</h2>" +
      "<p></p>" +
      '<div class="auth-gate-actions">' +
      (url ? '<a class="btn btn-primary" href="' + escapeHtml(url) + '" target="_blank" rel="noopener">Payer / Activer mon accès</a>' : "") +
      '<a class="btn ' + (url ? "btn-secondary" : "btn-primary") + '" href="contact.html">Contacter l\'administrateur</a>' +
      "</div>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-close-gate>Plus tard</button>' +
      "</div>";
    overlay.querySelector("p").textContent = msg;
    const close = function () {
      overlay.remove();
      document.body.classList.remove("modal-open");
    };
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || (event.target.closest && event.target.closest("[data-close-gate]"))) close();
    });
    document.addEventListener("keydown", function onKey(event) {
      if (event.key === "Escape") {
        close();
        document.removeEventListener("keydown", onKey);
      }
    });
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
  };

  NS.showWelcomeModal = function (settings) {
    if (document.getElementById("welcome-gate")) return;
    const paymentRequired = !settings || settings.payment_required !== false;
    const message = paymentRequired
      ? "Connecte-toi ou crée un compte pour utiliser le générateur de fiches. L'accès aux fonctions nécessite un compte activé (paiement)."
      : "Connecte-toi ou crée un compte pour utiliser toutes les fonctions de Fiches.ma.";
    const overlay = document.createElement("div");
    overlay.id = "welcome-gate";
    overlay.className = "auth-gate";
    overlay.innerHTML =
      '<div class="auth-gate-card" role="dialog" aria-modal="true" aria-label="Fiches.ma">' +
      '<div class="auth-gate-icon" aria-hidden="true">' + NS.icons.books + "</div>" +
      "<h2>Bienvenue sur Fiches.ma</h2>" +
      "<p></p>" +
      '<div class="auth-gate-actions">' +
      '<a class="btn btn-primary" href="auth.html">Se connecter</a>' +
      '<a class="btn btn-secondary" href="auth.html?tab=signup">Créer un compte</a>' +
      "</div>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-explore>Continuer à explorer le site</button>' +
      "</div>";
    overlay.querySelector("p").textContent = message;
    const dismiss = function () {
      try { sessionStorage.setItem("joudada.welcome_dismissed", "1"); } catch (e) {}
      overlay.remove();
      document.body.classList.remove("modal-open");
    };
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || (event.target.closest && event.target.closest("[data-explore]"))) dismiss();
    });
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
  };

  /* ---------- Notifications admin pour l'utilisateur connecté ---------- */
  let notifQueue = [];

  NS.updateMessageBadges = function (count) {
    const n = Math.max(0, Number(count) || 0);
    NS._notifUnread = n;
    Array.prototype.forEach.call(document.querySelectorAll("[data-msg-badge]"), function (badge) {
      badge.textContent = n > 0 ? i18n.t("messages.new") : "";
      badge.classList.toggle("hidden", n <= 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-notif-badge]"), function (badge) {
      badge.textContent = n > 99 ? "99+" : n > 0 ? String(n) : "";
      badge.classList.toggle("hidden", n <= 0);
    });
    const menuBtn = document.getElementById("mobile-menu-btn");
    if (menuBtn) menuBtn.classList.toggle("has-unread", n > 0);
    const bell = document.getElementById("notif-btn");
    if (bell) bell.classList.toggle("has-unread", n > 0);
  };

  function formatNotifDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    try {
      return d.toLocaleDateString(i18n.locale() === "ar" ? "ar-MA" : i18n.locale() === "en" ? "en-GB" : "fr-FR", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return String(iso).slice(0, 10);
    }
  }

  function renderNotificationsPanel() {
    const list = document.getElementById("notif-panel-list");
    if (!list) return;
    const logged = !!(NS.session.get() || NS.authToken.get());
    const markAll = document.getElementById("notif-mark-all");
    const foot = document.getElementById("notif-panel-foot");
    const items = Array.isArray(NS._notifications) ? NS._notifications : [];

    if (!logged) {
      if (markAll) markAll.classList.add("hidden");
      if (foot) foot.classList.add("hidden");
      list.innerHTML =
        '<div class="notif-guest">' +
        "<p>" + escapeHtml(i18n.t("notif.guest")) + "</p>" +
        '<a class="account-item account-item-primary" href="auth.html">' +
        NS.icons.user + '<span data-i18n="nav.login"></span></a>' +
        "</div>";
      i18n.apply(list);
      return;
    }

    const unread = items.filter(function (n) {
      return !n.read_at;
    });
    if (markAll) {
      markAll.classList.toggle("hidden", !unread.length);
      markAll.textContent = i18n.t("notif.markAll");
    }
    if (foot) foot.classList.remove("hidden");

    if (!items.length) {
      list.innerHTML = '<p class="notif-empty">' + escapeHtml(i18n.t("notif.empty")) + "</p>";
      return;
    }

    list.innerHTML = items
      .slice(0, 15)
      .map(function (n) {
        return (
          '<button class="notif-item' + (n.read_at ? "" : " is-unread") + '" type="button" data-notif-id="' +
          escapeHtml(n.id) + '">' +
          '<span class="notif-dot" aria-hidden="true"></span>' +
          '<span class="notif-item-main">' +
          "<strong>" + escapeHtml(n.title || i18n.t("notif.title")) + "</strong>" +
          "<span>" + escapeHtml(String(n.body || "").slice(0, 140)) + "</span>" +
          "<em>" + escapeHtml(formatNotifDate(n.created_at)) + "</em>" +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    Array.prototype.forEach.call(list.querySelectorAll("[data-notif-id]"), function (btn) {
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        const id = btn.getAttribute("data-notif-id");
        markNotificationRead(id).then(function () {
          window.location.href = "messages.html";
        });
      });
    });
  }

  function markNotificationRead(id) {
    if (!id) return Promise.resolve();
    const token = NS.authToken.get() || NS.session.get();
    if (!token && !NS.session.get()) return Promise.resolve();
    const list = Array.isArray(NS._notifications) ? NS._notifications : [];
    const item = list.find(function (n) {
      return n.id === id;
    });
    if (item && !item.read_at) {
      item.read_at = new Date().toISOString();
      const count = list.filter(function (n) {
        return !n.read_at;
      }).length;
      NS.updateMessageBadges(count);
      renderNotificationsPanel();
    }
    return fetch(NS.apiUrl("/api/notifications/" + encodeURIComponent(id) + "/read"), {
      method: "POST",
      credentials: "same-origin",
      headers: NS.authHeaders({ "Content-Type": "application/json" }),
      body: "{}"
    })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        if (data && typeof data.unread_count === "number") {
          NS.updateMessageBadges(data.unread_count);
          renderNotificationsPanel();
        }
      })
      .catch(function () {});
  }

  function markAllNotificationsRead() {
    const list = Array.isArray(NS._notifications) ? NS._notifications : [];
    const unread = list.filter(function (n) {
      return !n.read_at;
    });
    if (!unread.length) return Promise.resolve();
    const now = new Date().toISOString();
    unread.forEach(function (n) {
      n.read_at = now;
    });
    NS.updateMessageBadges(0);
    renderNotificationsPanel();
    return Promise.all(
      unread.map(function (n) {
        return fetch(NS.apiUrl("/api/notifications/" + encodeURIComponent(n.id) + "/read"), {
          method: "POST",
          credentials: "same-origin",
          headers: NS.authHeaders({ "Content-Type": "application/json" }),
          body: "{}"
        }).catch(function () {});
      })
    );
  }

  function fetchNotifications() {
    if ((!NS.session.get() && !NS.authToken.get()) || typeof fetch !== "function") return Promise.resolve(null);
    if (typeof window !== "undefined" && window.location.protocol === "file:") return Promise.resolve(null);
    return fetch(NS.apiUrl("/api/notifications"), {
      credentials: "same-origin",
      cache: "no-store",
      headers: NS.authHeaders()
    })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        if (data && Array.isArray(data.notifications)) {
          NS._notifications = data.notifications;
          const unread = data.notifications.filter(function (n) {
            return !n.read_at;
          });
          const count = typeof data.unread_count === "number" ? data.unread_count : unread.length;
          NS.updateMessageBadges(count);
          renderNotificationsPanel();
          try {
            document.dispatchEvent(new CustomEvent("joudada:notifications", { detail: data }));
          } catch (e) {}
          return data;
        }
        return null;
      })
      .catch(function () {
        return null;
      });
  }

  function showNextNotification() {
    if (document.getElementById("site-notification") || !notifQueue.length) return;
    notifQueue = [];
    const box = document.createElement("div");
    box.id = "site-notification";
    box.className = "site-notification";
    box.setAttribute("role", "alert");
    box.innerHTML =
      '<div class="site-notification-head"><strong>' + escapeHtml(i18n.t("messages.new")) +
      '</strong><button type="button" aria-label="' + escapeHtml(i18n.t("file.close")) + '">×</button></div>';
    box.addEventListener("click", function (event) {
      if (event.target.closest && event.target.closest("button")) return;
      window.location.href = "messages.html";
    });
    const close = function (event) {
      if (event) event.stopPropagation();
      box.remove();
    };
    box.querySelector("button").addEventListener("click", close);
    document.body.appendChild(box);
    /* Notification système : juste « Nouveau message », sans afficher le contenu. */
    try {
      let disabled = false;
      try { disabled = localStorage.getItem("joudada.notifications_disabled") === "1"; } catch (e) {}
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && !disabled) {
        new Notification(i18n.t("messages.new"), { icon: "assets/images/logo.svg" });
      }
    } catch (e) {}
  }

  NS._shownNotifIds = NS._shownNotifIds || {};

  NS.loadNotifications = function () {
    return fetchNotifications().then(function (data) {
      if (!data || !Array.isArray(data.notifications)) return;
      const unread = data.notifications.filter(function (n) {
        return !n.read_at;
      });
      const fresh = unread.filter(function (n) {
        return !NS._shownNotifIds[n.id];
      });
      if (fresh.length) {
        fresh.forEach(function (n) {
          NS._shownNotifIds[n.id] = true;
        });
        notifQueue = fresh.slice();
        showNextNotification();
      }
    });
  };

  function pollNotifications() {
    if (document.visibilityState === "hidden") return;
    if (NS.session.get() || NS.authToken.get()) NS.loadNotifications();
  }

  NS.loadSiteSettings = function () {
    if (typeof fetch !== "function" || (typeof window !== "undefined" && window.location.protocol === "file:")) {
      return Promise.resolve(null);
    }
    return fetch(NS.apiUrl("/api/settings"), { credentials: "same-origin" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (settings) {
        if (!settings) return null;
        NS.siteSettings = settings;
        applySiteBranding(settings);
        applyAnnouncement(settings.announcement || "");
        const user = NS.session.get();
        const isAdmin = !!(user && user.role === "admin");
        const onAdminLogin =
          /\/auth\.html$/i.test(window.location.pathname || "") &&
          /(?:^|[?&])admin=1(?:&|$)/.test(window.location.search || "");
        const existing = document.getElementById("maintenance-screen");
        if (settings.maintenance_mode === true && !isAdmin && !onAdminLogin) {
          NS.showMaintenanceScreen(settings.maintenance_message || "");
        } else if (existing) {
          existing.remove();
          document.body.classList.remove("has-gate");
        }

        /* Visiteur non connecté : écran d'accueil l'invitant à se connecter / payer.
           Il peut fermer pour scroller, mais les fonctions restent bloquées. */
        const page = (window.location.pathname || "").split("/").pop() || "index.html";
        /* L'écran de bienvenue s'affiche à l'arrivée sur l'accueil uniquement :
           sur le générateur, le visiteur peut régler Niveau/Matière (les fonctions
           restent bloquées au moment de générer). */
        const welcomePages = ["index.html"];
        let dismissed = false;
        try { dismissed = sessionStorage.getItem("joudada.welcome_dismissed") === "1"; } catch (e) {}
        if (
          !user &&
          !NS.authToken.get() &&
          welcomePages.indexOf(page) >= 0 &&
          !dismissed &&
          settings.maintenance_mode !== true
        ) {
          NS.showWelcomeModal(settings);
        }
        return settings;
      })
      .catch(function () {
        return null;
      });
  };

  /* ---------- Démarrage ---------- */
  const queue = [];
  NS.ready = function (fn) {
    queue.push(fn);
  };

  document.addEventListener("DOMContentLoaded", function () {
    i18n.apply(document);
    renderHeader();
    renderFooter();
    i18n.apply(document);
    /* Changement de langue (menu, pied de page, réglages) : en-tête + pied à jour. */
    document.addEventListener("joudada:locale", function () {
      renderHeader();
      renderFooter();
    });
    if (NS.syncSession) NS.syncSession();

    queue.forEach(function (fn) {
      try {
        fn();
      } catch (err) {
        console.error("[joudada] page init error", err);
      }
    });

    /* Compte connecté : récupère ses fiches depuis la base du serveur. */
    if (NS.cloud && NS.session.get()) NS.cloud.sync();
    if (NS.loadSiteSettings) NS.loadSiteSettings();
    if (NS.loadNotifications) NS.loadNotifications();
    if (NS.loadFeedLatest) setTimeout(function () { NS.loadFeedLatest(); }, 1400);
    /* Temps réel : vérifie les nouveaux messages sans recharger la page. */
    setInterval(pollNotifications, 5000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) pollNotifications();
    });
    window.addEventListener("focus", pollNotifications);

    /* PWA : service worker enregistré après le chargement pour ne pas ralentir la page. */
    if ("serviceWorker" in navigator && /^https?:$/i.test(window.location.protocol || "")) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js?v=66", { updateViaCache: "none" }).catch(function () {});
      });
    }

    /* Analytics interne respectueuse (sans cookie ni traçage publicitaire). */
    if (typeof fetch === "function" && window.location.protocol !== "file:") {
      const pagePath = (window.location.pathname || "").split("/").pop() || "index.html";
      fetch(NS.apiUrl("/api/analytics"), {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pagePath }),
        keepalive: true
      }).catch(function () {});
    }
  });
})();

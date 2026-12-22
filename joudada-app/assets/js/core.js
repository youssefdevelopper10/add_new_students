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
    gear: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>'
  };

  /* ---------- Barre supérieure + sidebar de navigation (façon docs) ---------- */
  function renderHeader() {
    const host = document.getElementById("site-header");
    if (!host) return;

    const page = document.body.getAttribute("data-page") || "";
    /* Sidebar : Accueil, Générateur, Bibliothèque, Fiches générées. */
    const links = [
      { href: "index.html", key: "nav.home", id: "home", icon: NS.icons.home },
      { href: "generator.html", key: "nav.generator", id: "generator", icon: NS.icons.sparkles },
      { href: "bibliotheque.html", key: "nav.library", id: "library", icon: NS.icons.library },
      { href: "mes-fiches.html", key: "nav.myfiches", id: "myfiches", icon: NS.icons.file }
    ];

    const activeId = page;

    const navHtml = links
      .map(function (l) {
        const active = activeId === l.id ? " is-active" : "";
        return (
          '<a class="nav-link' + active + '" href="' + l.href + '" data-nav="' + l.id + '">' +
          l.icon +
          '<span data-i18n="' + l.key + '"></span>' +
          "</a>"
        );
      })
      .join("");

    const user = NS.session.get();
    const adminHtml =
      user && user.role === "admin"
        ? '<a class="btn btn-secondary btn-sm topbar-admin" href="admin.html" data-i18n="nav.admin"></a>'
        : "";
    const authHtml = user
      ? adminHtml +
        '<span class="user-chip"><span class="avatar">' +
        escapeHtml((user.name || "?").trim().charAt(0).toUpperCase()) +
        '</span><span class="name">' +
        escapeHtml(user.name || "") +
        '</span></span><button class="btn btn-ghost btn-sm topbar-logout" id="logout-btn" type="button" data-i18n="nav.logout"></button>'
      : '<a class="btn btn-ghost btn-sm topbar-login" href="auth.html" data-i18n="nav.login"></a>';

    const labels = { ar: "العربية", fr: "Français", en: "English" };
    const langOptions = (CFG.locales || ["ar", "fr", "en"])
      .map(function (l) {
        return '<option value="' + l + '"' + (i18n.locale() === l ? " selected" : "") + ">" + (labels[l] || l) + "</option>";
      })
      .join("");

    host.innerHTML =
      '<div class="topbar">' +
      '<a class="brand" href="index.html" aria-label="Fiches.ma">' +
      '<span class="brand-mark">' + NS.icons.books + "</span>" +
      '<span class="brand-text">Fiches<span>.ma</span></span>' +
      "</a>" +
      '<div class="topbar-actions">' +
      '<select class="lang-select" id="lang-select" aria-label="Language">' + langOptions + "</select>" +
      authHtml +
      '<a class="btn btn-primary btn-sm topbar-cta" id="header-cta" href="generator.html">' +
      '<span data-i18n="home.cta"></span>' +
      "</a>" +
      "</div>" +
      "</div>" +
      '<aside class="docs-side" id="docs-side">' +
      '<div class="docs-side-title" data-i18n="docs.explore"></div>' +
      '<nav class="main-nav" id="main-nav" aria-label="Navigation">' + navHtml + "</nav>" +
      '<div class="docs-side-note"><strong>Ousstadi.com</strong><span data-i18n="brand.tagline"></span></div>' +
      "</aside>";

    i18n.apply(host);

    const select = host.querySelector("#lang-select");
    if (select) {
      select.addEventListener("change", function (e) {
        i18n.set(e.target.value);
      });
    }

    const logout = host.querySelector("#logout-btn");
    if (logout) {
      logout.addEventListener("click", function () {
        function finish() {
          NS.authToken.clear();
          NS.session.clear();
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
  }

  /* Synchronise le compte connecté avec le serveur (cookie de session). */
  NS.syncSession = function () {
    if (typeof fetch !== "function" || (typeof window !== "undefined" && window.location.protocol === "file:")) return;
    fetch(NS.apiUrl("/api/auth/me"), {
      credentials: "same-origin",
      headers: NS.authHeaders()
    })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        const serverUser = data && data.user ? data.user : null;
        const cached = NS.session.get();
        if (serverUser) {
          const changed =
            !cached ||
            cached.email !== serverUser.email ||
            cached.name !== serverUser.name ||
            (cached.school || "") !== (serverUser.school || "") ||
            (cached.role || "") !== (serverUser.role || "");
          if (changed) {
            NS.session.set(serverUser);
            renderHeader();
            if (NS.cloud) NS.cloud.sync();
          }
        } else if (cached || NS.authToken.get()) {
          NS.authToken.clear();
          NS.session.clear();
          renderHeader();
        }
      })
      .catch(function () {});
  };

  /* ---------- Pied de page ---------- */
  function renderFooter() {
    const host = document.getElementById("site-footer");
    if (!host) return;
    host.innerHTML =
      '<div class="container">' +
      '<div class="footer-card">' +
      '<div class="footer-grid">' +
      '<div class="footer-brand">' +
      '<a class="brand" href="index.html">' +
      '<span class="brand-mark">' + NS.icons.books + "</span>" +
      '<span class="brand-text">Fiches<span>.ma</span></span>' +
      "</a>" +
      '<p data-i18n="footer.tagline"></p>' +
      '<span class="footer-parent" data-i18n="brand.parent"></span>' +
      "</div>" +
      '<div class="footer-col">' +
      '<h4 data-i18n="footer.navTitle"></h4>' +
      '<a href="index.html" data-i18n="nav.home"></a>' +
      '<a href="generator.html" data-i18n="nav.generator"></a>' +
      '<a href="mes-fiches.html" data-i18n="nav.myfiches"></a>' +
      "</div>" +
      '<div class="footer-col">' +
      '<h4 data-i18n="footer.modulesTitle"></h4>' +
      '<a href="bibliotheque.html" data-i18n="nav.library"></a>' +
      '<a href="settings.html" data-i18n="nav.settings"></a>' +
      '<a href="auth.html" data-i18n="nav.login"></a>' +
      "</div>" +
      "</div>" +
      '<div class="footer-bottom">' +
      '<span>© ' + new Date().getFullYear() + ' Fiches.ma</span>' +
      '<span><span data-i18n="footer.madeIn"></span> · <span data-i18n="footer.rights"></span></span>' +
      "</div>" +
      "</div>" +
      "</div>";
    i18n.apply(host);
  }

  /* ---------- Réglages publics du site (annonce, etc.) ---------- */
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

  NS.loadSiteSettings = function () {
    if (typeof fetch !== "function" || (typeof window !== "undefined" && window.location.protocol === "file:")) {
      return Promise.resolve(null);
    }
    return fetch(NS.apiUrl("/api/settings"), { credentials: "same-origin" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (settings) {
        if (settings) {
          NS.siteSettings = settings;
          applyAnnouncement(settings.announcement || "");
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
  });
})();

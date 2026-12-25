/* ============================================================
   library.js — bibliothèque : recherche, filtres, rendu des cartes
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  let officialFiches = [];

  function el(id) {
    return document.getElementById(id);
  }

  /* Le filtre Matière ne propose que les matières du cycle du niveau choisi. */
  function fillSubjectFilter() {
    const levelSel = el("level-filter");
    const subjectSel = el("subject-filter");
    if (!levelSel || !subjectSel) return;

    const currentSubject = subjectSel.value || "all";
    const level = levelSel.value || "all";
    const subjects = level !== "all" ? NS.subjectsForLevel(level) : NS.config.subjects || [];

    subjectSel.innerHTML =
      '<option value="all">' + NS.escapeHtml(NS.i18n.t("filters.allSubjects")) + "</option>" +
      subjects
        .map(function (s) {
          return '<option value="' + s + '">' + NS.escapeHtml(NS.i18n.t("subjects." + s)) + "</option>";
        })
        .join("");

    subjectSel.value = currentSubject !== "all" && subjects.indexOf(currentSubject) >= 0 ? currentSubject : "all";
  }

  function fillSelects() {
    const levelSel = el("level-filter");
    const subjectSel = el("subject-filter");
    if (!levelSel || !subjectSel) return;

    const currentLevel = levelSel.value || "all";
    levelSel.innerHTML = NS.levelOptionsHtml(true);
    levelSel.value = currentLevel === "all" || NS.config.levels.indexOf(currentLevel) >= 0 ? currentLevel : "all";
    fillSubjectFilter();
  }

  function card(fiche) {
    const c = fiche.content || {};
    const m = c.meta || {};
    const esc = NS.escapeHtml;
    const subjectLabel = NS.i18n.t("subjects." + m.subject);
    const unitText = NS.localizeUnit ? NS.localizeUnit(m.unit || "", m.language || "") : (m.unit || "");
    const desc = String(c.lecon || unitText || "").trim() || subjectLabel;

    return (
      '<article class="doc-card" data-subject="' + esc(m.subject) + '">' +
      '<div class="doc-thumb">' +
      '<span class="doc-thumb-icon">' + NS.icons.bookOpen + "</span>" +
      '<span class="doc-thumb-label">' + esc(subjectLabel) + "</span>" +
      "</div>" +
      '<div class="doc-card-body">' +
      '<h3 dir="auto">' + esc(m.title) + "</h3>" +
      '<p class="doc-card-desc" dir="auto">' + esc(desc) + "</p>" +
      '<div class="doc-card-foot">' +
      '<div class="doc-tags">' +
      (fiche.featured ? '<span class="badge badge-accent">' + esc(NS.i18n.t("library.featured")) + "</span>" : "") +
      '<span class="badge">' + esc(NS.i18n.t("levels." + m.level)) + "</span>" +
      '<span class="badge badge-soft">' + esc(subjectLabel) + "</span>" +
      '<span class="doc-meta">' + esc(m.duration_min) + " " + esc(NS.i18n.t("common.minutes")) + "</span>" +
      (unitText ? '<span class="doc-meta" dir="auto">' + esc(unitText) + "</span>" : "") +
      '<span class="lang-tag">' + esc(String(m.language || "").toUpperCase()) + "</span>" +
      "</div>" +
      '<a class="btn btn-primary btn-sm doc-card-btn" href="joudada.html?id=' + encodeURIComponent(fiche.id) +
      '" data-open-fiche="' + esc(fiche.id) + '">' +
      esc(NS.i18n.t("library.view")) +
      "</a>" +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  function render() {
    const grid = el("fiches-grid");
    if (!grid) return;

    const searchInput = el("search-input");
    const levelSel = el("level-filter");
    const subjectSel = el("subject-filter");

    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const level = levelSel ? levelSel.value : "all";
    const subject = subjectSel ? subjectSel.value : "all";

    let list = officialFiches.concat(NS.data.getPublicFiches());
    const seenIds = {};
    list = list.filter(function (f) {
      if (!f || !f.id || seenIds[f.id]) return false;
      seenIds[f.id] = true;
      return true;
    });

    if (level !== "all") {
      list = list.filter(function (f) {
        return f.content.meta.level === level;
      });
    }
    if (subject !== "all") {
      list = list.filter(function (f) {
        return f.content.meta.subject === subject;
      });
    }
    if (query) {
      list = list.filter(function (f) {
        const c = f.content;
        const m = c.meta;
        /* Recherche sur le titre, l'unité, les objectifs, la leçon et la matière. */
        const objectifs = Array.isArray(c.objectifs) ? c.objectifs.join(" ") : c.objectifs || "";
        const haystack = [
          m.title,
          m.unit,
          c.lecon,
          objectifs,
          NS.i18n.t("levels." + m.level, null, m.language),
          NS.i18n.t("subjects." + m.subject, null, m.language),
          NS.i18n.t("levels." + m.level),
          NS.i18n.t("subjects." + m.subject)
        ]
          .join(" ")
          .toLowerCase();
        return haystack.indexOf(query) >= 0;
      });
    }

    const count = el("results-count");
    if (count) count.textContent = NS.i18n.t("filters.results", { n: list.length });

    if (!list.length) {
      grid.innerHTML =
        '<div class="empty" style="grid-column:1/-1">' +
        NS.icons.file +
        "<p>" + NS.escapeHtml(NS.i18n.t("library.empty")) + "</p>" +
        "</div>";
      return;
    }

    grid.innerHTML = list.map(card).join("");
  }

  function setStats() {
    const fiches = el("stat-fiches");
    const levels = el("stat-levels");
    if (fiches) fiches.textContent = NS.data.getPublicFiches().length;
    if (levels) levels.textContent = NS.config.levels.length;
  }

  /* Ouvre la fiche dans la modale plein écran (au lieu de changer de page). */
  function onGridClick(event) {
    const link = event.target.closest("[data-open-fiche]");
    if (!link || !NS.modal) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const id = link.getAttribute("data-open-fiche");
    const fiche =
      officialFiches.find(function (f) {
        return f.id === id;
      }) || NS.data.getFiche(id);
    if (fiche) NS.modal.open(fiche);
  }

  function loadOfficialLibrary() {
    if (typeof fetch !== "function" || window.location.protocol === "file:") return;
    fetch(NS.apiUrl("/api/library"), { credentials: "same-origin" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        if (data && Array.isArray(data.fiches)) {
          officialFiches = data.fiches;
          render();
        }
      })
      .catch(function () {});
  }

  function init() {
    fillSelects();
    setStats();
    render();
    loadOfficialLibrary();

    const searchInput = el("search-input");
    const levelSel = el("level-filter");
    const subjectSel = el("subject-filter");

    if (searchInput) searchInput.addEventListener("input", render);
    if (levelSel) {
      levelSel.addEventListener("change", function () {
        fillSubjectFilter();
        render();
      });
    }
    if (subjectSel) subjectSel.addEventListener("change", render);

    const grid = el("fiches-grid");
    if (grid) grid.addEventListener("click", onGridClick);

    document.addEventListener("joudada:history", setStats);
    document.addEventListener("joudada:fiches-synced", function () {
      setStats();
      render();
    });
    document.addEventListener("joudada:library-refresh", loadOfficialLibrary);
    document.addEventListener("joudada:locale", function () {
      fillSelects();
      setStats();
      render();
    });
  }

  NS.ready(init);
})();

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

  function esc(value) {
    return NS.escapeHtml(value);
  }

  function checkIcon() {
    return NS.icons.check || "";
  }

  function optionHtml(value, label, active) {
    return (
      '<button class="lib-filter-item' + (active ? " is-active" : "") + '" type="button" role="option" ' +
      'aria-selected="' + (active ? "true" : "false") + '" data-lib-value="' + esc(value) + '">' +
      "<span>" + esc(label) + "</span>" + (active ? checkIcon() : "") +
      "</button>"
    );
  }

  function closeDropdowns(except) {
    Array.prototype.forEach.call(document.querySelectorAll(".lib-filter"), function (box) {
      if (box === except) return;
      box.classList.remove("is-open");
      const btn = box.querySelector(".lib-filter-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }

  function setCurrentLabel(menuId, label) {
    const box = el(menuId);
    if (!box) return;
    const current = box.querySelector(".lib-filter-current");
    if (current) current.textContent = label;
  }

  function renderLevelMenu() {
    const levelSel = el("level-filter");
    const drop = el("level-filter-dropdown");
    if (!levelSel || !drop) return;
    const current = levelSel.value || "all";
    const groups = NS.config.levelGroups || [{ key: "", levels: NS.config.levels || [] }];
    let html = optionHtml("all", NS.i18n.t("filters.allLevels"), current === "all");
    groups.forEach(function (group) {
      if (group.key) {
        html += '<div class="lib-filter-group">' + esc(NS.i18n.t("cycles." + group.key)) + "</div>";
      }
      group.levels.forEach(function (level) {
        html += optionHtml(level, NS.i18n.t("levels." + level), current === level);
      });
    });
    drop.innerHTML = html;
    setCurrentLabel("level-filter-menu", current === "all" ? NS.i18n.t("filters.allLevels") : NS.i18n.t("levels." + current));
  }

  /* Le filtre Matière ne propose que les matières du cycle du niveau choisi. */
  function fillSubjectFilter() {
    const levelSel = el("level-filter");
    const subjectSel = el("subject-filter");
    const drop = el("subject-filter-dropdown");
    if (!levelSel || !subjectSel) return;

    const level = levelSel.value || "all";
    const subjects = level !== "all" ? NS.subjectsForLevel(level) : NS.config.subjects || [];
    if (subjectSel.value !== "all" && subjects.indexOf(subjectSel.value) < 0) {
      subjectSel.value = "all";
    }
    const current = subjectSel.value || "all";
    if (drop) {
      drop.innerHTML =
        optionHtml("all", NS.i18n.t("filters.allSubjects"), current === "all") +
        subjects
          .map(function (s) {
            return optionHtml(s, NS.i18n.t("subjects." + s), current === s);
          })
          .join("");
    }
    setCurrentLabel("subject-filter-menu", current === "all" ? NS.i18n.t("filters.allSubjects") : NS.i18n.t("subjects." + current));
  }

  function fillSelects() {
    const levelSel = el("level-filter");
    const subjectSel = el("subject-filter");
    if (!levelSel || !subjectSel) return;

    const currentLevel = levelSel.value || "all";
    if (currentLevel !== "all" && NS.config.levels.indexOf(currentLevel) < 0) {
      levelSel.value = "all";
    }
    renderLevelMenu();
    fillSubjectFilter();
  }

  function initFilterMenu(menuId, btnId, onSelect) {
    const box = el(menuId);
    const btn = el(btnId);
    const drop = box ? box.querySelector(".lib-filter-dropdown") : null;
    if (!box || !btn || !drop) return;

    btn.addEventListener("click", function (event) {
      event.stopPropagation();
      const willOpen = !box.classList.contains("is-open");
      closeDropdowns(box);
      box.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      if (willOpen) {
        const active = drop.querySelector(".lib-filter-item.is-active");
        if (active && active.scrollIntoView) {
          try { active.scrollIntoView({ block: "nearest" }); } catch (e) {}
        }
      }
    });

    drop.addEventListener("click", function (event) {
      const item = event.target.closest("[data-lib-value]");
      if (!item) return;
      event.stopPropagation();
      closeDropdowns();
      onSelect(item.getAttribute("data-lib-value") || "all");
    });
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

    if (searchInput) searchInput.addEventListener("input", render);

    initFilterMenu("level-filter-menu", "level-filter-btn", function (value) {
      const levelSel = el("level-filter");
      if (!levelSel) return;
      levelSel.value = value;
      renderLevelMenu();
      fillSubjectFilter();
      render();
    });
    initFilterMenu("subject-filter-menu", "subject-filter-btn", function (value) {
      const subjectSel = el("subject-filter");
      if (!subjectSel) return;
      subjectSel.value = value;
      fillSubjectFilter();
      render();
    });
    document.addEventListener("click", function (event) {
      if (!event.target.closest || !event.target.closest(".lib-filter")) closeDropdowns();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeDropdowns();
    });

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

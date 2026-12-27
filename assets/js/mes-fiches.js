/* ============================================================
   mes-fiches.js — page "Fiches générées" : fiches créées sur cet appareil
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  function el(id) {
    return document.getElementById(id);
  }

  function row(fiche) {
    const c = fiche.content || {};
    const m = c.meta || {};
    const esc = NS.escapeHtml;
    const isPublic = fiche.visibility === "public";
    const subjectLabel = NS.i18n.t("subjects." + m.subject);
    const unitText = NS.localizeUnit ? NS.localizeUnit(m.unit || "", m.language || "") : (m.unit || "");
    const desc = String(c.lecon || unitText || "").trim() || subjectLabel;

    return (
      '<article class="doc-card" data-subject="' + esc(m.subject) + '" data-id="' + esc(fiche.id) + '">' +
      '<div class="doc-thumb">' +
      '<span class="doc-thumb-icon">' + NS.icons.bookOpen + "</span>" +
      '<span class="doc-thumb-label">' + esc(subjectLabel) + "</span>" +
      "</div>" +
      '<div class="doc-card-body">' +
      '<h3 dir="auto">' + esc(m.title) + "</h3>" +
      '<p class="doc-card-desc" dir="auto">' + esc(desc) + "</p>" +
      '<div class="doc-card-foot">' +
      '<div class="doc-tags">' +
      '<span class="badge">' + esc(NS.i18n.t("levels." + m.level)) + "</span>" +
      '<span class="badge badge-soft">' + esc(subjectLabel) + "</span>" +
      '<span class="badge ' + (isPublic ? "badge-accent" : "badge-muted") + '">' +
      esc(NS.i18n.t(isPublic ? "myfiches.public" : "myfiches.private")) +
      "</span>" +
      '<span class="doc-meta">' + esc(m.duration_min) + " " + esc(NS.i18n.t("common.minutes")) + "</span>" +
      (unitText ? '<span class="doc-meta" dir="auto">' + esc(unitText) + "</span>" : "") +
      '<span class="lang-tag">' + esc(String(m.language || "").toUpperCase()) + "</span>" +
      "</div>" +
      '<div class="myfiche-actions">' +
      '<a class="btn btn-primary btn-sm" href="joudada.html?id=' + encodeURIComponent(fiche.id) + '">' +
      esc(NS.i18n.t("history.open")) + "</a>" +
      '<a class="btn btn-secondary btn-sm" href="editeur.html?id=' + encodeURIComponent(fiche.id) + '">' +
      NS.icons.edit + "<span>" + esc(NS.i18n.t("common.edit")) + "</span></a>" +
      '<button class="btn btn-secondary btn-sm" type="button" data-action="visibility">' +
      esc(NS.i18n.t(isPublic ? "common.unpublish" : "common.publish")) + "</button>" +
      '<button class="btn btn-danger btn-sm" type="button" data-action="delete" ' +
      'aria-label="' + esc(NS.i18n.t("common.delete")) + '" title="' + esc(NS.i18n.t("common.delete")) + '">' +
      NS.icons.trash + "</button>" +
      "</div>" +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  function favoriteRow(fiche) {
    const c = fiche.content || {};
    const m = c.meta || {};
    const esc = NS.escapeHtml;
    const subjectLabel = NS.i18n.t("subjects." + m.subject);
    const unitText = NS.localizeUnit ? NS.localizeUnit(m.unit || "", m.language || "") : (m.unit || "");
    const desc = String(c.lecon || unitText || "").trim() || subjectLabel;
    const isSeed = NS.data.isSeed(fiche.id);

    return (
      '<article class="doc-card" data-subject="' + esc(m.subject) + '" data-id="' + esc(fiche.id) + '">' +
      '<div class="doc-thumb">' +
      '<span class="doc-thumb-icon">' + NS.icons.bookOpen + "</span>" +
      '<span class="doc-thumb-label">' + esc(subjectLabel) + "</span>" +
      "</div>" +
      '<div class="doc-card-body">' +
      '<h3 dir="auto">' + esc(m.title) + "</h3>" +
      '<p class="doc-card-desc" dir="auto">' + esc(desc) + "</p>" +
      '<div class="doc-card-foot">' +
      '<div class="doc-tags">' +
      '<span class="badge badge-accent">★ ' + esc(NS.i18n.t("common.favorite")) + "</span>" +
      '<span class="badge">' + esc(NS.i18n.t("levels." + m.level)) + "</span>" +
      '<span class="badge badge-soft">' + esc(subjectLabel) + "</span>" +
      (m.duration_min ? '<span class="doc-meta">' + esc(m.duration_min) + " " + esc(NS.i18n.t("common.minutes")) + "</span>" : "") +
      "</div>" +
      '<div class="myfiche-actions">' +
      '<a class="btn btn-primary btn-sm" href="joudada.html?id=' + encodeURIComponent(fiche.id) + '">' +
      esc(NS.i18n.t("history.open")) + "</a>" +
      (!isSeed
        ? '<a class="btn btn-secondary btn-sm" href="editeur.html?id=' + encodeURIComponent(fiche.id) + '">' +
          NS.icons.edit + "<span>" + esc(NS.i18n.t("common.edit")) + "</span></a>"
        : "") +
      '<button class="btn btn-secondary btn-sm" type="button" data-fav-action="unfavorite">' +
      esc(NS.i18n.t("common.unfavorite")) + "</button>" +
      "</div>" +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  let activeRubric = "myfiches";

  function setRubric(name) {
    activeRubric = name === "favorites" ? "favorites" : "myfiches";
    ["myfiches", "favorites"].forEach(function (key) {
      const tab = el("tab-" + key);
      const panel = el("panel-" + key);
      const active = key === activeRubric;
      if (tab) {
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      }
      if (panel) panel.classList.toggle("hidden", !active);
    });
  }

  function renderFavorites() {
    const container = el("favorites-list");
    if (!container) return;
    const ids = NS.data.getFavorites ? NS.data.getFavorites() : [];
    const list = ids
      .map(function (id) {
        return NS.data.getFiche(id);
      })
      .filter(Boolean);
    const count = el("favorites-tab-count");
    if (count) count.textContent = list.length;
    const empty = el("favorites-empty");
    if (empty) empty.classList.toggle("hidden", list.length > 0);
    container.innerHTML = list.map(favoriteRow).join("");
  }

  function render() {
    const container = el("myfiches-list");
    if (!container) return;

    renderFavorites();
    setRubric(activeRubric);
    const list = NS.data.getUserFiches();
    const count = el("myfiches-count");
    if (count) count.textContent = list.length;
    const tabCount = el("myfiches-tab-count");
    if (tabCount) tabCount.textContent = list.length;
    const unit = el("myfiches-unit");
    if (unit) unit.textContent = NS.i18n.t(list.length === 1 ? "home.stats.fiche" : "home.stats.fiches");
    const pill = el("myfiches-pill");
    if (pill) pill.classList.toggle("hidden", !list.length);

    if (!list.length) {
      container.innerHTML =
        '<div class="empty">' +
        NS.icons.file +
        "<p>" + NS.escapeHtml(NS.i18n.t("myfiches.empty")) + "</p>" +
        '<a class="btn btn-primary" href="generator.html">' +
        NS.escapeHtml(NS.i18n.t("generator.submit")) + "</a>" +
        "</div>";
      return;
    }

    container.innerHTML = list.map(row).join("");
  }

  function onClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const article = button.closest("[data-id]");
    if (!article) return;

    const id = article.getAttribute("data-id");
    const action = button.getAttribute("data-action");

    if (action === "delete") {
      if (!window.confirm(NS.i18n.t("myfiches.deleteConfirm"))) return;
      NS.data.deleteFiche(id);
      NS.toast(NS.i18n.t("toast.deleted"), "success");
      render();
      return;
    }

    if (action === "visibility") {
      const fiche = NS.data.getFiche(id);
      if (!fiche) return;
      const next = fiche.visibility === "public" ? "private" : "public";
      NS.data.saveFiche({
        id: id,
        visibility: next,
        status: next === "public" ? "published" : "draft"
      });
      NS.toast(NS.i18n.t("toast.saved"), "success");
      render();
    }
  }

  function onFavoritesClick(event) {
    const button = event.target.closest("[data-fav-action]");
    if (!button) return;
    const article = button.closest("[data-id]");
    if (!article) return;
    const id = article.getAttribute("data-id");
    NS.data.toggleFavorite(id);
    NS.toast(NS.i18n.t("toast.favoriteRemoved"), "success");
    renderFavorites();
  }

  function init() {
    const container = el("myfiches-list");
    if (container) container.addEventListener("click", onClick);
    const favContainer = el("favorites-list");
    if (favContainer) favContainer.addEventListener("click", onFavoritesClick);

    Array.prototype.forEach.call(document.querySelectorAll("[data-rubric]"), function (tab) {
      tab.addEventListener("click", function () {
        setRubric(tab.getAttribute("data-rubric"));
      });
    });

    render();
    document.addEventListener("joudada:locale", render);
    document.addEventListener("joudada:fiches-synced", render);
  }

  NS.ready(init);
})();

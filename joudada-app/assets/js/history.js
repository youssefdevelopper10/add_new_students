/* ============================================================
   history.js — section "Mes fiches générées" (localStorage)
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  function el(id) {
    return document.getElementById(id);
  }

  function row(fiche) {
    const m = fiche.content.meta || {};
    const esc = NS.escapeHtml;
    const provider = fiche.provider || "";
    const sourceLabel =
      provider === "deepseek" ? NS.i18n.t("source.ai") : provider ? NS.i18n.t("source.local") : "";

    return (
      '<article class="card history-card" data-subject="' + esc(m.subject) + '">' +
      '<div class="fiche-card-head">' +
      '<span class="fiche-icon">' + NS.icons.bookOpen + "</span>" +
      '<div class="fiche-card-top">' +
      '<span class="badge">' + esc(NS.i18n.t("levels." + m.level)) + "</span>" +
      '<span class="badge badge-muted">' + esc(NS.i18n.t("subjects." + m.subject)) + "</span>" +
      (sourceLabel ? '<span class="badge badge-soft">' + esc(sourceLabel) + "</span>" : "") +
      "</div>" +
      "</div>" +
      '<h3 dir="auto">' + esc(m.title) + "</h3>" +
      '<p class="unit" dir="auto">' + esc(m.unit || "") + "</p>" +
      '<div class="fiche-card-meta">' +
      "<span>" + esc(m.duration_min) + " " + esc(NS.i18n.t("common.minutes")) + "</span>" +
      '<span class="lang-tag">' + esc(String(m.language || "").toUpperCase()) + "</span>" +
      "</div>" +
      '<div class="history-actions">' +
      '<button class="btn btn-primary btn-sm" type="button" data-open-fiche="' + esc(fiche.id) + '">' +
      esc(NS.i18n.t("history.open")) +
      "</button>" +
      '<button class="btn btn-secondary btn-sm" type="button" data-download-fiche="' + esc(fiche.id) + '">' +
      NS.icons.download +
      "<span>" + esc(NS.i18n.t("history.download")) + "</span>" +
      "</button>" +
      '<button class="btn btn-danger btn-sm" type="button" data-remove-fiche="' + esc(fiche.id) + '" ' +
      'aria-label="' + esc(NS.i18n.t("history.remove")) + '" title="' + esc(NS.i18n.t("history.remove")) + '">' +
      NS.icons.trash +
      "</button>" +
      "</div>" +
      "</article>"
    );
  }

  function render() {
    const container = el("history-list");
    if (!container) return;

    const list = NS.data.getHistory();
    const count = el("history-count");
    if (count) count.textContent = list.length;

    if (!list.length) {
      container.innerHTML =
        '<div class="empty history-empty">' +
        NS.icons.file +
        "<p>" + NS.escapeHtml(NS.i18n.t("history.empty")) + "</p>" +
        "</div>";
      return;
    }

    container.innerHTML = list.map(row).join("");
    NS.i18n.apply(container);
  }

  function onClick(event) {
    const target = event.target.closest("[data-open-fiche], [data-download-fiche], [data-remove-fiche]");
    if (!target) return;

    if (target.hasAttribute("data-download-fiche")) {
      const fiche = NS.data.getFiche(target.getAttribute("data-download-fiche"));
      if (fiche) NS.exportHtml(fiche);
      return;
    }

    if (target.hasAttribute("data-open-fiche")) {
      const fiche = NS.data.getFiche(target.getAttribute("data-open-fiche"));
      if (fiche && NS.modal) NS.modal.open(fiche);
      return;
    }

    const id = target.getAttribute("data-remove-fiche");
    if (!window.confirm(NS.i18n.t("myfiches.deleteConfirm"))) return;
    if (NS.data.isSeed(id)) {
      NS.data.removeHistory(id);
    } else {
      NS.data.deleteFiche(id);
    }
    NS.toast(NS.i18n.t("toast.deleted"), "success");
    render();
  }

  function init() {
    const container = el("history-list");
    if (container) container.addEventListener("click", onClick);

    render();

    document.addEventListener("joudada:history", render);
    document.addEventListener("joudada:locale", render);
  }

  NS.ready(init);
})();

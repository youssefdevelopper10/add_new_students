/* ============================================================
   joudada-view.js — page joudada.html (lien direct / mes fiches)
   Le rendu de l'affiche est partagé via affiche.js.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  let currentFiche = null;

  function el(id) {
    return document.getElementById(id);
  }

  function updateFavoriteButton() {
    const button = el("btn-fav");
    if (!button || !currentFiche) return;

    const active = NS.data.isFavorite(currentFiche.id);
    button.classList.toggle("btn-accent", active);
    button.classList.toggle("btn-secondary", !active);
    button.innerHTML =
      NS.icons.star +
      "<span>" + NS.escapeHtml(NS.i18n.t(active ? "common.unfavorite" : "common.favorite")) + "</span>";
  }

  function renderNotFound() {
    const root = el("affiche-root");
    if (!root) return;
    root.innerHTML =
      '<div class="empty">' +
      NS.icons.file +
      "<p>" + NS.escapeHtml(NS.i18n.t("joudada.notFound")) + "</p>" +
      '<a class="btn btn-primary" href="index.html">' + NS.escapeHtml(NS.i18n.t("common.back")) + "</a>" +
      "</div>";
    const toolbar = el("joudada-toolbar");
    if (toolbar) toolbar.classList.add("hidden");
  }

  function render() {
    const root = el("affiche-root");
    if (!root) return;

    const id = NS.getParam("id");
    const fiche = NS.data.getFiche(id);

    if (!fiche) {
      renderNotFound();
      return;
    }

    currentFiche = fiche;
    root.innerHTML = NS.affiche.render(fiche);
    document.title = (fiche.content.meta.title || "Joudada") + " — Fiches.ma";
    updateFavoriteButton();

    if (NS.data.recordOpened) NS.data.recordOpened(fiche.id);

    if (NS.getParam("created") === "1") {
      NS.toast(NS.i18n.t("toast.generated"), "success");
    }
  }

  function bindToolbar() {
    const htmlBtn = el("btn-html");
    if (htmlBtn) {
      htmlBtn.addEventListener("click", function () {
        if (currentFiche) NS.exportHtml(currentFiche);
      });
    }

    const printBtn = el("btn-print");
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        NS.exportPdf();
      });
    }

    const wordBtn = el("btn-word");
    if (wordBtn) {
      wordBtn.addEventListener("click", function () {
        if (currentFiche) NS.exportWord(currentFiche);
      });
    }

    const favBtn = el("btn-fav");
    if (favBtn) {
      favBtn.addEventListener("click", function () {
        if (!currentFiche) return;
        const added = NS.data.toggleFavorite(currentFiche.id);
        NS.toast(NS.i18n.t(added ? "toast.favoriteAdded" : "toast.favoriteRemoved"), "success");
        updateFavoriteButton();
      });
    }
  }

  function init() {
    render();
    bindToolbar();

    document.addEventListener("joudada:locale", function () {
      updateFavoriteButton();
    });
    document.addEventListener("joudada:fiches-synced", render);
  }

  NS.ready(init);
})();

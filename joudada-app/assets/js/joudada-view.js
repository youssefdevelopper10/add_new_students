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
    button.classList.toggle("is-active", active);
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
    updateEditShareButtons();

    if (NS.data.recordOpened) NS.data.recordOpened(fiche.id);

    if (NS.getParam("created") === "1") {
      NS.toast(NS.i18n.t("toast.generated"), "success");
    }
  }

  function shareOverlay(url, slug) {
    const existing = document.getElementById("share-modal");
    if (existing) existing.remove();
    const overlay = document.createElement("div");
    overlay.id = "share-modal";
    overlay.className = "joudada-modal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML =
      '<div class="modal-bar">' +
      '<span class="modal-bar-title">' + NS.escapeHtml(NS.i18n.t("share.title")) + "</span>" +
      '<span class="spacer"></span>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="share-close" aria-label="Fermer">✕</button>' +
      "</div>" +
      '<div class="modal-body" style="display:flex;align-items:flex-start">' +
      '<div class="share-card">' +
      "<h3>" + NS.escapeHtml(NS.i18n.t("share.heading")) + "</h3>" +
      '<p class="small muted">' + NS.escapeHtml(NS.i18n.t("share.desc")) + "</p>" +
      '<img class="share-qr" alt="QR code" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(url) + '">' +
      '<div class="share-link-row"><input class="input" id="share-link-input" type="text" readonly value="' + NS.escapeHtml(url) + '">' +
      '<button class="btn btn-primary btn-sm" id="share-copy" type="button">' + NS.escapeHtml(NS.i18n.t("share.copy")) + "</button></div>" +
      '<div class="share-actions">' +
      '<button class="btn btn-danger btn-sm" id="share-revoke" type="button">' + NS.escapeHtml(NS.i18n.t("share.revoke")) + "</button>" +
      "</div>" +
      "</div></div>";
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
    const close = function () {
      overlay.remove();
      document.body.classList.remove("modal-open");
    };
    el("share-close").addEventListener("click", close);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    el("share-copy").addEventListener("click", function () {
      const input = el("share-link-input");
      const done = function () { NS.toast(NS.i18n.t("share.copied"), "success"); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () {
          input.select();
          try { document.execCommand("copy"); } catch (e) {}
          done();
        });
      } else {
        input.select();
        try { document.execCommand("copy"); } catch (e) {}
        done();
      }
    });
    el("share-revoke").addEventListener("click", async function () {
      try {
        const res = await fetch(NS.apiUrl("/api/fiches") + "/" + encodeURIComponent(slug), {
          method: "DELETE",
          credentials: "same-origin",
          headers: NS.authHeaders()
        });
        if (res.ok) {
          NS.toast(NS.i18n.t("share.revoked"), "success");
          close();
        } else {
          NS.toast(NS.i18n.t("share.error"), "error");
        }
      } catch (e) {
        NS.toast(NS.i18n.t("share.error"), "error");
      }
    });
  }

  async function onShare() {
    if (!currentFiche || NS.data.isSeed(currentFiche.id)) return;
    try {
      const res = await fetch(NS.apiUrl("/api/fiches") + "/" + encodeURIComponent(currentFiche.id) + "/share", {
        method: "POST",
        credentials: "same-origin",
        headers: NS.authHeaders({ "Content-Type": "application/json" }),
        body: "{}"
      });
      const data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.slug) {
        NS.toast((data && data.error) || NS.i18n.t("share.error"), "error");
        return;
      }
      const url = new URL("partage.html?t=" + encodeURIComponent(data.slug), window.location.href).href;
      shareOverlay(url, data.slug);
    } catch (err) {
      NS.toast(NS.i18n.t("share.error"), "error");
    }
  }

  function updateEditShareButtons() {
    const ownFiche = currentFiche && !NS.data.isSeed(currentFiche.id);
    const editBtn = el("btn-edit");
    const shareBtn = el("btn-share");
    if (editBtn) editBtn.classList.toggle("hidden", !ownFiche);
    if (shareBtn) shareBtn.classList.toggle("hidden", !ownFiche);
  }

  function bindToolbar() {
    const actions = el("joudada-actions");
    const actionsBtn = el("joudada-actions-btn");
    const actionsDrop = el("joudada-actions-dropdown");
    if (actions && actionsBtn && actionsDrop) {
      const closeActions = function () {
        actions.classList.remove("is-open");
        actionsBtn.setAttribute("aria-expanded", "false");
      };
      actionsBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        const willOpen = !actions.classList.contains("is-open");
        actions.classList.toggle("is-open", willOpen);
        actionsBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
      actionsDrop.addEventListener("click", function (event) {
        if (!event.target.closest) return;
        if (event.target.closest("button[role='menuitem']")) closeActions();
      });
      document.addEventListener("click", function (event) {
        if (!event.target.closest || !event.target.closest("#joudada-actions")) closeActions();
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeActions();
      });
    }

    const editBtn = el("btn-edit");
    if (editBtn) {
      editBtn.addEventListener("click", function () {
        if (currentFiche && !NS.data.isSeed(currentFiche.id)) {
          window.location.href = "editeur.html?id=" + encodeURIComponent(currentFiche.id);
        }
      });
    }
    const shareBtn = el("btn-share");
    if (shareBtn) shareBtn.addEventListener("click", onShare);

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

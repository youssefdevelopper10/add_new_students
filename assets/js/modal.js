/* ============================================================
   modal.js — modale plein écran (100vw x 100vh) pour afficher
   une joudada sans quitter la page. RTL automatique via affiche.js.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  let currentFiche = null;
  let lastFocus = null;
  let baseTitle = "";
  let bound = false;

  function el(id) {
    return document.getElementById(id);
  }

  function modalEl() {
    return el("joudada-modal");
  }

  function isOpen() {
    const modal = modalEl();
    return !!modal && modal.hidden === false;
  }

  function providerText(provider) {
    if (provider === "deepseek" || provider === "ai") return NS.i18n.t("source.ai");
    if (provider === "template" || provider === "local") return NS.i18n.t("source.local");
    return "";
  }

  function open(fiche, options) {
    if (!fiche || !fiche.content) return;
    ensureBound();

    const modal = modalEl();
    const body = el("modal-body");
    if (!modal || !body) return;

    if (!isOpen()) {
      lastFocus = document.activeElement;
      baseTitle = document.title;
    }

    currentFiche = fiche;
    body.innerHTML = NS.affiche.render(fiche);
    body.scrollTop = 0;

    const source = el("modal-source");
    if (source) {
      const provider = (options && options.provider) || fiche.provider || "";
      const label = providerText(provider);
      source.textContent = label;
      source.classList.toggle("hidden", !label);
      source.classList.toggle("badge-accent", provider === "deepseek" || provider === "ai");
      source.classList.toggle("badge-muted", !!label && provider !== "deepseek" && provider !== "ai");
    }

    modal.hidden = false;
    document.body.classList.add("modal-open");

    const title = (fiche.content.meta && fiche.content.meta.title) || "";
    if (title) document.title = title + " — Fiches.ma";

    /* Mémorise l'ouverture pour "Mes fiches générées". */
    if (NS.data && NS.data.recordOpened) NS.data.recordOpened(fiche.id);
    document.dispatchEvent(new CustomEvent("joudada:history"));

    const closeBtn = el("modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    const modal = modalEl();
    if (!modal || modal.hidden) return;

    modal.hidden = true;
    document.body.classList.remove("modal-open");

    const body = el("modal-body");
    if (body) body.innerHTML = "";

    currentFiche = null;
    if (baseTitle) document.title = baseTitle;
    if (lastFocus && typeof lastFocus.focus === "function") {
      try {
        lastFocus.focus();
      } catch (e) {}
    }
    lastFocus = null;
  }

  function bind() {
    const modal = modalEl();
    if (!modal || bound) return;
    bound = true;

    const closeBtn = el("modal-close");
    if (closeBtn) closeBtn.addEventListener("click", close);

    const htmlBtn = el("modal-html");
    if (htmlBtn) {
      htmlBtn.addEventListener("click", function () {
        if (currentFiche) NS.exportHtml(currentFiche);
      });
    }

    const pdfBtn = el("modal-pdf");
    if (pdfBtn) {
      pdfBtn.addEventListener("click", function () {
        if (currentFiche) NS.exportPdf();
      });
    }

    const wordBtn = el("modal-word");
    if (wordBtn) {
      wordBtn.addEventListener("click", function () {
        if (currentFiche) NS.exportWord(currentFiche);
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) {
        event.preventDefault();
        close();
      }
    });
  }

  function ensureBound() {
    if (!bound) bind();
  }

  NS.modal = {
    open: open,
    close: close,
    isOpen: isOpen,
    current: function () {
      return currentFiche;
    }
  };

  NS.ready(ensureBound);
})();

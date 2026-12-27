/* ============================================================
   partage.js — affichage public d'une fiche partagée (lecture seule)
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  let sharedFiche = null;

  function el(id) {
    return document.getElementById(id);
  }

  function init() {
    const slug = NS.getParam("t");
    const root = el("share-root");
    if (!root) return;

    if (!slug) {
      root.innerHTML = '<div class="empty"><p>Lien de partage invalide.</p><a class="btn btn-primary" href="index.html">Accueil</a></div>';
      return;
    }

    fetch(NS.apiUrl("/api/share/" + encodeURIComponent(slug)), { credentials: "same-origin" })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          return { ok: r.ok, data: data };
        });
      })
      .then(function (res) {
        if (!res.ok || !res.data || !res.data.fiche) {
          root.innerHTML = '<div class="empty"><p>Fiche introuvable ou partage désactivé.</p><a class="btn btn-primary" href="index.html">Accueil</a></div>';
          if (el("share-toolbar")) el("share-toolbar").classList.add("hidden");
          return;
        }
        sharedFiche = res.data.fiche;
        root.innerHTML = NS.affiche.render(sharedFiche);
        const title = (sharedFiche.content && sharedFiche.content.meta && sharedFiche.content.meta.title) || "Fiche";
        document.title = title + " — Fiches.ma";
      })
      .catch(function () {
        root.innerHTML = '<div class="empty"><p>Connexion au serveur impossible.</p></div>';
      });

    const wordBtn = el("share-word");
    if (wordBtn) wordBtn.addEventListener("click", function () {
      if (sharedFiche && NS.exportWord) NS.exportWord(sharedFiche);
    });
    const pdfBtn = el("share-pdf");
    if (pdfBtn) pdfBtn.addEventListener("click", function () {
      if (sharedFiche && NS.exportPdf) NS.exportPdf();
    });
  }

  NS.ready(init);
})();

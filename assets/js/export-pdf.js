/* ============================================================
   export-pdf.js — téléchargement PDF direct (html2pdf) avec repli
   sur l'impression A4 du navigateur.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  /* Bibliothèque embarquée localement (plus de dépendance CDN). */
  const LIB_URL = "assets/js/vendor/html2pdf.bundle.min.js?v=1";

  function safeName(value) {
    return String(value || "joudada")
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "_")
      .slice(0, 60);
  }

  function fallbackPrint() {
    window.print();
  }

  function runHtml2pdf(article, filename) {
    if (!window.html2pdf) {
      fallbackPrint();
      return;
    }
    try {
      if (NS.toast) NS.toast("Génération du PDF en cours...", "success");
      window
        .html2pdf()
        .set({
          margin: [8, 8, 10, 8],
          filename: filename,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            windowWidth: 1100
          },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy"] }
        })
        .from(article)
        .save()
        .catch(function () {
          fallbackPrint();
        });
    } catch (err) {
      fallbackPrint();
    }
  }

  NS.exportPdf = function () {
    const article = document.querySelector(".affiche");
    if (!article) {
      fallbackPrint();
      return;
    }
    const title = (article.querySelector(".affiche-title") || {}).textContent || "joudada";
    const filename = safeName(title) + ".pdf";
    if (window.html2pdf) {
      runHtml2pdf(article, filename);
      return;
    }
    const existing = document.querySelector('script[data-html2pdf="1"]');
    if (existing) {
      setTimeout(function () {
        if (window.html2pdf) runHtml2pdf(article, filename);
        else fallbackPrint();
      }, 1600);
      return;
    }
    const script = document.createElement("script");
    script.src = LIB_URL;
    script.async = true;
    script.setAttribute("data-html2pdf", "1");
    script.onload = function () {
      runHtml2pdf(article, filename);
    };
    script.onerror = function () {
      NS.toast && NS.toast("PDF direct indisponible : ouverture de l'impression.", "error");
      fallbackPrint();
    };
    document.head.appendChild(script);
  };
})();

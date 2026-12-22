/* ============================================================
   export-pdf.js — export PDF via l'impression A4 du navigateur
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  NS.exportPdf = function () {
    /* La feuille print.css masque l'interface et met l'affiche en A4. */
    window.print();
  };
})();

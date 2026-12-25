/* ============================================================
   export-pdf.js — téléchargement PDF direct (html2pdf) avec repli
   sur l'impression A4 du navigateur.
   Le rendu se fait sur une copie isolée à largeur fixe (A4) pour
   éviter tout décalage / rognage lié à la mise en page mobile ou
   à la barre latérale.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  /* Bibliothèque embarquée localement (plus de dépendance CDN). */
  const LIB_URL = "assets/js/vendor/html2pdf.bundle.min.js?v=1";
  let busy = false;

  function safeName(value) {
    return String(value || "joudada")
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "_")
      .slice(0, 60);
  }

  function fallbackPrint() {
    window.print();
  }

  function removeStage(stage) {
    if (stage && stage.parentNode) stage.parentNode.removeChild(stage);
    const style = document.querySelector('style[data-pdf-pagination="1"]');
    if (style) style.remove();
  }

  /* Pagination PDF : les phases et tableaux peuvent continuer sur la page
     suivante (remplit les pages) sans couper une ligne ni un titre de phase. */
  function addPaginationStyle() {
    const existing = document.querySelector('style[data-pdf-pagination="1"]');
    if (existing) existing.remove();
    const style = document.createElement("style");
    style.setAttribute("data-pdf-pagination", "1");
    style.textContent =
      ".pdf-export-clone{padding:16px !important;}" +
      ".pdf-export-clone .affiche-title{margin-bottom:14px !important;padding-bottom:10px !important;}" +
      ".pdf-export-clone .phase-block,.pdf-export-clone .step-table{" +
      "break-inside:auto !important;page-break-inside:auto !important;}" +
      ".pdf-export-clone .phase-title,.pdf-export-clone .step-table tr," +
      ".pdf-export-clone .fiche-meta-table tr{" +
      "break-inside:avoid !important;page-break-inside:avoid !important;}" +
      ".pdf-export-clone .fiche-meta-table td{padding:8px 10px !important;font-size:12.5px !important;}" +
      ".pdf-export-clone .phase-title{margin:14px 0 8px !important;padding:8px 12px !important;font-size:0.9rem !important;}" +
      ".pdf-export-clone .step-table th,.pdf-export-clone .step-table td{padding:8px 10px !important;font-size:12.5px !important;}" +
      ".pdf-export-clone .affiche-notes{margin-top:14px !important;padding:10px 12px !important;font-size:12px !important;}" +
      ".pdf-export-clone .affiche-footer{margin-top:14px !important;padding-top:10px !important;}";
    document.head.appendChild(style);
  }

  /* Arabe : html2canvas casse les liaisons des lettres quand un texte contient
     des espaces/retours ou letter-spacing. On isole chaque mot arabe dans un
     span inline-block pour que chaque mot soit rendu entier et bien lié. */
  const ARABIC_RE = /[\u0600-\u06FF]/;

  function wrapArabicWords(root) {
    const nodes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeValue && node.nodeValue.trim()) nodes.push(node);
    }
    nodes.forEach(function (node) {
      const text = node.nodeValue || "";
      if (!ARABIC_RE.test(text)) return;
      const parent = node.parentNode;
      if (!parent || parent.nodeName === "SCRIPT" || parent.nodeName === "STYLE") return;
      if (parent.closest && parent.closest(".pdf-word")) return;
      const parts = text.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(" "));
          return;
        }
        const span = document.createElement("span");
        span.className = "pdf-word";
        span.style.display = "inline-block";
        span.textContent = part;
        frag.appendChild(span);
      });
      parent.replaceChild(frag, node);
    });
  }

  function buildStage(article) {
    const stage = document.createElement("div");
    stage.className = "pdf-export-stage";
    stage.setAttribute("aria-hidden", "true");
    /* Largeur utile A4 : 210mm - marges 8mm x 2 = 194mm ≈ 733px à 96dpi.
       html2pdf place la copie dans un conteneur de cette largeur : la copie
       doit donc faire exactement 733px pour ne rien rogner à droite. */
    const pageWidth = 733;
    stage.style.cssText =
      "position:absolute;left:-10000px;top:0;width:" + pageWidth + "px;min-width:" + pageWidth + "px;" +
      "margin:0;padding:0;background:#ffffff;pointer-events:none;overflow:visible;";

    const clone = article.cloneNode(true);
    clone.removeAttribute("id");
    clone.classList.add("pdf-export-clone");
    clone.style.width = pageWidth + "px";
    clone.style.maxWidth = "none";
    clone.style.minWidth = "0";
    clone.style.margin = "0";
    clone.style.boxSizing = "border-box";
    clone.style.background = "#ffffff";
    clone.style.boxShadow = "none";
    clone.style.borderRadius = "0";
    clone.style.border = "0";
    clone.style.padding = "20px";
    clone.style.overflow = "visible";

    const isArabic = clone.getAttribute("lang") === "ar" || clone.getAttribute("dir") === "rtl";
    if (isArabic) {
      clone.classList.add("pdf-export-arabic");
      const all = [clone].concat(Array.prototype.slice.call(clone.querySelectorAll("*")));
      all.forEach(function (el) {
        /* html2canvas découpe les lettres si letter-spacing ou break-word est actif. */
        el.style.setProperty("overflow-wrap", "normal", "important");
        el.style.setProperty("word-wrap", "normal", "important");
        el.style.setProperty("word-break", "normal", "important");
        el.style.setProperty("letter-spacing", "0px", "important");
      });
      wrapArabicWords(clone);
    }

    stage.appendChild(clone);
    document.body.appendChild(stage);
    return { stage: stage, clone: clone };
  }

  function runHtml2pdf(article, filename) {
    if (!window.html2pdf) {
      fallbackPrint();
      return;
    }
    if (busy) return;
    busy = true;

    let stage = null;
    try {
      if (NS.toast) NS.toast("Génération du PDF en cours...", "success");
      const built = buildStage(article);
      stage = built.stage;
      const clone = built.clone;
      addPaginationStyle();
      /* Évite une dernière page contenant seulement le pied de page. */
      try {
        const pageH = 733 * (279 / 194);
        const h = clone.getBoundingClientRect().height;
        if (h > pageH * 1.02) {
          const rem = h % pageH;
          const footer = clone.querySelector(".affiche-footer");
          if (footer && rem > 0 && rem < 90) footer.style.display = "none";
        }
      } catch (e) {}

      window
        .html2pdf()
        .set({
          margin: [8, 8, 10, 8],
          filename: filename,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff"
          },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy"], avoid: [".phase-title", ".step-table tr", ".fiche-meta-table tr"] }
        })
        .from(clone)
        .outputPdf("blob")
        .then(function (blob) {
          removeStage(stage);
          busy = false;
          if (blob && NS.deliverFile) NS.deliverFile(blob, filename, "application/pdf");
          else fallbackPrint();
        })
        .catch(function () {
          removeStage(stage);
          busy = false;
          fallbackPrint();
        });
    } catch (err) {
      removeStage(stage);
      busy = false;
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

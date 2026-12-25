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
      ".pdf-export-clone{padding:0 !important;}" +
      ".pdf-page{width:733px;height:1055px;box-sizing:border-box;padding:16px 16px 18px 16px;" +
      "overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#fff;}" +
      ".pdf-page > *{margin-top:0 !important;margin-bottom:0 !important;flex-shrink:0;}" +
      ".pdf-export-clone .affiche-title{margin:0 !important;padding-bottom:10px !important;}" +
      ".pdf-page .phase-title{margin:0 0 6px !important;}" +
      ".pdf-page .step-table{margin-bottom:0 !important;}" +
      ".pdf-page .fiche-meta-table{margin:0 !important;}" +
      ".pdf-page .affiche-notes{margin:0 !important;}" +
      ".pdf-page .affiche-footer{margin:0 !important;}" +
      ".pdf-export-clone .fiche-meta-table td{padding:8px 10px !important;font-size:12.5px !important;}" +
      ".pdf-page .phase-title{padding:8px 12px !important;font-size:0.9rem !important;}" +
      ".pdf-export-clone .step-table th,.pdf-export-clone .step-table td{padding:8px 10px !important;font-size:12.5px !important;}" +
      ".pdf-export-clone .affiche-notes{margin-top:14px !important;padding:10px 12px !important;font-size:12px !important;}" +
      ".pdf-export-clone .affiche-footer{padding-top:10px !important;}";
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

  /* Découpe le clone en pages A4 : chaque tableau/phase reste entier sur une page,
     et les tableaux sont légèrement agrandis (padding des lignes) pour remplir
     l'espace disponible sans jamais couper un tableau. */
  function paginateClone(clone) {
    const PAGE_H = 1055;
    const PAD_TOP = 16;
    const PAD_BOTTOM = 18;
    const CONTENT_H = PAGE_H - PAD_TOP - PAD_BOTTOM - 2;
    const GAP = 10;
    const children = Array.prototype.slice.call(clone.children).filter(function (el) {
      return el.nodeType === 1 && el.tagName !== "STYLE";
    });
    if (!children.length) return false;

    clone.classList.add("pdf-page");
    clone.style.height = "auto";
    clone.style.setProperty("padding", PAD_TOP + "px 16px " + PAD_BOTTOM + "px", "important");
    const blocks = children.map(function (el) {
      return { el: el, h: Math.max(1, el.getBoundingClientRect().height) };
    });
    clone.classList.remove("pdf-page");
    clone.style.height = "";
    clone.style.setProperty("padding", "0", "important");

    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].h > CONTENT_H) return false;
    }

    const pages = [];
    let cur = [];
    let used = 0;
    blocks.forEach(function (block) {
      const isFooter = block.el.classList.contains("affiche-footer");
      const add = cur.length ? GAP + block.h : block.h;
      if (used + add <= CONTENT_H) {
        cur.push(block);
        used += add;
        return;
      }
      if (isFooter) return; // pas de page avec seulement le pied de page
      if (cur.length) {
        pages.push({ blocks: cur, used: used });
        cur = [];
        used = 0;
      }
      cur.push(block);
      used = block.h;
    });
    if (cur.length) pages.push({ blocks: cur, used: used });
    if (!pages.length) return false;

    const frag = document.createDocumentFragment();
    pages.forEach(function (pageData) {
      const page = document.createElement("div");
      page.className = "pdf-page";
      page.style.gap = GAP + "px";
      pageData.blocks.forEach(function (b) {
        page.appendChild(b.el);
      });
      const leftover = CONTENT_H - pageData.used;
      const rows = page.querySelectorAll(".fiche-meta-table tr, .step-table tr");
      if (rows.length && leftover > 4) {
        const extra = Math.max(0, Math.min(12, Math.floor((leftover - 4) / (rows.length * 2))));
        if (extra > 0) {
          Array.prototype.forEach.call(rows, function (tr) {
            Array.prototype.forEach.call(tr.children, function (cell) {
              const cs = window.getComputedStyle(cell);
              const pt = parseFloat(cs.paddingTop) || 0;
              const pb = parseFloat(cs.paddingBottom) || 0;
              cell.style.setProperty("padding-top", (pt + extra) + "px", "important");
              cell.style.setProperty("padding-bottom", (pb + extra) + "px", "important");
            });
          });
        }
      }
      frag.appendChild(page);
    });
    clone.appendChild(frag);
    return true;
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
      const paginated = paginateClone(clone);
      if (!paginated) {
        clone.style.setProperty("padding", "16px", "important");
      }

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

/* ============================================================
   export-html.js — téléchargement 1 clic d'un fichier .html autonome
   (CSS inline, RTL inclus) via Blob + URL.createObjectURL.
   Aucune boîte d'impression, aucun onglet externe.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  function safeName(value) {
    return String(value || "joudada")
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "_")
      .slice(0, 60);
  }

  const STANDALONE_CSS = [
    "*,*::before,*::after{box-sizing:border-box;}",
    "body{margin:0;padding:24px 12px;background:#f6f7fb;color:#222;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;line-height:1.65;}",
    ".affiche{--doc-accent:#6A3D9A;--doc-accent-strong:#4c2c6f;--doc-accent-soft:#f3eefb;--doc-accent-softer:#faf8fd;--doc-accent-border:#e2d4ef;--doc-accent-contrast:#fff;width:100%;max-width:960px;margin:0 auto;background:#fff;border:1px solid var(--doc-accent-border);border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,.06);padding:26px;}",
    ".affiche[lang='ar']{line-height:1.85;}",
    ".affiche-title{position:relative;margin:0 0 16px;padding-bottom:12px;font-size:24px;color:#222;word-wrap:break-word;overflow-wrap:break-word;}",
    ".affiche-title::after{content:'';position:absolute;inset-inline-start:0;bottom:0;width:64px;height:4px;border-radius:999px;background:linear-gradient(90deg,var(--doc-accent),var(--doc-accent-border));}",
    ".fiche-meta-table{width:100%;table-layout:fixed;border-collapse:collapse;margin:12px 0 18px;}",
    ".fiche-meta-table td{border:1px solid var(--doc-accent-border);padding:9px 12px;font-size:14px;vertical-align:top;word-wrap:break-word;overflow-wrap:break-word;}",
    ".fiche-meta-table td.lbl{background:var(--doc-accent-soft);font-weight:700;color:var(--doc-accent-strong);width:20%;}",
    ".objectifs-list{margin:0;padding-inline-start:1.25em;}",
    ".objectifs-list li{margin-bottom:2px;}",
    ".phase-block{break-inside:avoid;page-break-inside:avoid;}",
    ".phase-title{margin:18px 0 8px;padding:8px 12px;background:var(--doc-accent-soft);border-left:4px solid var(--doc-accent);border-radius:6px;font-weight:700;color:var(--doc-accent-strong);font-size:15px;word-wrap:break-word;overflow-wrap:break-word;}",
    ".affiche[dir='rtl'] .phase-title{border-left:0;border-right:4px solid var(--doc-accent);}",
    ".step-table{width:100%;table-layout:fixed;border-collapse:collapse;margin-bottom:14px;}",
    ".step-table th,.step-table td{border:1px solid var(--doc-accent-border);padding:9px 12px;font-size:14px;vertical-align:top;line-height:1.45;text-align:start;word-wrap:break-word;overflow-wrap:break-word;}",
    ".step-table th{background:var(--doc-accent-soft);color:var(--doc-accent-strong);}",
    ".step-table .step-col{width:20%;font-weight:700;}",
    ".affiche[dir='rtl'] .fiche-meta-table td,.affiche[dir='rtl'] .step-table th,.affiche[dir='rtl'] .step-table td{text-align:right;}",
    ".affiche-notes{margin-top:18px;padding:10px 14px;background:var(--doc-accent-softer);border-left:3px solid var(--doc-accent);border-radius:10px;color:#555;font-size:13px;}",
    ".affiche[dir='rtl'] .affiche-notes{border-left:0;border-right:3px solid var(--doc-accent);}",
    ".affiche-notes strong{color:var(--doc-accent-strong);}",
    ".affiche-usage{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-top:16px;padding:10px 14px;background:var(--doc-accent-softer);border:1px dashed var(--doc-accent-border);border-radius:10px;color:#666;font-size:12px;}",
    ".affiche-usage-head{display:inline-flex;align-items:center;gap:6px;color:var(--doc-accent-strong);font-weight:700;white-space:nowrap;}",
    ".affiche-usage-head i{width:8px;height:8px;border-radius:50%;background:#2fb37a;}",
    ".usage-chips{display:flex;flex-wrap:wrap;gap:6px;min-width:0;}",
    ".usage-chip{display:inline-flex;align-items:baseline;gap:4px;padding:3px 8px;background:#fff;border:1px solid var(--doc-accent-border);border-radius:999px;white-space:nowrap;}",
    ".usage-chip b{color:var(--doc-accent-strong);}",
    ".affiche-footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:24px;padding-top:12px;border-top:1px solid var(--doc-accent-border);color:#777;font-size:12px;}",
    /* Design moderne */
    ".affiche--modern{border-radius:22px;}",
    ".affiche--modern .affiche-title{padding:16px 18px;border-radius:14px;background:linear-gradient(135deg,var(--doc-accent),var(--doc-accent-strong));color:var(--doc-accent-contrast);}",
    ".affiche--modern .affiche-title::after{display:none;}",
    ".affiche--modern .fiche-meta-table td.lbl{background:var(--doc-accent);color:var(--doc-accent-contrast);}",
    ".affiche--modern .phase-title{border-left:0;border-radius:12px;padding:11px 16px;background:var(--doc-accent);color:var(--doc-accent-contrast);}",
    ".affiche[dir='rtl'].affiche--modern .phase-title{border-right:0;}",
    ".affiche--modern .affiche-notes{border:1px solid var(--doc-accent-border);border-left:4px solid var(--doc-accent);}",
    ".affiche[dir='rtl'].affiche--modern .affiche-notes{border-left:1px solid var(--doc-accent-border);border-right:4px solid var(--doc-accent);}",
    /* Design minimal */
    ".affiche--minimal{border-radius:10px;box-shadow:0 10px 30px -24px rgba(27,21,37,.25);}",
    ".affiche--minimal .affiche-title{padding-bottom:10px;font-size:22px;}",
    ".affiche--minimal .affiche-title::after{width:38px;height:2px;background:var(--doc-accent);}",
    ".affiche--minimal .fiche-meta-table{border-top:1px solid var(--doc-accent-border);border-bottom:1px solid var(--doc-accent-border);}",
    ".affiche--minimal .fiche-meta-table td{border-left:0;border-right:0;padding:8px 10px;}",
    ".affiche--minimal .fiche-meta-table td.lbl{background:transparent;color:var(--doc-accent-strong);font-size:11px;letter-spacing:.04em;text-transform:uppercase;}",
    ".affiche--minimal .phase-title{padding:6px 2px;background:transparent;border:0;border-bottom:2px solid var(--doc-accent);border-radius:0;font-size:14px;color:var(--doc-accent-strong);}",
    ".affiche--minimal .step-table th{background:transparent;border-bottom:1px solid var(--doc-accent-border);}",
    ".affiche--minimal .step-table td{border-left:0;border-right:0;border-bottom:1px solid #f0f0f6;}",
    ".affiche--minimal .affiche-notes{padding:4px 12px;background:transparent;border-left:2px solid var(--doc-accent);border-radius:0;}",
    ".affiche[dir='rtl'].affiche--minimal .affiche-notes{border-left:0;border-right:2px solid var(--doc-accent);}",
    /* Design prestigieux */
    ".affiche--royal{padding:34px;border:2px solid var(--doc-accent);border-radius:8px;outline:1px solid var(--doc-accent-border);outline-offset:-8px;box-shadow:0 18px 50px -28px rgba(27,21,37,.35);}",
    ".affiche--royal .affiche-title{padding:0 18px 16px;text-align:center;font-family:Georgia,'Times New Roman',serif;}",
    ".affiche--royal .affiche-title::after{inset-inline-start:50%;width:96px;height:3px;border-radius:0;transform:translateX(-50%);background:linear-gradient(90deg,transparent,var(--doc-accent),transparent);}",
    ".affiche--royal .phase-title{margin-top:20px;padding:8px 14px;background:var(--doc-accent-soft);border:0;border-top:1px solid var(--doc-accent);border-bottom:1px solid var(--doc-accent);border-radius:0;text-align:center;font-size:14px;}",
    ".affiche--royal .step-table th{background:var(--doc-accent-softer);}",
    ".affiche--royal .affiche-notes{border:1px solid var(--doc-accent-border);border-left:4px solid var(--doc-accent);}",
    ".affiche[dir='rtl'].affiche--royal .affiche-notes{border-left:1px solid var(--doc-accent-border);border-right:4px solid var(--doc-accent);}",
    "@media (max-width:640px){body{padding:12px 8px;}.affiche{padding:14px;border-radius:10px;}.affiche--royal{padding:20px 14px;}.affiche-title{font-size:19px;}.affiche--modern .affiche-title{padding:12px 14px;}.fiche-meta-table td,.step-table th,.step-table td{padding:7px 8px;font-size:12.5px;}.fiche-meta-table td.lbl{width:28%;}.step-table .step-col{width:26%;}}",
    "@media print{@page{size:A4 portrait;margin:12mm;}body{background:#fff;padding:0;}.affiche{box-shadow:none;border-radius:0;padding:0;max-width:none;}.affiche--royal{padding:16px;outline:none;}.affiche-usage{display:none!important;}.phase-block,.step-table tr{break-inside:avoid;page-break-inside:avoid;}.affiche--modern .affiche-title,.affiche--modern .fiche-meta-table td.lbl,.affiche--modern .phase-title{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}"
  ].join("\n");

  function buildStandaloneHtml(fiche) {
    const c = fiche.content || {};
    const m = c.meta || {};
    const lang = NS.affiche.langOf(c);
    const dir = NS.i18n.dir(lang);
    const esc = NS.escapeHtml;
    const affiche = NS.affiche.render(fiche);

    return (
      "<!DOCTYPE html>\n" +
      '<html lang="' + lang + '" dir="' + dir + '">\n' +
      "<head>\n" +
      '<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      "<title>" + esc(m.title || "Joudada") + " — Fiches.ma</title>\n" +
      "<style>\n" + STANDALONE_CSS + "\n</style>\n" +
      "</head>\n" +
      "<body>\n" + affiche + "\n</body>\n" +
      "</html>\n"
    );
  }

  function exportHtml(fiche) {
    if (!fiche || !fiche.content) return null;

    const html = buildStandaloneHtml(fiche);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const filename = safeName((fiche.content.meta || {}).title) + ".html";

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);

    if (NS.toast) NS.toast(NS.i18n.t("toast.downloaded"), "success");
    return filename;
  }

  NS.buildStandaloneHtml = buildStandaloneHtml;
  NS.exportHtml = exportHtml;
})();

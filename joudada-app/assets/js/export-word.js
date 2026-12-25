/* ============================================================
   export-word.js — export .doc compatible Word (RTL inclus)
   Reprend la mise en page du document de référence :
   tableau méta + phases avec Étapes / Professeur / Apprenant.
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

  function listText(value) {
    if (Array.isArray(value)) return value.join(", ");
    return value == null ? "" : String(value);
  }

  function contentPhases(c, lang) {
    if (Array.isArray(c.phases) && c.phases.length) return c.phases;

    if (Array.isArray(c.deroulement) && c.deroulement.length) {
      return c.deroulement.map(function (p) {
        const label = NS.i18n.t("phases." + p.phase, null, lang);
        return {
          titre: label + " (" + p.duree + " " + NS.i18n.t("common.minutes", null, lang) + ")",
          etapes: [
            {
              nom: label,
              prof: p.role_enseignant || "",
              eleve: p.activite_apprenant || ""
            }
          ]
        };
      });
    }

    return [];
  }

  NS.exportWord = function (fiche) {
    const c = fiche.content;
    const m = c.meta;
    const lang = m.language || "ar";
    const dir = NS.i18n.dir(lang);
    const esc = NS.escapeHtml;
    const tr = function (key) {
      return NS.i18n.t(key, null, lang);
    };

    const subject = tr("subjects." + m.subject);
    const level = tr("levels." + m.level);
    const duration = m.duration_min + " " + tr("common.minutes");
    const unit = NS.localizeUnit ? NS.localizeUnit(m.unit || "—", lang) || "—" : m.unit || "—";
    const lecon = c.lecon || m.title;
    const materiel = listText(c.materiel) || "—";

    let objectifsHtml = "—";
    if (Array.isArray(c.objectifs) && c.objectifs.length) {
      objectifsHtml =
        "<ol>" +
        c.objectifs.map(function (item) {
          return "<li>" + esc(item) + "</li>";
        }).join("") +
        "</ol>";
    } else if (typeof c.objectifs === "string" && c.objectifs.trim()) {
      objectifsHtml = esc(c.objectifs);
    }

    const phases = contentPhases(c, lang);
    const phasesHtml = phases
      .map(function (phase) {
        const etapes = Array.isArray(phase.etapes) ? phase.etapes : [];
        const rows = etapes
          .map(function (step) {
            return (
              "<tr>" +
              '<td class="step-col">' + esc(step.nom || "") + "</td>" +
              "<td>" + esc(step.prof || "") + "</td>" +
              "<td>" + esc(step.eleve || "") + "</td>" +
              "</tr>"
            );
          })
          .join("");

        return (
          '<div class="phase-title">' + esc(phase.titre || "") + "</div>" +
          '<table class="steps"><thead><tr>' +
          '<th class="step-col">' + esc(tr("joudada.steps")) + "</th>" +
          "<th>" + esc(tr("joudada.teacherActivities")) + "</th>" +
          "<th>" + esc(tr("joudada.learnerActivities")) + "</th>" +
          "</tr></thead><tbody>" + rows + "</tbody></table>"
        );
      })
      .join("");

    const notesHtml =
      c.notes && String(c.notes).trim()
        ? "<p><strong>" + esc(tr("joudada.notes")) + " :</strong> " + esc(c.notes) + "</p>"
        : "";

    const st =
      NS.affiche && NS.affiche.resolveStyle
        ? NS.affiche.resolveStyle(fiche)
        : {
            design: "classic",
            accent: "#6A3D9A",
            strong: "#4c2c6f",
            soft: "#F3EEFA",
            softer: "#FAF8FD",
            border: "#E2D4EF",
            contrast: "#ffffff"
          };
    const accent = st.accent;
    const strong = st.strong;
    const soft = st.soft;
    const softer = st.softer;
    const border = st.border;
    const contrast = st.contrast;
    const design = st.design;
    const accentSide = dir === "rtl" ? "border-right" : "border-left";
    const logicalSide = dir === "rtl" ? "right" : "left";

    let designCss = "";
    if (design === "modern") {
      designCss =
        "h1{padding:9pt 11pt;background:" + accent + ";color:" + contrast + ";border-radius:6pt;}" +
        "table.meta td.lbl{background:" + accent + ";color:" + contrast + ";}" +
        ".phase-title{background:" + accent + ";color:" + contrast + ";border:0;}" +
        ".affiche-notes{border:1pt solid " + border + ";border-" + logicalSide + ":4pt solid " + accent + ";}";
    } else if (design === "minimal") {
      designCss =
        "h1{border-bottom:2pt solid " + accent + ";padding-bottom:5pt;}" +
        "table.meta td.lbl{background:transparent;color:" + strong + ";}" +
        ".phase-title{padding:4pt 0;background:transparent;border:0;border-bottom:2pt solid " + accent + ";color:" + strong + ";}" +
        "table.steps th{background:transparent;color:" + strong + ";}" +
        ".affiche-notes{background:transparent;border:0;border-" + logicalSide + ":2pt solid " + accent + ";}";
    } else if (design === "royal") {
      designCss =
        "h1{text-align:center;font-family:Georgia,'Times New Roman',serif;border-bottom:1.5pt solid " + accent + ";padding-bottom:6pt;}" +
        ".phase-title{text-align:center;background:" + soft + ";border:0;border-top:1pt solid " + accent + ";border-bottom:1pt solid " + accent + ";}" +
        "table.steps th{background:" + softer + ";}";
    }

    const styles =
      "@page{size:A4 portrait;margin:1.5cm;}" +
      "body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;font-size:11pt;color:#222;line-height:1.5;margin:0;}" +
      "h1{font-size:20pt;margin:0 0 14pt;color:#222;}" +
      ".brand{font-size:9pt;color:" + accent + ";font-weight:bold;letter-spacing:1px;}" +
      ".brand small{color:#7a6f88;font-weight:normal;letter-spacing:0;}" +
      "table.meta{width:100%;border-collapse:collapse;margin:12pt 0 18pt;table-layout:fixed;}" +
      "table.meta td{border:1px solid " + border + ";padding:6pt 8pt;font-size:10pt;vertical-align:top;word-wrap:break-word;}" +
      "table.meta td.lbl{background:" + soft + ";font-weight:bold;color:" + strong + ";width:20%;}" +
      ".phase-title{margin:16pt 0 6pt;padding:6pt 9pt;background:" + soft + ";" + accentSide + ":4pt solid " + accent + ";border-radius:4pt;font-weight:bold;color:" + strong + ";font-size:11pt;}" +
      "table.steps{width:100%;border-collapse:collapse;margin-bottom:12pt;table-layout:fixed;}" +
      "table.steps th,table.steps td{border:1px solid " + border + ";padding:6pt 8pt;font-size:9.5pt;vertical-align:top;text-align:start;word-wrap:break-word;}" +
      "table.steps th{background:" + soft + ";color:" + strong + ";}" +
      ".step-col{width:20%;font-weight:bold;}" +
      "ol{margin:0;padding-inline-start:16pt;}" +
      "li{margin-bottom:2pt;}" +
      ".foot{margin-top:16pt;border-top:1px solid " + border + ";padding-top:5pt;font-size:8pt;color:#777;}" +
      designCss;

    const bodyHtml =
      '<div class="brand">Fiches.ma <small>— ' + esc(tr("brand.parent")) + "</small></div>" +
      "<h1>" + esc(tr("joudada.ficheTitle")) + " : " + esc(m.title) + "</h1>" +
      '<table class="meta"><tbody>' +
      "<tr>" +
      '<td class="lbl">' + esc(tr("joudada.domaine")) + "</td><td>" + esc(subject) + "</td>" +
      '<td class="lbl">' + esc(tr("filters.level")) + "</td><td>" + esc(level) + "</td>" +
      "</tr>" +
      "<tr>" +
      '<td class="lbl">' + esc(tr("generator.unit")) + "</td><td>" + esc(unit) + "</td>" +
      '<td class="lbl">' + esc(tr("joudada.duree")) + "</td><td>" + esc(duration) + "</td>" +
      "</tr>" +
      "<tr>" +
      '<td class="lbl">' + esc(tr("joudada.lecon")) + "</td><td>" + esc(lecon) + "</td>" +
      '<td class="lbl">' + esc(tr("joudada.materiel")) + "</td><td>" + esc(materiel) + "</td>" +
      "</tr>" +
      "<tr>" +
      '<td class="lbl">' + esc(tr("joudada.objectifs")) + "</td>" +
      '<td colspan="3">' + objectifsHtml + "</td>" +
      "</tr>" +
      "</tbody></table>" +
      phasesHtml +
      notesHtml +
      '<div class="foot">' + esc(tr("joudada.generatedBy")) + "</div>";

    const framedHtml =
      design === "royal"
        ? '<div style="border:2pt solid ' + accent + ';padding:14pt;">' + bodyHtml + "</div>"
        : bodyHtml;

    const html =
      '<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
      'xmlns:w="urn:schemas-microsoft-com:office:word" ' +
      'xmlns="http://www.w3.org/TR/REC-html40" dir="' + dir + '" lang="' + lang + '">' +
      "<head><meta charset=\"utf-8\"><title>" + esc(m.title) + "</title>" +
      "<style>" + styles + "</style></head>" +
      '<body dir="' + dir + '">' +
      framedHtml +
      "</body></html>";

    const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
    const filename = safeName(m.title) + ".doc";
    if (NS.deliverFile) {
      NS.deliverFile(blob, filename, "application/msword");
    } else {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 30000);
    }
  };
})();

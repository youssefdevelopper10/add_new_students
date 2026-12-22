/* ============================================================
   affiche.js — rendu partagé d'une joudada (page + modale + export)
   Format : tableau méta (Domaine, Niveau, Unité, Durée, Leçon,
   Matériel, Objectifs) puis phases avec tableau
   Étapes / Activités du Professeur / Activités de l'Apprenant.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  /* ---------- Designs & couleurs de la fiche ---------- */
  const DESIGNS = ["classic", "modern", "minimal", "royal"];
  const DEFAULT_COLOR = "#6A3D9A";

  function safeColor(value) {
    const s = String(value || "").trim();
    return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : DEFAULT_COLOR;
  }

  function hexToRgb(hex) {
    const h = safeColor(hex).slice(1);
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function rgbToHex(r, g, b) {
    return (
      "#" +
      [r, g, b]
        .map(function (v) {
          const n = Math.max(0, Math.min(255, Math.round(v)));
          return (n < 16 ? "0" : "") + n.toString(16);
        })
        .join("")
    );
  }

  function mix(color, target, ratio) {
    const rgb = hexToRgb(color);
    return rgbToHex(
      rgb[0] + (target[0] - rgb[0]) * ratio,
      rgb[1] + (target[1] - rgb[1]) * ratio,
      rgb[2] + (target[2] - rgb[2]) * ratio
    );
  }

  function resolveStyle(fiche) {
    const f = fiche || {};
    const design = DESIGNS.indexOf(f.design) >= 0 ? f.design : "classic";
    const accent = safeColor(f.color);
    const rgb = hexToRgb(accent);
    const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    const palette = {
      accent: accent,
      strong: mix(accent, [0, 0, 0], 0.3),
      soft: mix(accent, [255, 255, 255], 0.9),
      softer: mix(accent, [255, 255, 255], 0.96),
      border: mix(accent, [255, 255, 255], 0.78),
      contrast: luminance > 0.68 ? "#1b1525" : "#ffffff"
    };
    const cssVars =
      "--doc-accent:" + palette.accent + ";" +
      "--doc-accent-strong:" + palette.strong + ";" +
      "--doc-accent-soft:" + palette.soft + ";" +
      "--doc-accent-softer:" + palette.softer + ";" +
      "--doc-accent-border:" + palette.border + ";" +
      "--doc-accent-contrast:" + palette.contrast + ";";
    return Object.assign({ design: design, cssVars: cssVars }, palette);
  }

  function listText(value) {
    if (Array.isArray(value)) return value.join(", ");
    return value == null ? "" : String(value);
  }

  function contentPhases(c, lang) {
    if (Array.isArray(c.phases) && c.phases.length) return c.phases;

    /* Compatibilité avec les anciennes fiches (déroulement). */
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

  /* Langue d'affichage : script arabe détecté -> RTL, sinon meta.language. */
  function langOf(content) {
    const c = content || {};
    const meta = c.meta || {};
    const fallbackLang = meta.language || "fr";
    const phases = contentPhases(c, fallbackLang);
    const text = [
      meta.title,
      c.lecon,
      listText(c.objectifs),
      listText(c.materiel),
      c.notes,
      phases
        .map(function (phase) {
          return [phase.titre]
            .concat(
              (phase.etapes || []).map(function (step) {
                return [step.nom, step.prof, step.eleve].join(" ");
              })
            )
            .join(" ");
        })
        .join(" ")
    ].join(" ");

    if (NS.ARABIC_RE && NS.ARABIC_RE.test(text)) return "ar";
    return ["ar", "fr", "en", "es"].indexOf(fallbackLang) >= 0 ? fallbackLang : "fr";
  }

  function formatNumber(value) {
    return String(Math.max(0, Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }

  /* Encart technique : usage de l'API DeepSeek pour cette fiche. */
  function usageHtml(usage, tr, esc) {
    if (!usage || typeof usage !== "object") return "";
    const prompt = Number(usage.prompt_tokens) || 0;
    const completion = Number(usage.completion_tokens) || 0;
    const total = Number(usage.total_tokens) || prompt + completion;
    if (!total && !prompt && !completion) return "";

    const chip = function (label, value) {
      return (
        '<span class="usage-chip"><b>' + esc(label) + "</b> " + esc(value) + "</span>"
      );
    };
    const chips = [];
    if (usage.model) chips.push(chip(tr("usage.model"), String(usage.model)));
    chips.push(chip(tr("usage.prompt"), formatNumber(prompt)));
    chips.push(chip(tr("usage.completion"), formatNumber(completion)));
    chips.push(chip(tr("usage.total"), formatNumber(total)));
    if (Number(usage.cached_tokens) > 0) {
      chips.push(chip(tr("usage.cached"), formatNumber(usage.cached_tokens)));
    }
    if (Number(usage.reasoning_tokens) > 0) {
      chips.push(chip(tr("usage.reasoning"), formatNumber(usage.reasoning_tokens)));
    }
    if (Number(usage.duration_ms) > 0) {
      chips.push(chip(tr("usage.duration"), (Number(usage.duration_ms) / 1000).toFixed(2) + " s"));
    }

    return (
      '<div class="affiche-usage">' +
      '<span class="affiche-usage-head"><i></i>' + esc(tr("usage.title")) + "</span>" +
      '<span class="usage-chips">' + chips.join("") + "</span>" +
      "</div>"
    );
  }

  function renderAffiche(fiche) {
    const c = fiche.content || {};
    const m = c.meta || {};
    const lang = langOf(c);
    const dir = NS.i18n.dir(lang);
    const esc = NS.escapeHtml;
    const tr = function (key) {
      return NS.i18n.t(key, null, lang);
    };

    const style = resolveStyle(fiche);
    const subject = tr("subjects." + m.subject);
    const level = tr("levels." + m.level);
    const duration = m.duration_min + " " + tr("common.minutes");
    const unit = m.unit || "—";
    const lecon = c.lecon || m.title || "";
    const materiel = listText(c.materiel) || "—";

    let objectifsHtml = "—";
    if (Array.isArray(c.objectifs) && c.objectifs.length) {
      objectifsHtml =
        '<ol class="objectifs-list">' +
        c.objectifs
          .map(function (item) {
            return "<li>" + esc(item) + "</li>";
          })
          .join("") +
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
          '<div class="phase-block">' +
          '<div class="phase-title">' + esc(phase.titre || "") + "</div>" +
          '<table class="step-table">' +
          "<thead><tr>" +
          '<th class="step-col">' + esc(tr("joudada.steps")) + "</th>" +
          "<th>" + esc(tr("joudada.teacherActivities")) + "</th>" +
          "<th>" + esc(tr("joudada.learnerActivities")) + "</th>" +
          "</tr></thead>" +
          "<tbody>" + rows + "</tbody>" +
          "</table>" +
          "</div>"
        );
      })
      .join("");

    const notesHtml =
      c.notes && String(c.notes).trim()
        ? '<div class="affiche-notes"><strong>' + esc(tr("joudada.notes")) + " :</strong> " + esc(c.notes) + "</div>"
        : "";

    return (
      '<article class="affiche affiche--' + style.design + '" data-design="' + style.design + '"' +
      ' style="' + style.cssVars + '" dir="' + dir + '" lang="' + lang + '">' +
      '<h1 class="affiche-title">' + esc(tr("joudada.ficheTitle")) + " : " + esc(m.title) + "</h1>" +

      '<table class="fiche-meta-table">' +
      "<tbody>" +
      "<tr>" +
      '<td class="lbl">' + esc(tr("joudada.domaine")) + "</td>" +
      "<td>" + esc(subject) + "</td>" +
      '<td class="lbl">' + esc(tr("filters.level")) + "</td>" +
      "<td>" + esc(level) + "</td>" +
      "</tr>" +
      "<tr>" +
      '<td class="lbl">' + esc(tr("generator.unit")) + "</td>" +
      "<td>" + esc(unit) + "</td>" +
      '<td class="lbl">' + esc(tr("joudada.duree")) + "</td>" +
      "<td>" + esc(duration) + "</td>" +
      "</tr>" +
      "<tr>" +
      '<td class="lbl">' + esc(tr("joudada.lecon")) + "</td>" +
      "<td>" + esc(lecon) + "</td>" +
      '<td class="lbl">' + esc(tr("joudada.materiel")) + "</td>" +
      "<td>" + esc(materiel) + "</td>" +
      "</tr>" +
      "<tr>" +
      '<td class="lbl">' + esc(tr("joudada.objectifs")) + "</td>" +
      '<td colspan="3">' + objectifsHtml + "</td>" +
      "</tr>" +
      "</tbody>" +
      "</table>" +

      phasesHtml +
      notesHtml +
      usageHtml(fiche.usage, tr, esc) +

      '<footer class="affiche-footer">' +
      "<span>" + esc(tr("joudada.generatedBy")) + "</span>" +
      "<span>" + esc(fiche.author || "Fiches.ma") + "</span>" +
      "</footer>" +
      "</article>"
    );
  }

  NS.affiche = {
    render: renderAffiche,
    contentPhases: contentPhases,
    langOf: langOf,
    resolveStyle: resolveStyle,
    designKeys: DESIGNS.slice()
  };
})();

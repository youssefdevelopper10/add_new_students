/* ============================================================
   editeur.js — éditeur complet d'une fiche (phases, étapes, etc.)
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const esc = NS.escapeHtml;

  let fiche = null;

  function el(id) {
    return document.getElementById(id);
  }

  function listText(value) {
    return Array.isArray(value) ? value.join(", ") : value == null ? "" : String(value);
  }

  function stepRow(step) {
    const s = step || { nom: "", prof: "", eleve: "" };
    const t = function (key) { return esc(NS.i18n.t(key)); };
    return (
      '<div class="ed-step">' +
      '<div class="ed-step-fields">' +
      '<label>' + t("editor.stepName") + '<input class="input ed-step-nom" type="text" maxlength="120" value="' + esc(s.nom || "") + '" placeholder="' + t("editor.stepNamePlaceholder") + '"></label>' +
      '<label>' + t("editor.stepProf") + '<textarea class="textarea ed-step-prof" maxlength="700" rows="2" placeholder="' + t("editor.stepProfPlaceholder") + '">' + esc(s.prof || "") + "</textarea></label>" +
      '<label>' + t("editor.stepEleve") + '<textarea class="textarea ed-step-eleve" maxlength="700" rows="2" placeholder="' + t("editor.stepElevePlaceholder") + '">' + esc(s.eleve || "") + "</textarea></label>" +
      "</div>" +
      '<button class="btn btn-danger btn-sm ed-remove-step" type="button" aria-label="' + t("editor.removeStep") + '">✕</button>' +
      "</div>"
    );
  }

  function phaseCard(phase) {
    const p = phase || { titre: "", etapes: [{ nom: "", prof: "", eleve: "" }] };
    const steps = Array.isArray(p.etapes) && p.etapes.length ? p.etapes : [{ nom: "", prof: "", eleve: "" }];
    const t = function (key) { return esc(NS.i18n.t(key)); };
    return (
      '<div class="ed-phase">' +
      '<div class="ed-phase-head">' +
      '<div class="field" style="flex:1"><label>' + t("editor.phaseTitleLabel") + "</label>" +
      '<input class="input ed-phase-titre" type="text" maxlength="160" value="' + esc(p.titre || "") + '" placeholder="' + t("editor.phaseTitlePlaceholder") + '"></div>' +
      '<button class="btn btn-danger btn-sm ed-remove-phase" type="button">' + t("editor.removePhase") + "</button>" +
      "</div>" +
      '<div class="ed-steps">' + steps.map(stepRow).join("") + "</div>" +
      '<button class="btn btn-secondary btn-sm ed-add-step" type="button">' + t("editor.addStep") + "</button>" +
      "</div>"
    );
  }

  function addPhase() {
    const host = el("ed-phases");
    if (!host) return;
    host.insertAdjacentHTML("beforeend", phaseCard());
  }

  function collectPhases() {
    const host = el("ed-phases");
    if (!host) return [];
    const phases = [];
    Array.prototype.forEach.call(host.querySelectorAll(".ed-phase"), function (card) {
      const titre = (card.querySelector(".ed-phase-titre") || {}).value || "";
      const steps = [];
      Array.prototype.forEach.call(card.querySelectorAll(".ed-step"), function (step) {
        const nom = (step.querySelector(".ed-step-nom") || {}).value || "";
        const prof = (step.querySelector(".ed-step-prof") || {}).value || "";
        const eleve = (step.querySelector(".ed-step-eleve") || {}).value || "";
        if (nom.trim() || prof.trim() || eleve.trim()) {
          steps.push({ nom: nom.trim(), prof: prof.trim(), eleve: eleve.trim() });
        }
      });
      if (titre.trim() || steps.length) {
        phases.push({ titre: titre.trim() || "Phase", etapes: steps });
      }
    });
    return phases;
  }

  function fillForm() {
    const m = (fiche.content && fiche.content.meta) || {};
    if (el("ed-level-pill")) {
      el("ed-level-pill").textContent = NS.i18n.t("levels." + m.level) + " · " + NS.i18n.t("subjects." + m.subject);
    }
    document.title = NS.i18n.t("editor.title") + " — Fiches.ma";
    el("ed-title").value = m.title || "";
    el("ed-unit").value = NS.localizeUnit
    ? NS.localizeUnit(m.unit || "", m.language || NS.detectLanguage({ subject: m.subject, title: m.title, unit: m.unit }))
    : m.unit || "";
    el("ed-materiel").value = listText(fiche.content.materiel || "");
    el("ed-lecon").value = fiche.content.lecon || "";
    el("ed-objectifs").value = Array.isArray(fiche.content.objectifs) ? fiche.content.objectifs.join("\n") : "";
    el("ed-notes").value = fiche.content.notes || "";
    el("ed-design").value = fiche.design || "classic";
    el("ed-color").value = fiche.color || "#3b5bfd";
    el("ed-color-code").textContent = (fiche.color || "#3b5bfd").toUpperCase();
    el("ed-visibility").value = fiche.visibility === "private" ? "private" : "public";
    const phases = Array.isArray(fiche.content.phases) ? fiche.content.phases : [];
    el("ed-phases").innerHTML = (phases.length ? phases : [{}]).map(phaseCard).join("");
    if (el("ed-cancel")) el("ed-cancel").href = "joudada.html?id=" + encodeURIComponent(fiche.id);
  }

  function onPhasesClick(event) {
    const removePhase = event.target.closest(".ed-remove-phase");
    if (removePhase) {
      const card = removePhase.closest(".ed-phase");
      const host = el("ed-phases");
      if (host && host.querySelectorAll(".ed-phase").length > 1 && card) card.remove();
      return;
    }
    const removeStep = event.target.closest(".ed-remove-step");
    if (removeStep) {
      const step = removeStep.closest(".ed-step");
      const stepsHost = step ? step.parentNode : null;
      if (step && stepsHost && stepsHost.querySelectorAll(".ed-step").length > 1) step.remove();
      return;
    }
    const addStep = event.target.closest(".ed-add-step");
    if (addStep) {
      const stepsHost = addStep.closest(".ed-phase").querySelector(".ed-steps");
      if (stepsHost) stepsHost.insertAdjacentHTML("beforeend", stepRow());
    }
  }

  async function onSave(event) {
    event.preventDefault();
    if (!fiche) return;
    const title = (el("ed-title").value || "").trim();
    if (title.length < 3) {
      NS.toast(NS.i18n.t("editor.titleTooShort"), "error");
      return;
    }
    const phases = collectPhases();
    if (!phases.length) {
      NS.toast(NS.i18n.t("editor.needPhase"), "error");
      return;
    }
    const content = JSON.parse(JSON.stringify(fiche.content || {}));
    content.meta = content.meta || {};
    content.meta.title = title;
    content.meta.unit = NS.localizeUnit
    ? NS.localizeUnit((el("ed-unit").value || "").trim(), content.meta.language || "fr")
    : (el("ed-unit").value || "").trim();
    content.lecon = (el("ed-lecon").value || "").trim();
    content.objectifs = (el("ed-objectifs").value || "")
      .split(/\r?\n/)
      .map(function (line) { return line.trim(); })
      .filter(Boolean);
    content.materiel = (el("ed-materiel").value || "").trim();
    content.notes = (el("ed-notes").value || "").trim();
    content.phases = phases;
    const visibility = el("ed-visibility").value === "private" ? "private" : "public";
    const button = el("ed-save");
    if (button) button.disabled = true;
    try {
      const saved = NS.data.saveFiche({
        id: fiche.id,
        content: content,
        design: el("ed-design").value || "classic",
        color: el("ed-color").value || "#3b5bfd",
        visibility: visibility,
        status: visibility === "public" ? "published" : "draft"
      });
      if (NS.cloud && NS.cloud.pushFiche) {
        try {
          await NS.cloud.pushFiche(saved);
        } catch (e) {}
      }
      NS.toast(NS.i18n.t("editor.saved"), "success");
      window.location.href = "joudada.html?id=" + encodeURIComponent(fiche.id);
    } catch (err) {
      NS.toast(NS.i18n.t("editor.saveError"), "error");
      if (button) button.disabled = false;
    }
  }

  function init() {
    const id = NS.getParam("id");
    const showFiche = function () {
      const found = id ? NS.data.getFiche(id) : null;
      if (!found || NS.data.isSeed(id)) {
        if (!fiche) {
          if (el("ed-empty")) el("ed-empty").classList.remove("hidden");
          if (el("ed-form")) el("ed-form").classList.add("hidden");
        }
        return false;
      }
      fiche = found;
      if (el("ed-empty")) el("ed-empty").classList.add("hidden");
      if (el("ed-form")) el("ed-form").classList.remove("hidden");
      fillForm();
      return true;
    };

    if (showFiche()) {
      el("ed-form").addEventListener("submit", onSave);
      el("ed-phases").addEventListener("click", onPhasesClick);
      el("ed-add-phase").addEventListener("click", addPhase);
      el("ed-color").addEventListener("input", function () {
        el("ed-color-code").textContent = el("ed-color").value.toUpperCase();
      });
    }
    document.addEventListener("joudada:fiches-synced", function () {
      if (!fiche) showFiche();
    });
  }

  NS.ready(init);
})();

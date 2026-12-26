/* Oustadi — joudada editor: dynamic phases + live A4 preview */
(function () {
  "use strict";

  var form = document.getElementById("sheet-form");
  var preview = document.getElementById("sheet-preview");
  var labelsEl = document.getElementById("editor-labels");
  var phasesRoot = document.getElementById("phases");
  if (!form || !preview || !labelsEl || !phasesRoot) {
    return;
  }

  var LABELS = JSON.parse(labelsEl.textContent);
  var defaultLang = form.querySelector('[name="language"]');
  var currentLang = (defaultLang && defaultLang.value) || "ar";
  var nextPhase = nextPhaseIndex();

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function value(name) {
    var el = form.querySelector('[name="' + name + '"]');
    return el ? el.value.trim() : "";
  }

  function phaseIndexes() {
    var out = [];
    phasesRoot.querySelectorAll(".phase-box").forEach(function (box) {
      var raw = box.getAttribute("data-phase");
      var n = parseInt(raw, 10);
      if (!isNaN(n)) {
        out.push(n);
      }
    });
    return out;
  }

  function nextPhaseIndex() {
    var max = -1;
    phaseIndexes().forEach(function (n) {
      if (n > max) {
        max = n;
      }
    });
    return max + 1;
  }

  function stepIndexes(box) {
    var out = [];
    box.querySelectorAll('tbody input[name$="_n"]').forEach(function (input) {
      var match = /_s(\d+)_n$/.exec(input.getAttribute("name") || "");
      if (match) {
        out.push(parseInt(match[1], 10));
      }
    });
    return out;
  }

  function nextStepIndex(box) {
    var max = -1;
    stepIndexes(box).forEach(function (n) {
      if (n > max) {
        max = n;
      }
    });
    return max + 1;
  }

  function collect() {
    var lang = currentLang;
    var meta = {
      level: value("level"),
      subject: value("subject"),
      unit: value("unit"),
      title: value("title"),
      duration: value("duration"),
      date: value("date"),
    };
    var objectives = value("objectifs")
      .split("\n")
      .map(function (line) {
        return line.trim();
      })
      .filter(Boolean);

    var phases = [];
    phasesRoot.querySelectorAll(".phase-box").forEach(function (box) {
      var steps = [];
      box.querySelectorAll("tbody tr").forEach(function (row) {
        var nom = (row.querySelector('input[name$="_n"]') || {}).value || "";
        var prof = (row.querySelector('input[name$="_p"]') || {}).value || "";
        var eleve = (row.querySelector('input[name$="_e"]') || {}).value || "";
        if (nom.trim() || prof.trim() || eleve.trim()) {
          steps.push({ nom: nom.trim(), prof: prof.trim(), eleve: eleve.trim() });
        }
      });
      phases.push({
        titre: ((box.querySelector('input[name$="_t"]') || {}).value || "").trim(),
        duree: ((box.querySelector('input[name$="_d"]') || {}).value || "").trim(),
        etapes: steps,
      });
    });

    return {
      lang: lang,
      meta: meta,
      competence: value("competence"),
      objectives: objectives,
      prerequis: value("prerequis"),
      materiel: value("materiel"),
      phases: phases,
      evaluation: value("evaluation"),
      remediation: value("remediation"),
      prolongement: value("prolongement"),
      notes: value("notes"),
    };
  }

  function block(title, body) {
    if (!body) {
      return "";
    }
    return (
      '<section class="sheet-block"><h2>' + esc(title) + "</h2>" + body + "</section>"
    );
  }

  function paragraph(text) {
    return "<p>" + esc(text) + "</p>";
  }

  function render() {
    currentLang = value("language") || currentLang || "ar";
    var data = collect();
    var lang = data.lang;
    var l = LABELS[lang] || LABELS.ar;
    var label = l.labels;
    var levels = l.levels || {};
    var subjects = l.subjects || {};
    var minutes = l.minutes || "min";
    var level = levels[data.meta.level] || data.meta.level;
    var subject = subjects[data.meta.subject] || data.meta.subject;
    var author = form.getAttribute("data-author") || "Oustadi";
    var title = data.meta.title || "…";

    var html = [];
    html.push('<article class="sheet" dir="' + (lang === "ar" ? "rtl" : "ltr") + '" lang="' + esc(lang) + '">');

    html.push(
      '<header class="sheet-head">' +
        '<div class="sheet-brand">Oustadi</div>' +
        '<h1 class="sheet-title">' + esc(label.title) + " : " + esc(title) + "</h1>" +
      "</header>"
    );

    html.push('<table class="sheet-meta"><tbody>');
    html.push(
      "<tr>" +
        '<td class="lbl">' + esc(label.meta_level) + "</td><td>" + esc(level) + "</td>" +
        '<td class="lbl">' + esc(label.meta_subject) + "</td><td>" + esc(subject) + "</td>" +
      "</tr>"
    );
    html.push(
      "<tr>" +
        '<td class="lbl">' + esc(label.meta_unit) + "</td><td>" + esc(data.meta.unit || "—") + "</td>" +
        '<td class="lbl">' + esc(label.meta_duration) + "</td><td>" +
          esc(data.meta.duration || "45") + " " + esc(minutes) + "</td>" +
      "</tr>"
    );
    html.push(
      "<tr>" +
        '<td class="lbl">' + esc(label.meta_language) + "</td><td>" + esc(lang.toUpperCase()) + "</td>" +
        '<td class="lbl">' + esc(label.meta_date) + "</td><td>" + esc(data.meta.date || "—") + "</td>" +
      "</tr>"
    );
    html.push("</tbody></table>");
    html.push('<p class="sheet-author">' + esc(label.meta_author) + " : " + esc(author) + "</p>");

    html.push(block(label.competence, data.competence ? paragraph(data.competence) : ""));
    html.push(block(label.prerequis, data.prerequis ? paragraph(data.prerequis) : ""));
    html.push(block(label.materiel, data.materiel ? paragraph(data.materiel) : ""));

    if (data.objectives.length) {
      html.push(
        block(
          label.objectifs,
          '<ol class="sheet-objectifs">' +
            data.objectives.map(function (item) {
              return "<li>" + esc(item) + "</li>";
            }).join("") +
          "</ol>"
        )
      );
    }

    var phasesHtml = "";
    data.phases.forEach(function (phase) {
      if (!phase.titre && !phase.etapes.length) {
        return;
      }
      phasesHtml += '<div class="sheet-phase">';
      phasesHtml +=
        '<h3 class="phase-title">' + esc(phase.titre || label.phase) +
        (phase.duree ? ' <span class="phase-duration">(' + esc(phase.duree) + " " + esc(minutes) + ")</span>" : "") +
        "</h3>";
      if (phase.etapes.length) {
        phasesHtml +=
          '<table class="sheet-steps"><thead><tr>' +
            "<th>" + esc(label.steps) + "</th>" +
            "<th>" + esc(label.teacher) + "</th>" +
            "<th>" + esc(label.learner) + "</th>" +
          "</tr></thead><tbody>";
        phase.etapes.forEach(function (step) {
          phasesHtml +=
            "<tr><td>" + esc(step.nom) + "</td><td>" + esc(step.prof) +
            "</td><td>" + esc(step.eleve) + "</td></tr>";
        });
        phasesHtml += "</tbody></table>";
      }
      phasesHtml += "</div>";
    });
    if (phasesHtml) {
      html.push('<section class="sheet-block sheet-phases"><h2>' + esc(label.phases || label.phase) + "</h2>" + phasesHtml + "</section>");
    }

    html.push(block(label.evaluation, data.evaluation ? paragraph(data.evaluation) : ""));
    html.push(block(label.remediation, data.remediation ? paragraph(data.remediation) : ""));
    html.push(block(label.prolongement, data.prolongement ? paragraph(data.prolongement) : ""));
    html.push(block(label.notes, data.notes ? paragraph(data.notes) : ""));

    html.push(
      '<footer class="sheet-footer"><span>' + esc(label.generated_by) +
      "</span><span>" + esc(author) + "</span></footer>"
    );
    html.push("</article>");

    preview.innerHTML = html.join("");
  }

  function stepRow(pi, si) {
    return (
      "<tr>" +
        '<td><input class="input" name="p' + pi + "_s" + si + '_n" maxlength="120"></td>' +
        '<td><input class="input" name="p' + pi + "_s" + si + '_p"></td>' +
        '<td><input class="input" name="p' + pi + "_s" + si + '_e"></td>' +
        '<td><button type="button" class="btn btn-ghost btn-sm remove-step" title="×">×</button></td>' +
      "</tr>"
    );
  }

  function addPhase() {
    var pi = nextPhase;
    nextPhase += 1;
    var l = LABELS[currentLang] || LABELS.ar;
    var box = document.createElement("fieldset");
    box.className = "phase-box";
    box.setAttribute("data-phase", String(pi));
    box.innerHTML =
      "<legend>" + esc(l.labels.phase) + " " + (phaseIndexes().length + 1) + "</legend>" +
      '<div class="phase-head">' +
        '<label class="field grow"><span>' + esc(l.labels.phase_title) + "</span>" +
          '<input class="input" type="text" name="p' + pi + '_t" maxlength="160"></label>' +
        '<label class="field duration-field"><span>' + esc(l.labels.duration) + "</span>" +
          '<input class="input" type="number" name="p' + pi + '_d" min="1" max="180"></label>' +
        '<button type="button" class="btn btn-danger btn-sm remove-phase" title="' + esc(l.labels.phase) + '">×</button>' +
      "</div>" +
      '<div class="table-scroll"><table class="edit-steps"><thead><tr>' +
        "<th>" + esc(l.labels.steps) + "</th><th>" + esc(l.labels.teacher) +
        "</th><th>" + esc(l.labels.learner) + "</th><th></th>" +
      "</tr></thead><tbody>" + stepRow(pi, 0) + "</tbody></table></div>" +
      '<button type="button" class="btn btn-ghost btn-sm add-step">+ ' + esc(l.labels.steps) + "</button>";
    phasesRoot.appendChild(box);
    render();
  }

  phasesRoot.addEventListener("click", function (event) {
    var box = event.target.closest(".phase-box");

    if (event.target.closest(".add-step") && box) {
      box.querySelector("tbody").insertAdjacentHTML("beforeend", stepRow(
        box.getAttribute("data-phase"),
        nextStepIndex(box)
      ));
      render();
      return;
    }

    if (event.target.closest(".remove-step")) {
      var rows = box ? box.querySelectorAll("tbody tr") : [];
      if (rows.length <= 1) {
        return;
      }
      event.target.closest("tr").remove();
      render();
      return;
    }

    if (event.target.closest(".remove-phase") && box) {
      var l = LABELS[currentLang] || LABELS.ar;
      if (window.confirm(l.confirm_phase || "?")) {
        box.remove();
        render();
      }
    }
  });

  var addButton = document.getElementById("add-phase");
  if (addButton) {
    addButton.addEventListener("click", addPhase);
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);

  render();
})();

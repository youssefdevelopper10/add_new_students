/* ============================================================
   generator.js — formulaire rapide (accueil) + page générateur
   Gère toute leçon : sélection d'une suggestion ou saisie libre.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  let editingId = null;

  const LANG_LABELS = { ar: "العربية", fr: "Français", en: "English", es: "Español" };

  /* Suggestions de leçons adaptées à chaque matière (saisie libre toujours possible). */
  const LESSON_PRESETS = {
    arabe: ["الجملة الفعلية", "الجملة الاسمية", "الأسماء الموصولة", "المفعول به", "النص الحجاجي", "قواعد الإملاء"],
    francais: ["La phrase négative", "Le présent de l'indicatif", "Le nom et son déterminant", "Le passé composé", "Le texte argumentatif", "La lecture expressive"],
    anglais: ["The present simple", "The past tense", "Daily routines", "My family", "Numbers 0 to 20", "At the market"],
    espagnol: ["Los verbos regulares", "La familia", "Los números", "Mi casa", "El presente de indicativo"],
    amazigh: ["Les salutations en amazigh", "Les couleurs en amazigh", "Les nombres en amazigh"],
    maths: ["Les fractions simples", "Les nombres décimaux", "La multiplication à deux chiffres", "Le périmètre et l'aire", "Les équations du premier degré", "Le théorème de Pythagore", "جمع الأعداد العشرية"],
    sciences: ["Le cycle de l'eau", "Les états de la matière", "L'alimentation équilibrée", "La germination des graines"],
    svt: ["La digestion et l'absorption", "La génétique humaine", "La respiration"],
    pc: ["Les ondes mécaniques progressives", "Les circuits électriques", "La loi d'Ohm"],
    informatique: ["Les algorithmes", "Le tableur", "La sécurité sur Internet"],
    social: ["Le Maroc et l'Europe", "La Révolution industrielle", "La géographie du Maroc"],
    islamique: ["أركان الإسلام", "الوضوء", "سورة الفاتحة", "آداب الطعام"],
    philosophie: ["La liberté", "La justice", "La conscience"],
    economie: ["La croissance économique", "Le marché", "L'inflation"],
    gestion: ["Le bilan comptable", "La gestion des stocks"],
    droit: ["Le contrat", "Les droits de l'homme"],
    art: ["Le dessin libre", "Les couleurs primaires"],
    sport: ["Jeux collectifs", "La course de relais"]
  };

  function fillLessonPresets(subject) {
    const datalist = el("lesson-presets");
    if (!datalist) return;
    const list = LESSON_PRESETS[subject] || [];
    datalist.innerHTML = list
      .map(function (lesson) {
        return '<option value="' + NS.escapeHtml(lesson) + '"></option>';
      })
      .join("");
  }
  const DESIGNS =
    Array.isArray(NS.config.designs) && NS.config.designs.length
      ? NS.config.designs
      : ["classic", "modern", "minimal", "royal"];
  const PALETTE =
    Array.isArray(NS.config.designColors) && NS.config.designColors.length
      ? NS.config.designColors
      : ["#3b5bfd"];

  function normalizeColor(value) {
    const s = String(value || "").trim();
    return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : "#3b5bfd";
  }

  let selectedDesign =
    DESIGNS.indexOf(NS.config.defaultDesign) >= 0 ? NS.config.defaultDesign : "classic";
  let selectedColor = normalizeColor(NS.config.defaultColor || "#3b5bfd");
  let styleTouched = false;

  const MESSAGES = {
    ar: {
      title: "أدخل عنوانا للدرس (3 أحرف على الأقل).",
      duration: "المدة يجب أن تكون بين 15 و180 دقيقة."
    },
    fr: {
      title: "Saisissez une leçon (3 caractères minimum).",
      duration: "La durée doit être comprise entre 15 et 180 minutes."
    },
    en: {
      title: "Enter a lesson (at least 3 characters).",
      duration: "Duration must be between 15 and 180 minutes."
    }
  };

  function el(id) {
    return document.getElementById(id);
  }

  function msg(key) {
    const loc = NS.i18n.locale();
    return (MESSAGES[loc] || MESSAGES.fr)[key];
  }

  function fillSelect(select, values, keyPrefix, fallback) {
    if (!select) return;
    const current = select.value;
    select.innerHTML = values
      .map(function (value) {
        return (
          '<option value="' + value + '">' +
          NS.escapeHtml(NS.i18n.t(keyPrefix + value)) +
          "</option>"
        );
      })
      .join("");
    if (current && values.indexOf(current) >= 0) {
      select.value = current;
    } else if (fallback && values.indexOf(fallback) >= 0) {
      select.value = fallback;
    }
    syncCustomSelect(select);
  }

  /* Niveaux groupés par cycle (Primaire / Collège / Lycée) */
  function fillLevelSelect(select, fallback) {
    if (!select) return;
    const current = select.value;
    select.innerHTML = NS.levelOptionsHtml(false);
    if (current && NS.config.levels.indexOf(current) >= 0) {
      select.value = current;
    } else if (fallback && NS.config.levels.indexOf(fallback) >= 0) {
      select.value = fallback;
    }
    syncCustomSelect(select);
  }

  /* ---------- Menus personnalisés façon barre de profil ---------- */
  const customSelects = {};
  const CHEVRON_SVG =
    '<svg class="icon account-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const ICON_LEVEL =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.5 8.5 12 13l9.5-4.5L12 4Z"/><path d="M6 10.5V15c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/></svg>';
  const ICON_SUBJECT =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 4.8 7.5 4 4.5 4H3v14h2c2.6 0 4.8.7 7 2.2 2.2-1.5 4.4-2.2 7-2.2h2V4h-1.5c-3 0-5.5.8-7.5 2.5Z"/><path d="M12 6.5V20"/></svg>';
  const ICON_LANG =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18Z"/></svg>';

  function closeCustomSelects(except) {
    Array.prototype.forEach.call(document.querySelectorAll(".gen-filter.is-open"), function (box) {
      if (box === except) return;
      box.classList.remove("is-open");
      const btn = box.querySelector(".lib-filter-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }

  function renderCustomSelect(entry) {
    const select = entry.select;
    const drop = entry.dropdown;
    const currentSpan = entry.current;
    const btn = entry.button;
    const options = Array.prototype.slice.call(select.options || []);
    const selected = options.filter(function (opt) { return opt.value === select.value; })[0] || options[0] || null;
    if (currentSpan) currentSpan.textContent = selected ? selected.textContent : "";
    if (!drop) return;
    function optionHtml(opt) {
      const value = opt.value;
      const active = !!selected && value === selected.value && opt === selected;
      return (
        '<button class="lib-filter-item' + (active ? " is-active" : "") + '" type="button" role="option" ' +
        'aria-selected="' + (active ? "true" : "false") + '" data-gen-value="' + NS.escapeHtml(value) + '">' +
        "<span>" + NS.escapeHtml(opt.textContent || "") + "</span>" + (active ? NS.icons.check || "" : "") +
        "</button>"
      );
    }
    let html = "";
    Array.prototype.forEach.call(select.children, function (node) {
      if (node.tagName === "OPTGROUP") {
        if (node.label) html += '<div class="lib-filter-group">' + NS.escapeHtml(node.label) + "</div>";
        Array.prototype.forEach.call(node.children, function (opt) {
          if (opt.tagName === "OPTION") html += optionHtml(opt);
        });
      } else if (node.tagName === "OPTION") {
        html += optionHtml(node);
      }
    });
    drop.innerHTML = html;
    if (btn && entry.labelId) btn.setAttribute("aria-labelledby", entry.labelId + " " + entry.current.id);
  }

  function setupCustomSelect(selectId, iconSvg) {
    const select = el(selectId);
    if (!select || customSelects[selectId]) return;
    const field = select.closest(".field");
    const label = field ? field.querySelector("label") : null;
    if (label && !label.id) label.id = selectId + "-label";
    const wrapper = document.createElement("div");
    wrapper.className = "lib-filter gen-filter";
    wrapper.id = selectId + "-menu";
    const currentId = selectId + "-current";
    const btnId = selectId + "-btn";
    wrapper.innerHTML =
      '<button class="lib-filter-btn" id="' + btnId + '" type="button" aria-haspopup="listbox" aria-expanded="false">' +
      '<span class="lib-filter-current" id="' + currentId + '"></span>' +
      '<span class="account-avatar" aria-hidden="true">' + iconSvg + "</span>" +
      CHEVRON_SVG +
      "</button>" +
      '<div class="lib-filter-dropdown" id="' + selectId + '-dropdown" role="listbox"></div>';
    select.parentNode.insertBefore(wrapper, select.nextSibling);
    select.hidden = true;
    select.setAttribute("aria-hidden", "true");
    select.tabIndex = -1;
    const entry = {
      select: select,
      wrapper: wrapper,
      button: wrapper.querySelector("button"),
      current: wrapper.querySelector("#" + currentId),
      dropdown: wrapper.querySelector("#" + selectId + "-dropdown"),
      labelId: label ? label.id : ""
    };
    customSelects[selectId] = entry;
    if (label) label.htmlFor = btnId;
    if (entry.labelId) entry.button.setAttribute("aria-labelledby", entry.labelId + " " + currentId);
    else entry.button.setAttribute("aria-labelledby", currentId);
    entry.button.setAttribute("aria-controls", entry.dropdown.id);

    entry.button.addEventListener("click", function (event) {
      event.stopPropagation();
      const willOpen = !wrapper.classList.contains("is-open");
      closeCustomSelects(wrapper);
      wrapper.classList.toggle("is-open", willOpen);
      entry.button.setAttribute("aria-expanded", willOpen ? "true" : "false");
      if (willOpen) {
        const active = entry.dropdown.querySelector(".lib-filter-item.is-active");
        if (active && active.scrollIntoView) {
          try { active.scrollIntoView({ block: "nearest" }); } catch (e) {}
        }
      }
    });
    entry.dropdown.addEventListener("click", function (event) {
      const item = event.target.closest("[data-gen-value]");
      if (!item) return;
      event.stopPropagation();
      select.value = item.getAttribute("data-gen-value") || "";
      closeCustomSelects();
      select.dispatchEvent(new Event("change", { bubbles: true }));
      renderCustomSelect(entry);
    });
    renderCustomSelect(entry);
  }

  function syncCustomSelect(select) {
    if (!select || !select.id) return;
    const entry = customSelects[select.id];
    if (entry) renderCustomSelect(entry);
  }

  /* Matières : uniquement celles du cycle du niveau sélectionné */
  function fillSubjectSelect(select, level, fallback) {
    if (!select) return;
    const allowed = NS.subjectsForLevel(level);
    fillSelect(select, allowed, "subjects.", fallback && allowed.indexOf(fallback) >= 0 ? fallback : allowed[0]);
  }

  function fillQuickForm() {
    const levelSel = el("q-level");
    fillLevelSelect(levelSel, "ce2");
    fillSubjectSelect(el("q-subject"), levelSel ? levelSel.value : "ce2", "francais");
  }

  function fillFullForm() {
    const levelSel = el("gen-level");
    fillLevelSelect(levelSel, "ce2");
    fillSubjectSelect(el("gen-subject"), levelSel ? levelSel.value : "ce2", "francais");
    fillLessonPresets(el("gen-subject") ? el("gen-subject").value : "francais");

    const langSel = el("gen-language");
    if (langSel) {
      const contentLocales = NS.config.contentLocales || NS.config.locales;
      const current = langSel.value;
      langSel.innerHTML =
        '<option value="">' + NS.escapeHtml(NS.i18n.t("generator.languageAuto")) + "</option>" +
        contentLocales
          .map(function (locale) {
            return '<option value="' + locale + '">' + (LANG_LABELS[locale] || locale) + "</option>";
          })
          .join("");
      if (current && contentLocales.indexOf(current) >= 0) {
        langSel.value = current;
      } else {
        langSel.value = "";
      }
      syncCustomSelect(langSel);
    }
  }

  /* ---------- Choix du design et de la couleur de la fiche ---------- */
  function renderStylePicker() {
    const picker = el("design-picker");
    if (picker) {
      picker.innerHTML = DESIGNS.map(function (key) {
        const active = key === selectedDesign;
        return (
          '<button type="button" class="design-option' + (active ? " is-active" : "") + '"' +
          ' data-design="' + key + '" role="radio" aria-checked="' + (active ? "true" : "false") + '">' +
          '<span class="design-preview design-preview--' + key + '" aria-hidden="true">' +
          '<i class="dp-title"></i><i class="dp-row"></i><i class="dp-row dp-short"></i><i class="dp-band"></i>' +
          "</span>" +
          '<span class="design-name">' + NS.escapeHtml(NS.i18n.t("designs." + key + ".name")) + "</span>" +
          '<span class="design-desc">' + NS.escapeHtml(NS.i18n.t("designs." + key + ".desc")) + "</span>" +
          "</button>"
        );
      }).join("");
      picker.style.setProperty("--thumb-accent", selectedColor);
    }

    const swatches = el("color-swatches");
    if (swatches) {
      swatches.innerHTML = PALETTE.map(function (color) {
        const c = normalizeColor(color);
        const active = c === selectedColor;
        return (
          '<button type="button" class="color-swatch' + (active ? " is-active" : "") + '"' +
          ' data-color="' + c + '" role="radio" aria-checked="' + (active ? "true" : "false") + '"' +
          ' aria-label="' + c + '" title="' + c + '" style="--swatch:' + c + '"></button>'
        );
      }).join("");
    }

    const input = el("gen-color-custom");
    if (input) input.value = selectedColor;
    const code = el("gen-color-code");
    if (code) code.textContent = selectedColor;
  }

  function setDesign(key) {
    if (DESIGNS.indexOf(key) < 0) return;
    selectedDesign = key;
    renderStylePicker();
  }

  function setColor(value) {
    selectedColor = normalizeColor(value);
    renderStylePicker();
  }

  function bindStylePicker() {
    renderStylePicker();

    const picker = el("design-picker");
    if (picker) {
      picker.addEventListener("click", function (event) {
        const button = event.target.closest("[data-design]");
        if (button) {
          styleTouched = true;
          setDesign(button.getAttribute("data-design"));
        }
      });
    }

    const swatches = el("color-swatches");
    if (swatches) {
      swatches.addEventListener("click", function (event) {
        const button = event.target.closest("[data-color]");
        if (button) {
          styleTouched = true;
          setColor(button.getAttribute("data-color"));
        }
      });
    }

    const customColor = el("gen-color-custom");
    if (customColor) {
      customColor.addEventListener("input", function () {
        styleTouched = true;
        setColor(customColor.value);
      });
    }

    /* Design/couleur par défaut définis par l'administrateur. */
    if (typeof fetch === "function" && window.location.protocol !== "file:") {
      fetch(NS.apiUrl("/api/settings"), { credentials: "same-origin" })
        .then(function (r) {
          return r.ok ? r.json() : null;
        })
        .then(function (settings) {
          if (!settings || editingId || styleTouched) return;
          if (DESIGNS.indexOf(settings.default_design) >= 0) {
            selectedDesign = settings.default_design;
          }
          if (/^#[0-9a-fA-F]{6}$/.test(settings.default_color || "")) {
            selectedColor = normalizeColor(settings.default_color);
          }
          renderStylePicker();
        })
        .catch(function () {});
    }
  }

  function prefillFullForm() {
    const id = NS.getParam("id");
    if (!id) return;

    const fiche = NS.data.getFiche(id);
    if (!fiche || NS.data.isSeed(id)) return;

    editingId = id;
    const content = fiche.content;
    const m = content.meta || {};

    if (el("gen-level")) el("gen-level").value = m.level;
    if (el("gen-subject")) el("gen-subject").value = m.subject;
    if (el("gen-unit")) {
      const unitLang = m.language || (NS.detectLanguage ? NS.detectLanguage({ subject: m.subject, title: m.title, unit: m.unit }) : "fr");
      el("gen-unit").value = NS.localizeUnit ? NS.localizeUnit(m.unit || "", unitLang) : m.unit || "";
    }
    if (el("gen-title")) el("gen-title").value = m.title || "";
    if (el("gen-duration")) el("gen-duration").value = m.duration_min || 45;
    if (el("gen-material")) {
      el("gen-material").value = Array.isArray(content.materiel)
        ? content.materiel.join(", ")
        : content.materiel || "";
    }
    if (el("gen-language")) el("gen-language").value = m.language || "";
    if (el("gen-notes")) el("gen-notes").value = content.notes || "";

    setDesign(DESIGNS.indexOf(fiche.design) >= 0 ? fiche.design : "classic");
    setColor(fiche.color || NS.config.defaultColor || "#3b5bfd");
    syncCustomSelect(el("gen-level"));
    syncCustomSelect(el("gen-subject"));
    syncCustomSelect(el("gen-language"));
  }

  function setLoading(button, loading) {
    if (!button) return;
    button.classList.toggle("is-loading", loading);
    button.disabled = loading;
  }

  function validate(title, duration, titleField, durationField) {
    if (title.length < 3) {
      NS.toast(msg("title"), "error");
      const field = el(titleField);
      if (field) field.focus();
      return false;
    }
    if (!(duration >= 15 && duration <= 180)) {
      NS.toast(msg("duration"), "error");
      const field = el(durationField);
      if (field) field.focus();
      return false;
    }
    return true;
  }

  async function saveGenerated(result, extra) {
    const user = NS.session.get();
    const saved = NS.data.saveFiche(
      Object.assign(
        {
          author: user ? user.name : "Invité",
          author_email: user ? user.email : null,
          status: "published",
          visibility: "public",
          provider: result.provider,
          design: selectedDesign,
          color: selectedColor,
          school: user && user.school ? user.school : "",
          usage: result.usage || null,
          content: result.content
        },
        extra || {}
      )
    );
    /* Attendre l'enregistrement Supabase avant de quitter la page. */
    if (NS.cloud && NS.cloud.pushFiche) {
      try {
        await NS.cloud.pushFiche(saved);
      } catch (e) {}
    }
    return saved;
  }

  /* ---------- Formulaire rapide de l'accueil ---------- */
  async function requireAccess() {
    const user = await NS.ensureSession();
    if (!user) {
      NS.showAuthRequiredModal();
      return false;
    }
    if (NS.userNeedsPayment && NS.userNeedsPayment(user)) {
      NS.showPaymentRequiredModal(
        (NS.siteSettings && NS.siteSettings.payment_message) || "",
        NS.siteSettings && NS.siteSettings.payment_url
      );
      return false;
    }
    return true;
  }

  async function onQuickSubmit(event) {
    event.preventDefault();
    if (!(await requireAccess())) return;

    const title = (el("q-title").value || "").trim();
    const duration = Number(el("q-duration").value) || 45;
    if (!validate(title, duration, "q-title", "q-duration")) return;

    const payload = {
      level: el("q-level").value || "ce2",
      subject: el("q-subject").value || "francais",
      unit: "",
      title: title,
      duration: duration,
      material: (el("q-material").value || "").trim(),
      notes: "",
      language: ""
    };
    /* Langue auto : script arabe / matière arabe -> ar, sinon langue de l'interface. */
    payload.language = NS.detectLanguage(payload);

    const button = el("q-submit");
    setLoading(button, true);

    try {
      const result = await NS.api.generate(payload);
      const saved = await saveGenerated(result);
      setLoading(button, false);
      NS.toast(NS.i18n.t("toast.generated"), "success");
      if (NS.modal) {
        NS.modal.open(saved, { provider: result.provider });
      } else {
        window.location.href = "joudada.html?id=" + encodeURIComponent(saved.id) + "&created=1";
      }
    } catch (err) {
      console.error(err);
      if (err && err.code === "login_required") {
        NS.showAuthRequiredModal();
        return;
      }
      if (err && err.code === "payment_required") {
        NS.showPaymentRequiredModal(err.message, err.payment_url);
        setLoading(button, false);
        return;
      }
      NS.toast((err && err.message) || NS.i18n.t("toast.error"), "error");
      setLoading(button, false);
    }
  }

  /* ---------- Page générateur complète ---------- */
  async function onFullSubmit(event) {
    event.preventDefault();
    if (!(await requireAccess())) return;

    const title = (el("gen-title").value || "").trim();
    const duration = Number(el("gen-duration").value) || 45;
    if (!validate(title, duration, "gen-title", "gen-duration")) return;

    const payload = {
      level: el("gen-level").value || "ce2",
      subject: el("gen-subject").value || "francais",
      unit: (el("gen-unit").value || "").trim(),
      title: title,
      duration: duration,
      material: (el("gen-material") ? el("gen-material").value || "" : "").trim(),
      language: el("gen-language") ? el("gen-language").value : "",
      notes: (el("gen-notes").value || "").trim()
    };
    payload.language = NS.detectLanguage(payload);
    payload.unit = NS.localizeUnit ? NS.localizeUnit(payload.unit, payload.language) : payload.unit;

    const button = el("gen-submit");
    setLoading(button, true);

    try {
      const result = await NS.api.generate(payload);
      const style = { design: selectedDesign, color: selectedColor };
      const saved = await saveGenerated(
        result,
        editingId ? Object.assign({ id: editingId }, style) : style
      );
      NS.toast(NS.i18n.t("toast.generated"), "success");
      window.location.href = "joudada.html?id=" + encodeURIComponent(saved.id) + "&created=1";
    } catch (err) {
      console.error(err);
      if (err && err.code === "login_required") {
        NS.showAuthRequiredModal();
        return;
      }
      if (err && err.code === "payment_required") {
        NS.showPaymentRequiredModal(err.message, err.payment_url);
        setLoading(button, false);
        return;
      }
      NS.toast((err && err.message) || NS.i18n.t("toast.error"), "error");
      setLoading(button, false);
    }
  }

  function init() {
    fillQuickForm();
    fillFullForm();
    setupCustomSelect("gen-level", ICON_LEVEL);
    setupCustomSelect("gen-subject", ICON_SUBJECT);
    setupCustomSelect("gen-language", ICON_LANG);
    document.addEventListener("click", function (event) {
      if (!event.target.closest || !event.target.closest(".gen-filter")) closeCustomSelects();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeCustomSelects();
    });
    bindStylePicker();
    prefillFullForm();

    const quickForm = el("quick-form");
    if (quickForm) quickForm.addEventListener("submit", onQuickSubmit);

    const fullForm = el("gen-form");
    if (fullForm) fullForm.addEventListener("submit", onFullSubmit);

    /* Quand le niveau change, on n'affiche que les matières de son cycle. */
    const qLevel = el("q-level");
    if (qLevel) {
      qLevel.addEventListener("change", function () {
        fillSubjectSelect(el("q-subject"), qLevel.value, "francais");
      });
    }
    const genLevel = el("gen-level");
    if (genLevel) {
      genLevel.addEventListener("change", function () {
        fillSubjectSelect(el("gen-subject"), genLevel.value, "francais");
        fillLessonPresets(el("gen-subject") ? el("gen-subject").value : "francais");
      });
    }
    const genSubject = el("gen-subject");
    if (genSubject) {
      genSubject.addEventListener("change", function () {
        fillLessonPresets(genSubject.value);
      });
    }

    document.addEventListener("joudada:locale", function () {
      fillQuickForm();
      fillFullForm();
      renderStylePicker();
    });
  }

  NS.ready(init);
})();

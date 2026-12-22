/* ============================================================
   settings.js — langue, profil, données locales
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const KEYS = NS.config.storageKeys;
  const LANG_LABELS = { ar: "العربية", fr: "Français", en: "English" };

  function el(id) {
    return document.getElementById(id);
  }

  function fillLanguages() {
    const select = el("settings-lang");
    if (!select) return;
    select.innerHTML = NS.config.locales
      .map(function (l) {
        return '<option value="' + l + '">' + (LANG_LABELS[l] || l) + "</option>";
      })
      .join("");
    select.value = NS.i18n.locale();
  }

  function fillProfile() {
    const user = NS.session.get();
    const form = el("profile-form");
    const notice = el("profile-notice");

    if (!user) {
      if (notice) notice.classList.remove("hidden");
      if (form) {
        Array.prototype.forEach.call(form.querySelectorAll("input, button"), function (input) {
          input.disabled = true;
        });
      }
      return;
    }

    if (notice) notice.classList.add("hidden");
    if (form) {
      Array.prototype.forEach.call(form.querySelectorAll("input, button"), function (input) {
        input.disabled = false;
      });
    }
    if (el("set-name")) el("set-name").value = user.name || "";
    if (el("set-school")) el("set-school").value = user.school || "";
  }

  async function saveProfile(event) {
    event.preventDefault();
    const user = NS.session.get();
    if (!user) {
      NS.toast(NS.i18n.t("toast.loginRequired"), "error");
      return;
    }

    const name = (el("set-name").value || "").trim();
    const school = (el("set-school").value || "").trim();

    if (name.length < 2) {
      NS.toast(NS.i18n.t("auth.error.name"), "error");
      el("set-name").focus();
      return;
    }

    let updated = Object.assign({}, user, { name: name, school: school });

    if (typeof fetch === "function" && window.location.protocol !== "file:") {
      try {
        const res = await fetch(NS.apiUrl("/api/auth/profile"), {
          method: "POST",
          headers: NS.authHeaders({ "Content-Type": "application/json" }),
          credentials: "same-origin",
          body: JSON.stringify({ name: name, school: school })
        });
        const data = await res.json().catch(function () {
          return {};
        });
        if (res.status === 401) {
          NS.authToken.clear();
          NS.session.clear();
          NS.toast(NS.i18n.t("toast.loginRequired"), "error");
          return;
        }
        if (!res.ok) {
          NS.toast((data && data.error) || NS.i18n.t("toast.error"), "error");
          return;
        }
        if (data && data.user) updated = Object.assign({}, user, data.user);
      } catch (err) {
        NS.toast(NS.i18n.t("toast.error"), "error");
        return;
      }
    }

    NS.session.set(updated);
    NS.toast(NS.i18n.t("settings.saved"), "success");

    /* Met à jour l'en-tête sans recharger. */
    const headerName = document.querySelector(".user-chip .name");
    if (headerName) headerName.textContent = name;
  }

  function clearData() {
    if (!window.confirm(NS.i18n.t("settings.clearConfirm"))) return;

    function finish() {
      NS.authToken.clear();
      Object.keys(KEYS).forEach(function (key) {
        NS.store.remove(KEYS[key]);
      });
      window.location.href = "index.html";
    }

    if (typeof fetch === "function" && window.location.protocol !== "file:") {
      fetch(NS.apiUrl("/api/auth/logout"), {
        method: "POST",
        credentials: "same-origin",
        headers: NS.authHeaders()
      })
        .then(finish)
        .catch(finish);
    } else {
      finish();
    }
  }

  function init() {
    fillLanguages();
    fillProfile();

    const langSelect = el("settings-lang");
    if (langSelect) {
      langSelect.addEventListener("change", function (event) {
        NS.i18n.set(event.target.value);
      });
    }

    const form = el("profile-form");
    if (form) form.addEventListener("submit", saveProfile);

    const clearBtn = el("clear-data");
    if (clearBtn) clearBtn.addEventListener("click", clearData);

    document.addEventListener("joudada:locale", function () {
      fillLanguages();
    });
  }

  NS.ready(init);
})();

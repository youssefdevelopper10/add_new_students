/* ============================================================
   settings.js — langue, profil, données locales
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const KEYS = NS.config.storageKeys;
  const LANG_LABELS = { ar: "AR", fr: "FR", en: "EN" };

  function el(id) {
    return document.getElementById(id);
  }

  function strongPassword(value) {
    const pw = String(value || "");
    return (
      pw.length >= 6 &&
      /[A-Za-z\u00C0-\u024F\u0600-\u06FF]/.test(pw) &&
      /[0-9]/.test(pw) &&
      /[^A-Za-z0-9\u00C0-\u024F\u0600-\u06FF\s]/.test(pw)
    );
  }

  function closeLangMenu() {
    const drop = el("settings-lang-dropdown");
    if (drop) drop.classList.remove("is-open");
    const btn = el("settings-lang-btn");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function fillLanguages() {
    const menu = el("settings-lang-menu");
    if (!menu) return;
    const current = NS.i18n.locale();
    const currentEl = el("settings-lang-current");
    if (currentEl) currentEl.textContent = LANG_LABELS[current] || current.toUpperCase();
    const drop = el("settings-lang-dropdown");
    if (!drop) return;
    drop.innerHTML = NS.config.locales
      .map(function (l) {
        const active = l === current;
        return (
          '<button class="lang-item' + (active ? " is-active" : "") + '" type="button" role="menuitemradio" ' +
          'aria-checked="' + (active ? "true" : "false") + '" data-settings-lang="' + l + '" lang="' + l + '">' +
          "<span>" + (LANG_LABELS[l] || l.toUpperCase()) + "</span>" +
          (active ? NS.icons.check : "") +
          "</button>"
        );
      })
      .join("");
    Array.prototype.forEach.call(drop.querySelectorAll("[data-settings-lang]"), function (btn) {
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        const code = btn.getAttribute("data-settings-lang");
        closeLangMenu();
        NS.i18n.set(code);
      });
    });
  }

  function fillProfile() {
    const user = NS.session.get();
    const form = el("profile-form");
    const notice = el("profile-notice");
    const pwForm = el("password-form");

    if (!user) {
      if (notice) notice.classList.remove("hidden");
      [form, pwForm].forEach(function (f) {
        if (!f) return;
        Array.prototype.forEach.call(f.querySelectorAll("input, button"), function (input) {
          input.disabled = true;
        });
      });
      return;
    }

    if (notice) notice.classList.add("hidden");
    [form, pwForm].forEach(function (f) {
      if (!f) return;
      Array.prototype.forEach.call(f.querySelectorAll("input, button"), function (input) {
        input.disabled = false;
      });
    });
    if (el("set-name")) el("set-name").value = user.name || "";
    if (el("set-school")) el("set-school").value = user.school || "";
  }

  async function savePassword(event) {
    event.preventDefault();
    const current = el("pw-current") ? el("pw-current").value || "" : "";
    const next = el("pw-new") ? el("pw-new").value || "" : "";
    if (!current) {
      NS.toast("Saisissez votre mot de passe actuel.", "error");
      return;
    }
    if (!strongPassword(next)) {
      NS.toast("Le mot de passe doit contenir au moins 6 caractères, dont une lettre, un chiffre et un caractère spécial (ex. . ! @ #).", "error");
      return;
    }
    try {
      const res = await fetch(NS.apiUrl("/api/auth/password"), {
        method: "POST",
        headers: NS.authHeaders({ "Content-Type": "application/json" }),
        credentials: "same-origin",
        body: JSON.stringify({ current_password: current, new_password: next })
      });
      const data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok) {
        NS.toast((data && data.error) || "Modification impossible.", "error");
        return;
      }
      if (el("pw-current")) el("pw-current").value = "";
      if (el("pw-new")) el("pw-new").value = "";
      NS.toast("Mot de passe modifié avec succès.", "success");
    } catch (err) {
      NS.toast("Connexion au serveur impossible.", "error");
    }
  }

  const NOTIF_DISABLED_KEY = "joudada.notifications_disabled";

  function notificationsDisabled() {
    try {
      return localStorage.getItem(NOTIF_DISABLED_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function setNotificationsDisabled(value) {
    try {
      if (value) localStorage.setItem(NOTIF_DISABLED_KEY, "1");
      else localStorage.removeItem(NOTIF_DISABLED_KEY);
    } catch (e) {}
  }

  function initNotifications() {
    const button = el("notify-permission-btn");
    const disableButton = el("notify-disable-btn");
    const status = el("notify-status");
    const supported = typeof window !== "undefined" && "Notification" in window;
    if (!supported) {
      if (button) button.disabled = true;
      if (disableButton) disableButton.classList.add("hidden");
      if (status) status.textContent = NS.i18n.t("settings.notificationsUnsupported");
      return;
    }
    const update = function () {
      const permission = Notification.permission;
      const disabled = notificationsDisabled();
      const granted = permission === "granted" && !disabled;
      if (status) {
        status.classList.toggle("is-granted", granted);
        if (granted) status.textContent = NS.i18n.t("settings.notificationsGranted");
        else if (permission === "denied") status.textContent = NS.i18n.t("settings.notificationsDenied");
        else if (permission === "granted" && disabled) status.textContent = NS.i18n.t("settings.notificationsDisabled");
        else status.textContent = NS.i18n.t("settings.notificationsOff");
      }
      if (button) {
        button.classList.toggle("is-granted", granted);
        button.textContent = granted
          ? NS.i18n.t("settings.notificationsActiveBtn")
          : NS.i18n.t("settings.notificationsBtn");
      }
      if (disableButton) disableButton.classList.toggle("hidden", !granted);
    };
    update();
    document.addEventListener("joudada:locale", update);
    if (button) {
      button.addEventListener("click", function () {
        if (notificationsDisabled()) setNotificationsDisabled(false);
        if (Notification.permission === "granted") {
          update();
          NS.toast(NS.i18n.t("toast.notificationsEnabled"), "success");
          return;
        }
        Notification.requestPermission().then(function () {
          update();
          if (Notification.permission === "granted") {
            NS.toast(NS.i18n.t("toast.notificationsEnabled"), "success");
          }
        }).catch(function () {});
      });
    }
    if (disableButton) {
      disableButton.addEventListener("click", function () {
        setNotificationsDisabled(true);
        update();
        NS.toast(NS.i18n.t("toast.notificationsDisabled"), "success");
      });
    }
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
    const headerName = document.querySelector(".account-name");
    if (headerName) headerName.textContent = name;
    const headName = document.querySelector(".account-head-name");
    if (headName) headName.textContent = name;
  }

  function clearData() {
    if (!window.confirm(NS.i18n.t("settings.clearConfirm"))) return;

    function finish() {
      try { localStorage.setItem("joudada.intro_seen", "1"); } catch (e) {}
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
    initNotifications();

    const pwForm = el("password-form");
    if (pwForm) pwForm.addEventListener("submit", savePassword);

    const langBtn = el("settings-lang-btn");
    if (langBtn) {
      langBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        const drop = el("settings-lang-dropdown");
        if (!drop) return;
        const open = !drop.classList.contains("is-open");
        drop.classList.toggle("is-open", open);
        langBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    document.addEventListener("click", function (event) {
      const menu = el("settings-lang-menu");
      if (menu && !menu.contains(event.target)) closeLangMenu();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeLangMenu();
    });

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

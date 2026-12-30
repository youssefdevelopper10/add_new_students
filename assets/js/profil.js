/* ============================================================
   profil.js — page Profil : informations du compte + statistiques
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const AVATARS = [
    "assets/images/avatars/avatar-1.svg",
    "assets/images/avatars/avatar-2.svg",
    "assets/images/avatars/avatar-3.svg",
    "assets/images/avatars/avatar-4.svg",
    "assets/images/avatars/avatar-5.svg",
    "assets/images/avatars/avatar-6.svg"
  ];
  let currentUser = null;
  let unreadCount = 0;
  let pendingAvatar = "";
  let modalEl = null;
  let savingAvatar = false;

  function el(id) {
    return document.getElementById(id);
  }

  function t(key) {
    return NS.i18n.t(key);
  }

  function esc(value) {
    return NS.escapeHtml(value == null ? "" : value);
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    try {
      const loc = NS.i18n.locale() === "ar" ? "ar-MA" : NS.i18n.locale() === "en" ? "en-GB" : "fr-FR";
      return d.toLocaleDateString(loc, { day: "2-digit", month: "long", year: "numeric" });
    } catch (e) {
      return String(iso).slice(0, 10);
    }
  }

  function avatarOf(user) {
    return NS.safeAvatarUrl ? NS.safeAvatarUrl(user && user.avatar) : "";
  }

  function initialOf(user) {
    return esc(((user && (user.name || user.email)) || "?").trim().charAt(0).toUpperCase() || "?");
  }

  function bindHeroActions() {
    const openBtn = el("profile-avatar-open");
    const changeBtn = el("profile-avatar-btn");
    if (openBtn) openBtn.addEventListener("click", openAvatarModal);
    if (changeBtn) changeBtn.addEventListener("click", openAvatarModal);
  }

  function updateAvatarModal() {
    if (!modalEl) return;
    const title = modalEl.querySelector("#avatar-modal-title");
    const sub = modalEl.querySelector("#avatar-modal-sub");
    const uploadBtn = modalEl.querySelector("#avatar-upload-btn");
    const removeBtn = modalEl.querySelector("#avatar-remove-btn");
    const hint = modalEl.querySelector("#avatar-upload-hint");
    const cancelBtn = modalEl.querySelector("#avatar-cancel-btn");
    const saveBtn = modalEl.querySelector("#avatar-save-btn");
    const closeBtn = modalEl.querySelector("[data-avatar-close]");
    if (title) title.textContent = t("profile.avatarTitle");
    if (sub) sub.textContent = t("profile.avatarSubtitle");
    if (uploadBtn) uploadBtn.lastElementChild.textContent = t("profile.avatarUpload");
    if (removeBtn) {
      removeBtn.textContent = t("profile.avatarRemove");
      removeBtn.classList.toggle("hidden", !pendingAvatar);
    }
    if (hint) hint.textContent = t("profile.avatarHint");
    if (cancelBtn) cancelBtn.textContent = t("profile.avatarCancel");
    if (saveBtn) saveBtn.textContent = t("profile.avatarSave");
    if (closeBtn) closeBtn.setAttribute("aria-label", t("common.close"));

    const preview = modalEl.querySelector("#avatar-current-preview");
    const selectedUrl = NS.safeAvatarUrl ? NS.safeAvatarUrl(pendingAvatar) : "";
    if (preview) {
      preview.innerHTML = selectedUrl
        ? '<img src="' + esc(selectedUrl) + '" alt="">'
        : '<span class="avatar-preview-letter">' + initialOf(currentUser) + "</span>";
    }

    const grid = modalEl.querySelector("#avatar-picker-grid");
    if (grid) {
      grid.innerHTML = AVATARS.map(function (path) {
        const active = pendingAvatar === path;
        return (
          '<button class="avatar-choice' + (active ? " is-active" : "") + '" type="button" ' +
          'data-avatar-preset="' + esc(path) + '" aria-pressed="' + (active ? "true" : "false") + '" title="' + esc(t("profile.avatarChoose")) + '">' +
          '<img src="' + esc(path) + '" alt="" width="72" height="72">' +
          (active ? '<span class="avatar-choice-check" aria-hidden="true">' + NS.icons.check + "</span>" : "") +
          "</button>"
        );
      }).join("");
    }
  }

  function closeAvatarModal(force) {
    if (!modalEl || (savingAvatar && !force)) return;
    modalEl.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function openAvatarModal() {
    if (!currentUser) return;
    if (!modalEl) buildAvatarModal();
    pendingAvatar = avatarOf(currentUser);
    const input = modalEl.querySelector("#avatar-file-input");
    if (input) input.value = "";
    updateAvatarModal();
    modalEl.hidden = false;
    document.body.classList.add("modal-open");
    const closeBtn = modalEl.querySelector("[data-avatar-close]");
    if (closeBtn) closeBtn.focus();
  }

  function buildAvatarModal() {
    modalEl = document.createElement("div");
    modalEl.className = "avatar-modal";
    modalEl.id = "avatar-modal";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-labelledby", "avatar-modal-title");
    modalEl.innerHTML =
      '<div class="avatar-modal-card">' +
      '<div class="avatar-modal-head">' +
      '<h2 id="avatar-modal-title"></h2>' +
      '<button class="avatar-modal-close" type="button" data-avatar-close>' + NS.icons.close + "</button>" +
      "</div>" +
      '<p class="muted avatar-modal-sub" id="avatar-modal-sub"></p>' +
      '<div class="avatar-modal-preview" id="avatar-current-preview"></div>' +
      '<div class="avatar-picker-grid" id="avatar-picker-grid"></div>' +
      '<div class="avatar-upload-row">' +
      '<input type="file" id="avatar-file-input" accept="image/png,image/jpeg,image/webp" hidden>' +
      '<button class="btn btn-secondary btn-sm" id="avatar-upload-btn" type="button">' + NS.icons.plus + "<span></span></button>" +
      '<button class="btn btn-ghost btn-sm" id="avatar-remove-btn" type="button"></button>' +
      "</div>" +
      '<p class="hint avatar-upload-hint" id="avatar-upload-hint"></p>' +
      '<div class="avatar-modal-actions">' +
      '<button class="btn btn-secondary btn-sm" id="avatar-cancel-btn" type="button"></button>' +
      '<button class="btn btn-primary btn-sm" id="avatar-save-btn" type="button"></button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", function (event) {
      if (event.target === modalEl || (event.target.closest && event.target.closest("[data-avatar-close]"))) {
        closeAvatarModal();
      }
    });
    modalEl.querySelector("#avatar-picker-grid").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-avatar-preset]");
      if (!btn) return;
      pendingAvatar = btn.getAttribute("data-avatar-preset") || "";
      updateAvatarModal();
    });
    modalEl.querySelector("#avatar-upload-btn").addEventListener("click", function () {
      const input = modalEl.querySelector("#avatar-file-input");
      if (input) input.click();
    });
    modalEl.querySelector("#avatar-file-input").addEventListener("change", onAvatarFileChange);
    modalEl.querySelector("#avatar-remove-btn").addEventListener("click", function () {
      pendingAvatar = "";
      updateAvatarModal();
    });
    modalEl.querySelector("#avatar-cancel-btn").addEventListener("click", function () {
      closeAvatarModal();
    });
    modalEl.querySelector("#avatar-save-btn").addEventListener("click", saveAvatar);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && modalEl && !modalEl.hidden) closeAvatarModal();
    });
  }

  function processAvatarFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\/(png|jpeg|webp)$/i.test(file.type || "")) {
        reject(new Error("format"));
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        reject(new Error("size"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("read"));
      };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () {
          reject(new Error("read"));
        };
        img.onload = function () {
          try {
            const size = 200;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            const side = Math.min(w, h);
            const sx = (w - side) / 2;
            const sy = (h - side) / 2;
            ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
            resolve(canvas.toDataURL("image/jpeg", 0.85));
          } catch (e) {
            reject(new Error("read"));
          }
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  async function onAvatarFileChange(event) {
    const input = event.target;
    const file = input && input.files ? input.files[0] : null;
    if (!file) return;
    try {
      const dataUrl = await processAvatarFile(file);
      pendingAvatar = dataUrl;
      updateAvatarModal();
    } catch (err) {
      const key = err && err.message === "format" ? "profile.avatarFormat" : "profile.avatarUploadError";
      NS.toast(t(key), "error");
    } finally {
      if (input) input.value = "";
    }
  }

  async function saveAvatar() {
    if (!currentUser || savingAvatar) return;
    const saveBtn = modalEl ? modalEl.querySelector("#avatar-save-btn") : null;
    savingAvatar = true;
    if (saveBtn) saveBtn.disabled = true;
    try {
      /* Compatibilité avec l'API Supabase déployée : les avatars prédéfinis sont
         stockés sous l'ancien chemin assets/img/... et réaffichés via assets/images/... */
      const avatarToSend =
        pendingAvatar.indexOf("assets/images/avatars/") === 0
          ? pendingAvatar.replace("assets/images/avatars/", "assets/img/avatars/")
          : pendingAvatar;
      const res = await fetch(NS.apiUrl("/api/auth/profile"), {
        method: "POST",
        credentials: "same-origin",
        headers: NS.authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          name: currentUser.name || "",
          school: currentUser.school || "",
          avatar: avatarToSend
        })
      });
      const data = await res.json().catch(function () {
        return {};
      });
      if (!res.ok) {
        NS.toast((data && data.error) || t("profile.avatarSaveError"), "error");
        return;
      }
      if (data && data.user) {
        currentUser = data.user;
        NS.session.set(currentUser);
      }
      if (NS.refreshHeader) NS.refreshHeader();
      savingAvatar = false;
      closeAvatarModal(true);
      render();
      NS.toast(t("profile.avatarSaved"), "success");
    } catch (err) {
      NS.toast(t("profile.avatarSaveError"), "error");
    } finally {
      savingAvatar = false;
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  function render() {
    const user = currentUser;
    if (!user) return;

    const fiches = NS.data && NS.data.getUserFiches ? NS.data.getUserFiches() : [];
    const favorites = NS.data && NS.data.getFavorites ? NS.data.getFavorites() : [];
    const publicCount = fiches.filter(function (f) {
      return f.visibility === "public";
    }).length;
    const initial = initialOf(user);
    const avatarUrl = avatarOf(user);
    const isAdmin = user.role === "admin";
    const paid = isAdmin || user.paid === true;
    const roleLabel = t(isAdmin ? "profile.role.admin" : "profile.role.teacher");
    const statusLabel = t(paid ? "profile.status.paid" : "profile.status.unpaid");

    const hero = el("profile-hero");
    if (hero) {
      hero.innerHTML =
        '<div class="profile-hero-top">' +
        '<div class="profile-hero-main">' +
        '<h2 dir="auto">' + esc(NS.shortDisplayName(user.name || user.email || "?")) + "</h2>" +
        '<p dir="auto">' + esc(user.email || "") + "</p>" +
        '<div class="profile-badges">' +
        '<span class="badge badge-accent">' + esc(roleLabel) + "</span>" +
        '<span class="badge ' + (paid ? "badge-soft" : "badge-muted") + '">' + esc(statusLabel) + "</span>" +
        "</div>" +
        "</div>" +
        '<button class="profile-avatar-btn" id="profile-avatar-open" type="button" aria-label="' + esc(t("profile.avatarChange")) + '">' +
        '<span class="profile-avatar' + (avatarUrl ? " has-img" : "") + '">' +
        (avatarUrl ? '<img src="' + esc(avatarUrl) + '" alt="">' : initial) +
        "</span>" +
        '<span class="profile-avatar-edit" aria-hidden="true">' + NS.icons.edit + "</span>" +
        "</button>" +
        "</div>" +
        '<div class="profile-hero-actions">' +
        '<a class="btn btn-primary btn-sm" href="settings.html">' + NS.icons.edit + "<span>" + esc(t("profile.edit")) + "</span></a>" +
        '<button class="btn btn-secondary btn-sm" id="profile-avatar-btn" type="button">' + NS.icons.user + "<span>" + esc(t("profile.avatarChange")) + "</span></button>" +
        '<a class="btn btn-secondary btn-sm" href="settings.html">' + NS.icons.gear + "<span>" + esc(t("profile.settings")) + "</span></a>" +
        "</div>";
      bindHeroActions();
    }

    const info = [
      { label: t("profile.name"), value: user.name || "—" },
      { label: t("profile.email"), value: user.email || "—" },
      { label: t("profile.role"), value: roleLabel },
      { label: t("profile.status"), value: statusLabel },
      { label: t("profile.school"), value: user.school || t("profile.schoolNone") },
      { label: t("profile.memberSince"), value: formatDate(user.created_at) || "—" }
    ];
    const infoGrid = el("profile-info-grid");
    if (infoGrid) {
      infoGrid.innerHTML = info
        .map(function (item) {
          return (
            '<div class="profile-info"><span>' + esc(item.label) + "</span>" +
            '<strong dir="auto">' + esc(item.value) + "</strong></div>"
          );
        })
        .join("");
    }

    const stats = [
      { icon: NS.icons.file, value: fiches.length, label: t("profile.stat.fiches") },
      { icon: NS.icons.library, value: publicCount, label: t("profile.stat.public") },
      { icon: NS.icons.star, value: favorites.length, label: t("profile.stat.favorites") },
      { icon: NS.icons.bell, value: unreadCount, label: t("profile.stat.unread") }
    ];
    const statsGrid = el("profile-stats");
    if (statsGrid) {
      statsGrid.innerHTML = stats
        .map(function (stat) {
          return (
            '<div class="profile-stat">' + stat.icon +
            "<strong>" + esc(String(stat.value)) + "</strong>" +
            "<span>" + esc(stat.label) + "</span></div>"
          );
        })
        .join("");
    }

  }

  async function init() {
    const user = await NS.ensureSession();
    if (!user) {
      window.location.href = "auth.html";
      return;
    }
    currentUser = user;
    render();

    document.addEventListener("joudada:locale", function () {
      render();
      if (modalEl && !modalEl.hidden) updateAvatarModal();
    });
    document.addEventListener("joudada:fiches-synced", render);

    if (typeof fetch === "function" && window.location.protocol !== "file:") {
      try {
        const res = await fetch(NS.apiUrl("/api/auth/me"), {
          credentials: "same-origin",
          headers: NS.authHeaders()
        });
        const data = await res.json().catch(function () {
          return null;
        });
        if (data && data.user) {
          currentUser = data.user;
          NS.session.set(currentUser);
          render();
        }
      } catch (e) {}

      try {
        const res = await fetch(NS.apiUrl("/api/notifications"), {
          credentials: "same-origin",
          headers: NS.authHeaders()
        });
        const data = await res.json().catch(function () {
          return null;
        });
        if (data) {
          unreadCount =
            typeof data.unread_count === "number"
              ? data.unread_count
              : (Array.isArray(data.notifications) ? data.notifications : []).filter(function (n) {
                  return !n.read_at;
                }).length;
          NS.updateMessageBadges(unreadCount);
          render();
        }
      } catch (e) {}
    }
  }

  NS.ready(init);
})();

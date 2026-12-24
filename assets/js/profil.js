/* ============================================================
   profil.js — page Profil : informations du compte + statistiques
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  let currentUser = null;
  let unreadCount = 0;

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

  function render() {
    const user = currentUser;
    if (!user) return;

    const fiches = NS.data && NS.data.getUserFiches ? NS.data.getUserFiches() : [];
    const favorites = NS.data && NS.data.getFavorites ? NS.data.getFavorites() : [];
    const publicCount = fiches.filter(function (f) {
      return f.visibility === "public";
    }).length;
    const initial = esc((user.name || user.email || "?").trim().charAt(0).toUpperCase() || "?");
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
        '<span class="profile-avatar">' + initial + "</span>" +
        "</div>" +
        '<div class="profile-hero-actions">' +
        '<a class="btn btn-primary btn-sm" href="settings.html">' + NS.icons.edit + "<span>" + esc(t("profile.edit")) + "</span></a>" +
        '<a class="btn btn-secondary btn-sm" href="settings.html">' + NS.icons.gear + "<span>" + esc(t("profile.settings")) + "</span></a>" +
        "</div>";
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

    document.addEventListener("joudada:locale", render);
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

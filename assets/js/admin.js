/* ============================================================
   admin.js — interface d'administration Fiches.ma
   Tableau de bord, utilisateurs, fiches, réglages du site.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const esc = NS.escapeHtml;

  const state = {
    stats: null,
    users: [],
    fiches: [],
    settings: null,
    tab: "overview",
    userSearch: "",
    ficheSearch: "",
    ficheVisibility: "all"
  };

  function el(id) {
    return document.getElementById(id);
  }

  function fmt(value) {
    return Number(value || 0).toLocaleString("fr-FR");
  }

  function formatDate(iso, withTime) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    try {
      return d.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }) + (withTime
        ? " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
        : "");
    } catch (e) {
      return String(iso).slice(0, 10);
    }
  }

  async function api(path, options) {
    const opts = options || {};
    const headers = NS.authHeaders(opts.body !== undefined ? { "Content-Type": "application/json" } : {});
    const response = await fetch(NS.apiUrl("/api" + path), {
      method: opts.method || "GET",
      credentials: "same-origin",
      headers: headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
    });
    const data = await response.json().catch(function () {
      return null;
    });
    if (!response.ok) {
      const error = new Error((data && data.error) || "Erreur serveur (" + response.status + ")");
      error.status = response.status;
      error.code = data && data.code;
      throw error;
    }
    return data;
  }

  function showDenied() {
    const denied = el("admin-denied");
    const content = el("admin-content");
    if (denied) denied.classList.remove("hidden");
    if (content) content.classList.add("hidden");
  }

  function showContent() {
    const denied = el("admin-denied");
    const content = el("admin-content");
    if (denied) denied.classList.add("hidden");
    if (content) content.classList.remove("hidden");
  }

  function toast(message, type) {
    if (NS.toast) NS.toast(message, type || "success");
  }

  // ---------- Statistiques ----------
  function renderStats() {
    const host = el("admin-stats");
    if (!host || !state.stats) return;
    const s = state.stats;
    const cards = [
      {
        label: "Utilisateurs",
        value: fmt(s.usersCount),
        sub: fmt(s.adminsCount) + " admin · " + fmt(s.suspendedCount) + " suspendu(s)"
      },
      {
        label: "Fiches",
        value: fmt(s.fichesCount),
        sub: fmt(s.publicFichesCount) + " publique(s)"
      },
      {
        label: "Générations IA",
        value: fmt(s.generationsCount),
        sub: fmt(s.generationsToday) + " aujourd'hui · " + fmt(s.generationsWeek) + " sur 7 jours"
      },
      {
        label: "Tokens consommés",
        value: fmt(s.tokens ? s.tokens.total : 0),
        sub: "Entrée " + fmt(s.tokens ? s.tokens.prompt : 0) +
          " · Sortie " + fmt(s.tokens ? s.tokens.completion : 0) +
          " · Cache " + fmt(s.tokens ? s.tokens.cached : 0)
      },
      {
        label: "Coût estimé",
        value: "$" + Number(s.costUsd || 0).toFixed(4),
        sub: "≈ " + Number(s.costMad || 0).toFixed(2) + " MAD (estimation DeepSeek)"
      }
    ];
    host.innerHTML = cards
      .map(function (c) {
        return (
          '<div class="admin-stat">' +
          '<span class="admin-stat-label">' + esc(c.label) + "</span>" +
          '<strong class="admin-stat-value">' + esc(c.value) + "</strong>" +
          '<span class="admin-stat-sub">' + esc(c.sub) + "</span>" +
          "</div>"
        );
      })
      .join("");
  }

  function renderOverview() {
    const chart = el("admin-chart");
    const body = el("admin-recent-body");
    if (!state.stats) return;

    const series = state.stats.series || [];
    const max = Math.max.apply(null, [1].concat(series.map(function (d) { return d.count; })));
    if (chart) {
      chart.innerHTML = series
        .map(function (d) {
          const h = d.count ? Math.max(4, Math.round((d.count / max) * 100)) : 0;
          return (
            '<div class="admin-bar-col" title="' + esc(d.date + " : " + d.count + " génération(s)") + '">' +
            '<span class="admin-bar-count">' + (d.count ? d.count : "") + "</span>" +
            '<span class="admin-bar' + (d.count ? "" : " is-zero") + '" style="height:' + (d.count ? h : 3) + 'px"></span>' +
            '<span class="admin-bar-label">' + esc(d.label) + "</span>" +
            "</div>"
          );
        })
        .join("");
    }

    const recent = state.stats.recent || [];
    if (body) {
      body.innerHTML = recent.length
        ? recent
            .map(function (g) {
              const ok = g.status !== "error";
              return (
                "<tr>" +
                '<td class="nowrap">' + esc(formatDate(g.created_at, true)) + "</td>" +
                '<td class="cell-main">' + esc(g.user || "Invité") + "</td>" +
                "<td>" + esc(g.model || "—") + "</td>" +
                '<td class="nowrap">' + fmt(g.total_tokens) +
                ' <span class="cell-sub">(' + fmt(g.prompt_tokens) + " + " + fmt(g.completion_tokens) + ")</span></td>" +
                '<td><span class="admin-chip ' + (ok ? "admin-chip-ok" : "admin-chip-off") + '">' +
                (ok ? "OK" : "Erreur") + "</span></td>" +
                "</tr>"
              );
            })
            .join("")
        : '<tr><td class="cell-empty" colspan="5">Aucune génération enregistrée pour le moment.</td></tr>';
    }
  }

  // ---------- Utilisateurs ----------
  function currentUserId() {
    const user = NS.session.get();
    return user && user.id ? String(user.id) : "";
  }

  function renderUsers() {
    const body = el("admin-users-body");
    if (!body) return;
    const q = state.userSearch.trim().toLowerCase();
    const me = currentUserId();
    const list = state.users.filter(function (u) {
      if (!q) return true;
      return [u.name, u.email, u.school].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      body.innerHTML = '<tr><td class="cell-empty" colspan="7">Aucun utilisateur trouvé.</td></tr>';
      return;
    }
    body.innerHTML = list
      .map(function (u) {
        const isMe = String(u.id) === me;
        const isAdmin = u.role === "admin";
        const actions = isMe
          ? '<span class="cell-sub">Compte administrateur actuel</span>'
          : '<div class="admin-actions">' +
            '<button class="btn btn-secondary" type="button" data-action="role">' +
            (isAdmin ? "Retirer admin" : "Promouvoir admin") + "</button>" +
            '<button class="btn btn-secondary" type="button" data-action="suspend">' +
            (u.suspended ? "Réactiver" : "Suspendre") + "</button>" +
            '<button class="btn btn-secondary" type="button" data-action="password">Mot de passe</button>' +
            '<button class="btn btn-danger" type="button" data-action="delete">Supprimer</button>' +
            "</div>";
        return (
          '<tr data-id="' + esc(u.id) + '">' +
          '<td><div class="cell-main">' + esc(u.name || "—") + "</div>" +
          '<div class="cell-sub">' + esc(u.email || "") + "</div></td>" +
          '<td>' + esc(u.school || "—") + "</td>" +
          '<td><span class="admin-chip ' + (isAdmin ? "admin-chip-admin" : "admin-chip-teacher") + '">' +
          (isAdmin ? "Admin" : "Professeur") + "</span></td>" +
          '<td><span class="admin-chip ' + (u.suspended ? "admin-chip-off" : "admin-chip-ok") + '">' +
          (u.suspended ? "Suspendu" : "Actif") + "</span></td>" +
          '<td class="nowrap">' + fmt(u.fiches_count) + "</td>" +
          '<td class="nowrap">' + esc(formatDate(u.created_at)) + "</td>" +
          "<td>" + actions + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  async function refreshUsers() {
    const data = await api("/admin/users");
    state.users = data.users || [];
    renderUsers();
  }

  // ---------- Fiches ----------
  const DESIGN_LABELS = { classic: "Classique", modern: "Moderne", minimal: "Minimal", royal: "Prestigieux" };

  function ficheMeta(f) {
    return (f && f.content && f.content.meta) || {};
  }

  function renderFiches() {
    const body = el("admin-fiches-body");
    if (!body) return;
    const q = state.ficheSearch.trim().toLowerCase();
    const vis = state.ficheVisibility;
    const list = state.fiches.filter(function (f) {
      if (vis !== "all" && f.visibility !== vis) return false;
      if (!q) return true;
      const m = ficheMeta(f);
      const blob = [
        m.title,
        m.level,
        m.subject,
        m.unit,
        f.author,
        f.author_email,
        f.id
      ].join(" ").toLowerCase();
      return blob.indexOf(q) >= 0;
    });
    if (!list.length) {
      body.innerHTML = '<tr><td class="cell-empty" colspan="7">Aucune fiche trouvée.</td></tr>';
      return;
    }
    body.innerHTML = list
      .map(function (f) {
        const m = ficheMeta(f);
        const isPublic = f.visibility === "public";
        const levelLabel = NS.i18n.t("levels." + m.level);
        const subjectLabel = NS.i18n.t("subjects." + m.subject);
        return (
          '<tr data-id="' + esc(f.id) + '">' +
          '<td><div class="cell-main" dir="auto">' + esc(m.title || "Sans titre") + "</div>" +
          '<div class="cell-sub">' + esc(f.id) + "</div></td>" +
          '<td><div class="cell-main">' + esc(f.author || "—") + "</div>" +
          '<div class="cell-sub">' + esc(f.author_email || "") + "</div></td>" +
          "<td>" + esc(levelLabel) + " · " + esc(subjectLabel) + "</td>" +
          '<td class="nowrap"><span class="admin-dot" style="--dot:' + esc(f.color || "#6A3D9A") + '"></span>' +
          esc(DESIGN_LABELS[f.design] || f.design || "Classique") + "</td>" +
          '<td><span class="admin-chip ' + (isPublic ? "admin-chip-public" : "admin-chip-private") + '">' +
          (isPublic ? "Publique" : "Privée") + "</span></td>" +
          '<td class="nowrap">' + esc(formatDate(f.updated_at || f.created_at)) + "</td>" +
          '<td><div class="admin-actions">' +
          '<button class="btn btn-secondary" type="button" data-action="view">Voir</button>' +
          '<button class="btn btn-secondary" type="button" data-action="visibility">' +
          (isPublic ? "Rendre privée" : "Publier") + "</button>" +
          '<button class="btn btn-danger" type="button" data-action="delete">Supprimer</button>' +
          "</div></td>" +
          "</tr>"
        );
      })
      .join("");
  }

  async function refreshFiches() {
    const data = await api("/admin/fiches");
    state.fiches = data.fiches || [];
    renderFiches();
  }

  function openPreview(fiche) {
    const modal = el("admin-preview");
    const body = el("admin-preview-body");
    if (!modal || !body) return;
    body.innerHTML = NS.affiche.render(fiche);
    body.scrollTop = 0;
    modal.hidden = false;
    document.body.classList.add("modal-open");
  }

  function closePreview() {
    const modal = el("admin-preview");
    const body = el("admin-preview-body");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (body) body.innerHTML = "";
  }

  // ---------- Réglages ----------
  function fillSettings() {
    const s = state.settings;
    if (!s) return;
    if (el("set-ai-enabled")) el("set-ai-enabled").checked = s.ai_enabled !== false;
    if (el("set-limit")) el("set-limit").value = s.generate_limit_per_hour || 30;
    if (el("set-design")) el("set-design").value = s.default_design || "classic";
    if (el("set-color")) el("set-color").value = s.default_color || "#6A3D9A";
    if (el("set-color-code")) el("set-color-code").textContent = (s.default_color || "#6A3D9A").toUpperCase();
    if (el("set-announcement")) el("set-announcement").value = s.announcement || "";
  }

  // ---------- Onglets ----------
  function setTab(tab) {
    state.tab = tab;
    Array.prototype.forEach.call(document.querySelectorAll(".admin-tab"), function (b) {
      const active = b.getAttribute("data-tab") === tab;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".admin-panel"), function (p) {
      p.classList.toggle("hidden", p.id !== "panel-" + tab);
    });
  }

  // ---------- Chargement ----------
  async function loadAll() {
    try {
      const results = await Promise.all([
        api("/admin/stats"),
        api("/admin/users"),
        api("/admin/fiches"),
        api("/admin/settings")
      ]);
      state.stats = results[0];
      state.users = results[1].users || [];
      state.fiches = results[2].fiches || [];
      state.settings = results[3];
      showContent();
      renderStats();
      renderOverview();
      renderUsers();
      renderFiches();
      fillSettings();
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        showDenied();
      } else {
        toast((err && err.message) || "Impossible de charger l'administration.", "error");
      }
    }
  }

  async function refreshStats() {
    state.stats = await api("/admin/stats");
    renderStats();
    renderOverview();
  }

  // ---------- Actions ----------
  async function onUsersClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const row = button.closest("tr[data-id]");
    if (!row) return;
    const id = row.getAttribute("data-id");
    const user = state.users.find(function (u) {
      return String(u.id) === String(id);
    });
    if (!user) return;
    const action = button.getAttribute("data-action");
    const label = user.name || user.email || "cet utilisateur";

    try {
      if (action === "role") {
        const next = user.role === "admin" ? "teacher" : "admin";
        if (!window.confirm("Changer le rôle de " + label + " en " + (next === "admin" ? "Administrateur" : "Professeur") + " ?")) return;
        await api("/admin/users/" + encodeURIComponent(id) + "/role", { method: "POST", body: { role: next } });
        toast("Rôle mis à jour.");
        await Promise.all([refreshUsers(), refreshStats()]);
      } else if (action === "suspend") {
        const next = !user.suspended;
        if (!window.confirm((next ? "Suspendre" : "Réactiver") + " le compte de " + label + " ?")) return;
        await api("/admin/users/" + encodeURIComponent(id) + "/suspend", { method: "POST", body: { suspended: next } });
        toast(next ? "Compte suspendu." : "Compte réactivé.");
        await Promise.all([refreshUsers(), refreshStats()]);
      } else if (action === "password") {
        const input = window.prompt("Nouveau mot de passe pour " + label + " (laisser vide pour en générer un automatiquement) :", "");
        if (input === null) return;
        const data = await api("/admin/users/" + encodeURIComponent(id) + "/password", { method: "POST", body: { password: input } });
        window.alert("Nouveau mot de passe de " + label + " :\n\n" + data.password + "\n\nCommunique-le-lui de façon privée.");
        toast("Mot de passe réinitialisé.");
      } else if (action === "delete") {
        if (!window.confirm("Supprimer définitivement le compte de " + label + " et toutes ses fiches ?")) return;
        await api("/admin/users/" + encodeURIComponent(id), { method: "DELETE" });
        toast("Compte supprimé.");
        await Promise.all([refreshUsers(), refreshFiches(), refreshStats()]);
      }
    } catch (err) {
      toast((err && err.message) || "Action impossible.", "error");
    }
  }

  async function onFichesClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const row = button.closest("tr[data-id]");
    if (!row) return;
    const id = row.getAttribute("data-id");
    const fiche = state.fiches.find(function (f) {
      return f.id === id;
    });
    if (!fiche) return;
    const action = button.getAttribute("data-action");
    const title = ficheMeta(fiche).title || "cette fiche";

    try {
      if (action === "view") {
        openPreview(fiche);
      } else if (action === "visibility") {
        const next = fiche.visibility === "public" ? "private" : "public";
        const data = await api("/admin/fiches/" + encodeURIComponent(id), { method: "POST", body: { visibility: next } });
        const index = state.fiches.findIndex(function (f) { return f.id === id; });
        if (index >= 0 && data.fiche) state.fiches[index] = data.fiche;
        renderFiches();
        toast(next === "public" ? "Fiche publiée." : "Fiche rendue privée.");
        await refreshStats();
      } else if (action === "delete") {
        if (!window.confirm("Supprimer définitivement la fiche « " + title + " » ?")) return;
        await api("/admin/fiches/" + encodeURIComponent(id), { method: "DELETE" });
        state.fiches = state.fiches.filter(function (f) { return f.id !== id; });
        renderFiches();
        toast("Fiche supprimée.");
        await refreshStats();
      }
    } catch (err) {
      toast((err && err.message) || "Action impossible.", "error");
    }
  }

  async function onSettingsSubmit(event) {
    event.preventDefault();
    const body = {
      ai_enabled: !!(el("set-ai-enabled") && el("set-ai-enabled").checked),
      generate_limit_per_hour: Number(el("set-limit") ? el("set-limit").value : 30),
      default_design: el("set-design") ? el("set-design").value : "classic",
      default_color: el("set-color") ? el("set-color").value : "#6A3D9A",
      announcement: el("set-announcement") ? el("set-announcement").value.trim() : ""
    };
    const button = el("admin-settings-save");
    if (button) button.disabled = true;
    try {
      state.settings = await api("/admin/settings", { method: "POST", body: body });
      fillSettings();
      toast("Réglages enregistrés.");
      if (NS.loadSiteSettings) NS.loadSiteSettings();
    } catch (err) {
      toast((err && err.message) || "Enregistrement impossible.", "error");
    } finally {
      if (button) button.disabled = false;
    }
  }

  function init() {
    const user = NS.session.get();
    if (!user && !NS.authToken.get()) {
      showDenied();
      return;
    }
    if (typeof fetch !== "function") {
      showDenied();
      return;
    }

    loadAll();

    Array.prototype.forEach.call(document.querySelectorAll(".admin-tab"), function (b) {
      b.addEventListener("click", function () {
        setTab(b.getAttribute("data-tab"));
      });
    });

    const refresh = el("admin-refresh");
    if (refresh) {
      refresh.addEventListener("click", function () {
        refreshStats().catch(function (err) { toast(err.message || "Erreur", "error"); });
      });
    }
    const usersRefresh = el("admin-users-refresh");
    if (usersRefresh) {
      usersRefresh.addEventListener("click", function () {
        refreshUsers().catch(function (err) { toast(err.message || "Erreur", "error"); });
      });
    }
    const fichesRefresh = el("admin-fiches-refresh");
    if (fichesRefresh) {
      fichesRefresh.addEventListener("click", function () {
        refreshFiches().catch(function (err) { toast(err.message || "Erreur", "error"); });
      });
    }

    const userSearch = el("admin-user-search");
    if (userSearch) {
      userSearch.addEventListener("input", function () {
        state.userSearch = userSearch.value || "";
        renderUsers();
      });
    }
    const ficheSearch = el("admin-fiche-search");
    if (ficheSearch) {
      ficheSearch.addEventListener("input", function () {
        state.ficheSearch = ficheSearch.value || "";
        renderFiches();
      });
    }
    const ficheVisibility = el("admin-fiche-visibility");
    if (ficheVisibility) {
      ficheVisibility.addEventListener("change", function () {
        state.ficheVisibility = ficheVisibility.value || "all";
        renderFiches();
      });
    }

    const usersBody = el("admin-users-body");
    if (usersBody) usersBody.addEventListener("click", onUsersClick);
    const fichesBody = el("admin-fiches-body");
    if (fichesBody) fichesBody.addEventListener("click", onFichesClick);

    const settingsForm = el("admin-settings-form");
    if (settingsForm) settingsForm.addEventListener("submit", onSettingsSubmit);
    const colorInput = el("set-color");
    if (colorInput) {
      colorInput.addEventListener("input", function () {
        const code = el("set-color-code");
        if (code) code.textContent = colorInput.value.toUpperCase();
      });
    }

    const closeBtn = el("admin-preview-close");
    if (closeBtn) closeBtn.addEventListener("click", closePreview);
    const preview = el("admin-preview");
    if (preview) {
      preview.addEventListener("click", function (event) {
        if (event.target === preview) closePreview();
      });
    }
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closePreview();
    });
  }

  NS.ready(init);
})();

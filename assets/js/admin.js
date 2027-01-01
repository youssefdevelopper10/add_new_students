/* ============================================================
   admin.js — interface d'administration Fiches.ma (V2)
   Dashboard, utilisateurs, fiches, bibliothèque, messages, réglages.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const esc = NS.escapeHtml;

  const state = {
    stats: null,
    users: [],
    fiches: [],
    library: [],
    notifications: [],
    feed: [],
    settings: null,
    audit: [],
    period: "30",
    tab: "overview",
    userSearch: "",
    ficheSearch: "",
    ficheVisibility: "all",
    previewFiche: null,
    editingId: null
  };

  const DESIGN_LABELS = { classic: "Classique", modern: "Moderne", minimal: "Minimal", royal: "Prestigieux" };
  const ACTION_LABELS = {
    create_user: "Création utilisateur",
    set_role: "Changement de rôle",
    suspend_user: "Suspension",
    unsuspend_user: "Réactivation",
    reset_password: "Réinitialisation mot de passe",
    delete_user: "Suppression utilisateur",
    impersonate: "Connexion en tant que",
    edit_fiche: "Modification fiche",
    delete_fiche: "Suppression fiche",
    library_add: "Ajout bibliothèque",
    library_update: "Modif. bibliothèque",
    library_delete: "Suppression bibliothèque",
    notify: "Message envoyé",
    update_settings: "Réglages modifiés"
  };

  function el(id) {
    return document.getElementById(id);
  }

  function adminAvatarHtml(avatar, name, className) {
    const src = NS.safeAvatarUrl ? NS.safeAvatarUrl(avatar) : "";
    if (src) {
      return '<span class="' + className + ' has-img" aria-hidden="true"><img src="' + esc(src) + '" alt=""></span>';
    }
    const initial = String(name || "?").trim().charAt(0).toUpperCase() || "?";
    return '<span class="' + className + '" aria-hidden="true">' + esc(initial) + "</span>";
  }

  function fmt(value) {
    return Number(value || 0).toLocaleString("fr-FR");
  }

  function formatDate(iso, withTime) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    try {
      return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) +
        (withTime ? " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "");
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
    if (el("admin-denied")) el("admin-denied").classList.remove("hidden");
    if (el("admin-content")) el("admin-content").classList.add("hidden");
  }

  function showContent() {
    if (el("admin-denied")) el("admin-denied").classList.add("hidden");
    if (el("admin-content")) el("admin-content").classList.remove("hidden");
  }

  function toast(message, type) {
    if (NS.toast) NS.toast(message, type || "success");
  }

  function ficheMeta(f) {
    return (f && f.content && f.content.meta) || {};
  }

  // ---------- Statistiques ----------
  function renderStats() {
    const host = el("admin-stats");
    if (!host || !state.stats) return;
    const s = state.stats;
    const cards = [
      { label: "Utilisateurs", value: fmt(s.usersCount), sub: fmt(s.adminsCount) + " admin · " + fmt(s.suspendedCount) + " suspendu(s)" },
      { label: "Fiches", value: fmt(s.fichesCount), sub: fmt(s.publicFichesCount) + " publique(s)" },
      { label: "Générations IA", value: fmt(s.generationsCount), sub: fmt(s.generationsToday) + " aujourd'hui · " + fmt(s.generationsWeek) + " sur 7 j" },
      { label: "Tokens consommés", value: fmt(s.tokens ? s.tokens.total : 0), sub: "Entrée " + fmt(s.tokens ? s.tokens.prompt : 0) + " · Sortie " + fmt(s.tokens ? s.tokens.completion : 0) + " · Cache " + fmt(s.tokens ? s.tokens.cached : 0) },
      { label: "Coût estimé", value: "$" + Number(s.costUsd || 0).toFixed(4), sub: "≈ " + Number(s.costMad || 0).toFixed(2) + " MAD (estimation DeepSeek)" },
      { label: "Visites", value: fmt(s.visits ? s.visits.total : 0), sub: fmt(s.visits ? s.visits.today : 0) + " aujourd'hui · " + fmt(s.visits ? s.visits.week : 0) + " sur 7 j" }
    ];
    host.innerHTML = cards.map(function (c) {
      return '<div class="admin-stat">' +
        '<span class="admin-stat-label">' + esc(c.label) + "</span>" +
        '<strong class="admin-stat-value">' + esc(c.value) + "</strong>" +
        '<span class="admin-stat-sub">' + esc(c.sub) + "</span>" +
        "</div>";
    }).join("");
  }

  function renderOverview() {
    const chart = el("admin-chart");
    const perUserBody = el("admin-peruser-body");
    const recentBody = el("admin-recent-body");
    const auditBody = el("admin-audit-body");
    const periodLabel = el("admin-period-label");
    if (periodLabel && state.stats) {
      periodLabel.textContent = state.period === "7" ? "7 derniers jours" : state.period === "all" ? "depuis le début" : "30 derniers jours";
    }
    if (!state.stats) return;

    if (chart) {
      const series = state.stats.series || [];
      const max = Math.max.apply(null, [1].concat(series.map(function (d) { return d.count; })));
      chart.innerHTML = series.map(function (d) {
        const h = d.count ? Math.max(4, Math.round((d.count / max) * 100)) : 0;
        const tip = d.date + " : " + d.count + " génération(s), $" + Number(d.costUsd || 0).toFixed(4);
        return '<div class="admin-bar-col" title="' + esc(tip) + '">' +
          '<span class="admin-bar-count">' + (d.count ? d.count : "") + "</span>" +
          '<span class="admin-bar' + (d.count ? "" : " is-zero") + '" style="height:' + (d.count ? h : 3) + 'px"></span>' +
          '<span class="admin-bar-label">' + esc(d.label) + "</span>" +
          "</div>";
      }).join("");
    }

    const pagesBody = el("admin-pages-body");
    if (pagesBody) {
      const topPages = (state.stats.visits && state.stats.visits.topPages) || [];
      pagesBody.innerHTML = topPages.length
        ? topPages.map(function (p) {
            return '<tr><td class="cell-main">' + esc(p.path) + '</td><td class="nowrap">' + fmt(p.count) + "</td></tr>";
          }).join("")
        : '<tr><td class="cell-empty" colspan="2">Aucune visite enregistrée sur cette période.</td></tr>';
    }

    if (perUserBody) {
      const perUser = state.stats.perUser || [];
      perUserBody.innerHTML = perUser.length
        ? perUser.map(function (u) {
            return "<tr>" +
              '<td><div class="cell-main">' + esc(u.user || "—") + '</div><div class="cell-sub">' + esc(u.email || "") + "</div></td>" +
              '<td class="nowrap">' + fmt(u.generations) + "</td>" +
              '<td class="nowrap">' + fmt(u.total_tokens) + "</td>" +
              '<td class="nowrap">$' + Number(u.costUsd || 0).toFixed(4) + " <span class=\"cell-sub\">(" + Number(u.costUsd || 0).toFixed(4) * 10 + " MAD)</span></td>" +
              "</tr>";
          }).join("")
        : '<tr><td class="cell-empty" colspan="4">Aucune génération sur cette période.</td></tr>';
    }

    if (recentBody) {
      const recent = state.stats.recent || [];
      recentBody.innerHTML = recent.length
        ? recent.map(function (g) {
            const ok = g.status !== "error";
            return "<tr>" +
              '<td class="nowrap">' + esc(formatDate(g.created_at, true)) + "</td>" +
              '<td class="cell-main">' + esc(g.user || "Invité") + "</td>" +
              "<td>" + esc(g.model || "—") + "</td>" +
              '<td class="nowrap">' + fmt(g.total_tokens) + ' <span class="cell-sub">(' + fmt(g.prompt_tokens) + " + " + fmt(g.completion_tokens) + ")</span></td>" +
              '<td><span class="admin-chip ' + (ok ? "admin-chip-ok" : "admin-chip-off") + '">' + (ok ? "OK" : "Erreur") + "</span></td>" +
              "</tr>";
          }).join("")
        : '<tr><td class="cell-empty" colspan="5">Aucune génération sur cette période.</td></tr>';
    }

    if (auditBody) {
      const logs = state.audit || [];
      auditBody.innerHTML = logs.length
        ? logs.slice(0, 40).map(function (l) {
            const detail = l.details && Object.keys(l.details).length ? JSON.stringify(l.details) : "";
            return "<tr>" +
              '<td class="nowrap">' + esc(formatDate(l.created_at, true)) + "</td>" +
              '<td class="cell-main">' + esc(ACTION_LABELS[l.action] || l.action || "—") + "</td>" +
              '<td class="cell-sub">' + esc(String(l.target || l.admin_email || "").slice(0, 24)) + "</td>" +
              '<td class="cell-sub">' + esc(detail.slice(0, 90)) + "</td>" +
              "</tr>";
          }).join("")
        : '<tr><td class="cell-empty" colspan="4">Aucune action enregistrée.</td></tr>';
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
      body.innerHTML = '<tr><td class="cell-empty" colspan="8">Aucun utilisateur trouvé.</td></tr>';
      return;
    }
    body.innerHTML = list.map(function (u) {
      const isMe = String(u.id) === me;
      const isAdmin = u.role === "admin";
      const isPaid = isAdmin || u.paid === true;
      const actions = isMe
        ? '<span class="cell-sub">Compte administrateur actuel</span>'
        : '<div class="admin-actions">' +
          '<button class="btn btn-secondary" type="button" data-action="details">Détails</button>' +
          '<button class="btn btn-secondary" type="button" data-action="impersonate">Devenir</button>' +
          '<button class="btn btn-secondary" type="button" data-action="paid">' + (isPaid ? "Retirer paiement" : "Marquer payé") + "</button>" +
          '<button class="btn btn-secondary" type="button" data-action="suspend">' + (u.suspended ? "Réactiver" : "Suspendre") + "</button>" +
          '<button class="btn btn-secondary" type="button" data-action="password">Mot de passe</button>' +
          '<button class="btn btn-danger" type="button" data-action="delete">Supprimer</button>' +
          "</div>";
      return '<tr data-id="' + esc(u.id) + '">' +
        '<td><div class="admin-user-cell">' + adminAvatarHtml(u.avatar, u.name || u.email, "admin-user-avatar") +
        '<div><div class="cell-main">' + esc(u.name || "—") + '</div><div class="cell-sub">' + esc(u.email || "") + "</div></div></div></td>" +
        "<td>" + esc(u.school || "—") + "</td>" +
        '<td><span class="admin-chip ' + (isAdmin ? "admin-chip-admin" : "admin-chip-teacher") + '">' + (isAdmin ? "Admin" : "Professeur") + "</span></td>" +
        '<td><span class="admin-chip ' + (u.suspended ? "admin-chip-off" : "admin-chip-ok") + '">' + (u.suspended ? "Suspendu" : "Actif") + "</span></td>" +
        '<td><span class="admin-chip ' + (isPaid ? "admin-chip-ok" : "admin-chip-off") + '">' + (isPaid ? "Payé / activé" : "Non payé") + "</span></td>" +
        '<td class="nowrap">' + fmt(u.fiches_count) + "</td>" +
        '<td class="nowrap">' + esc(formatDate(u.created_at)) + "</td>" +
        "<td>" + actions + "</td>" +
        "</tr>";
    }).join("");
    fillNotifyTargets();
  }

  async function refreshUsers() {
    const data = await api("/admin/users");
    state.users = data.users || [];
    renderUsers();
  }

  // ---------- Fiches ----------
  function renderFiches() {
    const body = el("admin-fiches-body");
    if (!body) return;
    const q = state.ficheSearch.trim().toLowerCase();
    const vis = state.ficheVisibility;
    const list = state.fiches.filter(function (f) {
      if (vis !== "all" && f.visibility !== vis) return false;
      if (!q) return true;
      const m = ficheMeta(f);
      return [m.title, m.level, m.subject, m.unit, f.author, f.author_email, f.id].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      body.innerHTML = '<tr><td class="cell-empty" colspan="7">Aucune fiche trouvée.</td></tr>';
      return;
    }
    body.innerHTML = list.map(function (f) {
      const m = ficheMeta(f);
      const isPublic = f.visibility === "public";
      return '<tr data-id="' + esc(f.id) + '">' +
        '<td><div class="cell-main" dir="auto">' + esc(m.title || "Sans titre") + '</div><div class="cell-sub">' + esc(f.id) + "</div></td>" +
        '<td><div class="cell-main">' + esc(f.author || "—") + '</div><div class="cell-sub">' + esc(f.author_email || "") + "</div></td>" +
        "<td>" + esc(NS.i18n.t("levels." + m.level)) + " · " + esc(NS.i18n.t("subjects." + m.subject)) + "</td>" +
        '<td class="nowrap"><span class="admin-dot" style="--dot:' + esc(f.color || "#3b5bfd") + '"></span>' + esc(DESIGN_LABELS[f.design] || f.design || "Classique") + "</td>" +
        '<td><span class="admin-chip ' + (isPublic ? "admin-chip-public" : "admin-chip-private") + '">' + (isPublic ? "Publique" : "Privée") + "</span></td>" +
        '<td class="nowrap">' + esc(formatDate(f.updated_at || f.created_at)) + "</td>" +
        '<td><div class="admin-actions">' +
        '<button class="btn btn-secondary" type="button" data-action="view">Voir</button>' +
        '<button class="btn btn-secondary" type="button" data-action="edit">Modifier</button>' +
        '<button class="btn btn-secondary" type="button" data-action="library">Biblio +</button>' +
        '<button class="btn btn-secondary" type="button" data-action="visibility">' + (isPublic ? "Rendre privée" : "Publier") + "</button>" +
        '<button class="btn btn-danger" type="button" data-action="delete">Supprimer</button>' +
        "</div></td>" +
        "</tr>";
    }).join("");
  }

  async function refreshFiches() {
    const data = await api("/admin/fiches");
    state.fiches = data.fiches || [];
    renderFiches();
  }

  // ---------- Bibliothèque ----------
  function renderLibrary() {
    const body = el("admin-library-body");
    if (!body) return;
    const list = state.library || [];
    if (!list.length) {
      body.innerHTML = '<tr><td class="cell-empty" colspan="6">Aucune fiche officielle. Ajoute-en depuis l\'onglet Fiches → « Biblio + ».</td></tr>';
      return;
    }
    body.innerHTML = list.map(function (f) {
      const m = ficheMeta(f);
      return '<tr data-id="' + esc(f.id) + '">' +
        '<td><div class="cell-main" dir="auto">' + esc(m.title || "Sans titre") + '</div><div class="cell-sub">' + esc(f.id) + "</div></td>" +
        '<td>' + esc(f.author || "Fiches.ma") + "</td>" +
        "<td>" + esc(NS.i18n.t("levels." + m.level)) + " · " + esc(NS.i18n.t("subjects." + m.subject)) + "</td>" +
        '<td><span class="admin-chip ' + (f.featured ? "admin-chip-ok" : "admin-chip-teacher") + '">' + (f.featured ? "À la une" : "Normale") + "</span></td>" +
        '<td class="nowrap">' + esc(formatDate(f.updated_at || f.created_at)) + "</td>" +
        '<td><div class="admin-actions">' +
        '<button class="btn btn-secondary" type="button" data-action="view">Voir</button>' +
        '<button class="btn btn-secondary" type="button" data-action="featured">' + (f.featured ? "Retirer une" : "À la une") + "</button>" +
        '<button class="btn btn-secondary" type="button" data-action="rename">Renommer</button>' +
        '<button class="btn btn-danger" type="button" data-action="delete">Supprimer</button>' +
        "</div></td>" +
        "</tr>";
    }).join("");
  }

  async function refreshLibrary() {
    const data = await api("/admin/library");
    state.library = data.fiches || [];
    renderLibrary();
  }

  // ---------- Messages ----------
  function fillNotifyTargets() {
    const select = el("notif-target");
    if (!select) return;
    const current = select.value || "";
    const me = NS.session.get();
    const recipients = state.users.filter(function (u) {
      return u.role !== "admin" && (!me || String(u.id) !== String(me.id));
    });
    select.innerHTML = '<option value="">Tous les utilisateurs</option>' +
      recipients.map(function (u) {
        return '<option value="' + esc(u.id) + '">' + esc((u.name || "Utilisateur") + " — " + (u.email || "")) + "</option>";
      }).join("");
    if (current) select.value = current;
  }

  function renderNotifications() {
    const body = el("admin-notifications-body");
    if (!body) return;
    const list = state.notifications || [];
    if (!list.length) {
      body.innerHTML = '<tr><td class="cell-empty" colspan="7">Aucun message envoyé.</td></tr>';
      return;
    }
    body.innerHTML = list.map(function (n) {
      const replyCell = n.reply
        ? '<div class="cell-main" style="font-weight:600">' + esc(n.reply) + "</div>" +
          '<div class="cell-sub">' + esc(formatDate(n.replied_at, true)) + "</div>"
        : '<span class="cell-sub">—</span>';
      return "<tr>" +
        '<td class="nowrap">' + esc(formatDate(n.created_at, true)) + "</td>" +
        '<td class="cell-main">' + esc(n.user_name || "Utilisateur") + "</td>" +
        "<td>" + esc(n.title || "") + "</td>" +
        "<td>" + esc(String(n.body || "").slice(0, 100)) + "</td>" +
        "<td>" + replyCell + "</td>" +
        '<td><span class="admin-chip ' + (n.read_at ? "admin-chip-ok" : "admin-chip-teacher") + '">' + (n.read_at ? "Lu" : "Non lu") + "</span></td>" +
        '<td class="nowrap"><button class="msg-delete-btn" type="button" data-delete-notification="' + esc(n.id) + '" aria-label="Supprimer ce message">' +
        NS.icons.trash + "<span>Supprimer</span></button></td>" +
        "</tr>";
    }).join("");
  }

  async function refreshNotifications() {
    const data = await api("/admin/notifications");
    state.notifications = data.notifications || [];
    renderNotifications();
  }

  // ---------- Aperçu / édition fiche ----------
  function openPreview(fiche) {
    const modal = el("admin-preview");
    const body = el("admin-preview-body");
    if (!modal || !body) return;
    state.previewFiche = fiche;
    body.innerHTML = NS.affiche.render(fiche);
    body.scrollTop = 0;
    modal.hidden = false;
    document.body.classList.add("modal-open");
  }

  function closePreview() {
    const modal = el("admin-preview");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (el("admin-preview-body")) el("admin-preview-body").innerHTML = "";
    state.previewFiche = null;
  }

  function openEdit(fiche) {
    const modal = el("admin-edit");
    if (!modal) return;
    state.editingId = fiche.id;
    const m = ficheMeta(fiche);
    const c = fiche.content || {};
    if (el("edit-id")) el("edit-id").value = fiche.id;
    if (el("edit-title")) el("edit-title").value = m.title || "";
    if (el("edit-unit")) el("edit-unit").value = m.unit || "";
    if (el("edit-design")) el("edit-design").value = fiche.design || "classic";
    if (el("edit-color")) el("edit-color").value = fiche.color || "#3b5bfd";
    if (el("edit-color-code")) el("edit-color-code").textContent = (fiche.color || "#3b5bfd").toUpperCase();
    if (el("edit-visibility")) el("edit-visibility").value = fiche.visibility || "public";
    if (el("edit-lecon")) el("edit-lecon").value = c.lecon || "";
    if (el("edit-notes")) el("edit-notes").value = c.notes || "";
    modal.hidden = false;
    document.body.classList.add("modal-open");
  }

  function closeEdit() {
    const modal = el("admin-edit");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    state.editingId = null;
  }

  function closeDetail() {
    const modal = el("admin-detail");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function openDetail(data) {
    const modal = el("admin-detail");
    const body = el("admin-detail-body");
    if (!modal || !body) return;
    const u = data.user || {};
    const s = data.stats || {};
    const tokens = s.tokens || {};
    const fiches = data.fiches || [];
    const isAdmin = u.role === "admin";
    const paid = u.paid || isAdmin;
    const initials = String(u.name || u.email || "?").trim().charAt(0).toUpperCase() || "?";
    const roleLabel = isAdmin ? "Administrateur" : "Professeur";
    const infoRows = [
      ["Nom", esc(u.name || "—")],
      ["E-mail", esc(u.email || "—")],
      ["École", esc(u.school || "—")],
      ["Rôle", '<span class="admin-detail-badge is-role">' + esc(roleLabel) + "</span>"],
      ["Statut", '<span class="admin-detail-badge ' + (u.suspended ? "is-danger" : "is-ok") + '">' + (u.suspended ? "Suspendu" : "Actif") + "</span>"],
      ["Payé / activé", '<span class="admin-detail-badge ' + (paid ? "is-ok" : "is-muted") + '">' + (paid ? "Oui" : "Non") + "</span>"],
      ["Inscription", esc(formatDate(u.created_at))],
      ["Dernière connexion", u.last_sign_in_at ? esc(formatDate(u.last_sign_in_at, true)) : "—"]
    ];
    if (u.suspended && u.blocked_message) infoRows.push(["Message de blocage", esc(u.blocked_message)]);
    const fichesHtml = fiches.length
      ? '<div class="admin-detail-table-wrap"><table class="admin-detail-table admin-detail-fiches">' +
        "<thead><tr><th>Titre</th><th>Date</th><th>Visibilité</th><th></th></tr></thead><tbody>" +
        fiches.map(function (f) {
          const m = ficheMeta(f);
          return (
            "<tr>" +
            "<td><strong>" + esc(m.title || "Sans titre") + "</strong></td>" +
            "<td>" + esc(formatDate(f.updated_at || f.created_at)) + "</td>" +
            '<td><span class="admin-detail-badge ' + (f.visibility === "public" ? "is-ok" : "is-muted") + '">' +
            (f.visibility === "public" ? "Publique" : "Privée") + "</span></td>" +
            '<td class="admin-detail-action"><button class="btn btn-secondary btn-sm" type="button" data-detail-view="' + esc(f.id) + '">Voir</button></td>' +
            "</tr>"
          );
        }).join("") +
        "</tbody></table></div>"
      : '<p class="hint">Aucune fiche.</p>';
    body.innerHTML =
      '<div class="admin-detail-card">' +
      '<div class="admin-detail-hero">' +
      adminAvatarHtml(u.avatar, u.name || u.email, "admin-detail-avatar") +
      '<div class="admin-detail-hero-text">' +
      "<strong>" + esc(u.name || "—") + "</strong>" +
      "<span>" + esc(u.email || "") + "</span>" +
      "</div>" +
      '<div class="admin-detail-hero-badges">' +
      '<span class="admin-detail-badge is-role">' + esc(roleLabel) + "</span>" +
      '<span class="admin-detail-badge ' + (u.suspended ? "is-danger" : "is-ok") + '">' + (u.suspended ? "Suspendu" : "Actif") + "</span>" +
      '<span class="admin-detail-badge ' + (paid ? "is-ok" : "is-muted") + '">' + (paid ? "Payé / activé" : "Non payé") + "</span>" +
      "</div>" +
      "</div>" +
      '<div class="admin-detail-block">' +
      '<h3 class="admin-detail-section">Informations du compte</h3>' +
      '<div class="admin-detail-table-wrap"><table class="admin-detail-table"><tbody>' +
      infoRows.map(function (row) {
        return "<tr><th>" + row[0] + "</th><td>" + row[1] + "</td></tr>";
      }).join("") +
      "</tbody></table></div>" +
      "</div>" +
      '<div class="admin-detail-block">' +
      '<h3 class="admin-detail-section">Activité &amp; statistiques</h3>' +
      '<div class="admin-detail-table-wrap"><table class="admin-detail-table"><tbody>' +
      "<tr><th>Générations</th><td><strong>" + fmt(s.generations) + "</strong></td></tr>" +
      "<tr><th>Tokens</th><td><strong>" + fmt(tokens.total) + '</strong><span class="admin-detail-note">Entrée ' + fmt(tokens.prompt) + " · Sortie " + fmt(tokens.completion) + "</span></td></tr>" +
      "<tr><th>Coût estimé</th><td><strong>$" + Number(s.costUsd || 0).toFixed(4) + '</strong><span class="admin-detail-note">≈ ' + (Number(s.costUsd || 0) * 10).toFixed(2) + " MAD</span></td></tr>" +
      "</tbody></table></div>" +
      "</div>" +
      '<div class="admin-detail-block">' +
      '<h3 class="admin-detail-section">Fiches (' + fiches.length + ")</h3>" +
      fichesHtml +
      "</div>" +
      "</div>";
    body._fiches = fiches;
    modal.hidden = false;
    document.body.classList.add("modal-open");
  }

  // ---------- Réglages ----------
  function fillSettings() {
    const s = state.settings;
    if (!s) return;
    if (el("set-ai-enabled")) el("set-ai-enabled").checked = s.ai_enabled !== false;
    if (el("set-ai-model")) el("set-ai-model").value = s.ai_model || "deepseek-chat";
    if (el("set-local-fallback")) el("set-local-fallback").checked = s.allow_local_fallback !== false;
    if (el("set-limit")) el("set-limit").value = s.generate_limit_per_hour || 30;
    if (el("set-user-limit")) el("set-user-limit").value = s.user_limit_per_hour || 20;
    if (el("set-signups-enabled")) el("set-signups-enabled").checked = s.signups_enabled !== false;
    if (el("set-maintenance-mode")) el("set-maintenance-mode").checked = s.maintenance_mode === true;
    if (el("set-maintenance-message")) el("set-maintenance-message").value = s.maintenance_message || "";
    if (el("set-design")) el("set-design").value = s.default_design || "classic";
    if (el("set-color")) el("set-color").value = s.default_color || "#3b5bfd";
    if (el("set-color-code")) el("set-color-code").textContent = (s.default_color || "#3b5bfd").toUpperCase();
    if (el("set-site-name")) el("set-site-name").value = s.site_name || "Fiches.ma";
    if (el("set-site-color")) el("set-site-color").value = s.site_color || "#3b5bfd";
    if (el("set-site-color-code")) el("set-site-color-code").textContent = (s.site_color || "#3b5bfd").toUpperCase();
    if (el("set-site-tagline")) el("set-site-tagline").value = s.site_tagline || "";
    if (el("set-announcement")) el("set-announcement").value = s.announcement || "";
    if (el("set-analytics-enabled")) el("set-analytics-enabled").checked = s.analytics_enabled !== false;
    if (el("set-payment-required")) el("set-payment-required").checked = s.payment_required !== false;
    if (el("set-payment-message")) el("set-payment-message").value = s.payment_message || "";
    if (el("set-payment-url")) el("set-payment-url").value = s.payment_url || "";
    if (el("set-turnstile-site")) el("set-turnstile-site").value = s.turnstile_site_key || "";
    if (el("set-turnstile-secret")) el("set-turnstile-secret").value = "";
    if (el("turnstile-config-note")) {
      el("turnstile-config-note").textContent = s.turnstile_configured
        ? "Une clé secrète Turnstile est déjà configurée (laisser vide pour la conserver)."
        : "Non configuré : un piège anti-robot simple et une limite d'inscriptions sont utilisés.";
    }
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
  async function refreshStats() {
    state.stats = await api("/admin/stats?period=" + encodeURIComponent(state.period));
    renderStats();
    renderOverview();
  }

  async function refreshAudit() {
    const data = await api("/admin/audit");
    state.audit = data.logs || [];
    renderOverview();
  }

  async function loadAll() {
    try {
      const results = await Promise.all([
        api("/admin/stats?period=" + encodeURIComponent(state.period)),
        api("/admin/users"),
        api("/admin/fiches"),
        api("/admin/settings"),
        api("/admin/library"),
        api("/admin/notifications"),
        api("/admin/audit"),
        api("/feed")
      ]);
      state.stats = results[0];
      state.users = results[1].users || [];
      state.fiches = results[2].fiches || [];
      state.settings = results[3];
      state.library = results[4].fiches || [];
      state.notifications = results[5].notifications || [];
      state.audit = results[6].logs || [];
      state.feed = results[7].posts || [];
      showContent();
      renderStats();
      renderOverview();
      renderUsers();
      renderFiches();
      renderLibrary();
      renderNotifications();
      renderFeedAdmin();
      fillSettings();
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) showDenied();
      else toast((err && err.message) || "Impossible de charger l'administration.", "error");
    }
  }

  // ---------- Actions utilisateurs ----------
  async function onUsersClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const row = button.closest("tr[data-id]");
    if (!row) return;
    const id = row.getAttribute("data-id");
    const user = state.users.find(function (u) { return String(u.id) === String(id); });
    if (!user) return;
    const action = button.getAttribute("data-action");
    const label = user.name || user.email || "cet utilisateur";
    try {
      if (action === "details") {
        const data = await api("/admin/users/" + encodeURIComponent(id) + "/details");
        openDetail(data);
      } else if (action === "impersonate") {
        if (!window.confirm("Ouvrir une session en tant que " + label + " ?\nUn bouton « Revenir admin » apparaîtra en haut du site pour revenir à ton compte.")) return;
        const data = await api("/admin/users/" + encodeURIComponent(id) + "/impersonate", { method: "POST", body: {} });
        localStorage.setItem("joudada.admin_backup", JSON.stringify({
          token: NS.authToken.get(),
          user: NS.session.get()
        }));
        NS.authToken.set(data.token);
        NS.session.set(data.user);
        window.location.href = "mes-fiches.html";
      } else if (action === "paid") {
        const next = !(user.role === "admin" || user.paid === true);
        if (!window.confirm(next ? "Marquer " + label + " comme payé / activé ?" : "Retirer l'accès payé de " + label + " ?")) return;
        await api("/admin/users/" + encodeURIComponent(id) + "/paid", { method: "POST", body: { paid: next } });
        toast(next ? "Compte marqué payé / activé." : "Accès payé retiré.");
        await Promise.all([refreshUsers(), refreshStats(), refreshAudit()]);
      } else if (action === "role") {
        const next = user.role === "admin" ? "teacher" : "admin";
        if (!window.confirm("Changer le rôle de " + label + " en " + (next === "admin" ? "Administrateur" : "Professeur") + " ?")) return;
        await api("/admin/users/" + encodeURIComponent(id) + "/role", { method: "POST", body: { role: next } });
        toast("Rôle mis à jour.");
        await Promise.all([refreshUsers(), refreshStats(), refreshAudit()]);
      } else if (action === "suspend") {
        const next = !user.suspended;
        let message = "";
        if (next) {
          const input = window.prompt("Message affiché sur l'écran violet de blocage de " + label + " :", "Votre compte a été bloqué par l'administrateur.");
          if (input === null) return;
          message = input;
          if (!window.confirm("Confirmer le blocage de " + label + " ? Il n'aura plus accès au site.")) return;
        } else if (!window.confirm("Réactiver le compte de " + label + " ?")) {
          return;
        }
        await api("/admin/users/" + encodeURIComponent(id) + "/suspend", { method: "POST", body: { suspended: next, message: message } });
        toast(next ? "Compte bloqué." : "Compte réactivé.");
        await Promise.all([refreshUsers(), refreshStats(), refreshAudit()]);
      } else if (action === "password") {
        const input = window.prompt("Nouveau mot de passe pour " + label + " (laisser vide pour en générer un automatiquement) :", "");
        if (input === null) return;
        const data = await api("/admin/users/" + encodeURIComponent(id) + "/password", { method: "POST", body: { password: input } });
        window.alert("Nouveau mot de passe de " + label + " :\n\n" + data.password + "\n\nCommunique-le-lui de façon privée.");
        toast("Mot de passe réinitialisé.");
        await refreshAudit();
      } else if (action === "delete") {
        if (!window.confirm("Supprimer définitivement le compte de " + label + " et toutes ses fiches ?")) return;
        await api("/admin/users/" + encodeURIComponent(id), { method: "DELETE" });
        toast("Compte supprimé.");
        await Promise.all([refreshUsers(), refreshFiches(), refreshStats(), refreshAudit()]);
      }
    } catch (err) {
      toast((err && err.message) || "Action impossible.", "error");
    }
  }

  async function onCreateUserSubmit(event) {
    event.preventDefault();
    const body = {
      name: (el("new-user-name") ? el("new-user-name").value || "" : "").trim(),
      email: (el("new-user-email") ? el("new-user-email").value || "" : "").trim(),
      password: (el("new-user-password") ? el("new-user-password").value || "" : "").trim(),
      school: (el("new-user-school") ? el("new-user-school").value || "" : "").trim(),
      role: el("new-user-role") ? el("new-user-role").value : "teacher",
      paid: !!(el("new-user-paid") && el("new-user-paid").checked)
    };
    if (body.name.length < 2) return toast("Nom requis.", "error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return toast("E-mail invalide.", "error");
    if (body.password.length < 6) return toast("Mot de passe trop court (6 min.).", "error");
    try {
      await api("/admin/users", { method: "POST", body: body });
      toast("Compte créé.");
      if (el("admin-create-user-form")) el("admin-create-user-form").classList.add("hidden");
      if (el("admin-create-user-form")) el("admin-create-user-form").reset();
      await Promise.all([refreshUsers(), refreshStats(), refreshAudit()]);
    } catch (err) {
      toast((err && err.message) || "Création impossible.", "error");
    }
  }

  // ---------- Actions fiches ----------
  async function onFichesClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const row = button.closest("tr[data-id]");
    if (!row) return;
    const id = row.getAttribute("data-id");
    const fiche = state.fiches.find(function (f) { return f.id === id; });
    if (!fiche) return;
    const action = button.getAttribute("data-action");
    const title = ficheMeta(fiche).title || "cette fiche";
    try {
      if (action === "view") {
        openPreview(fiche);
      } else if (action === "edit") {
        openEdit(fiche);
      } else if (action === "library") {
        await api("/admin/library", { method: "POST", body: { fiche_id: id } });
        toast("Fiche ajoutée à la bibliothèque officielle.");
        await Promise.all([refreshLibrary(), refreshAudit()]);
      } else if (action === "visibility") {
        const next = fiche.visibility === "public" ? "private" : "public";
        const data = await api("/admin/fiches/" + encodeURIComponent(id), { method: "POST", body: { visibility: next } });
        const index = state.fiches.findIndex(function (f) { return f.id === id; });
        if (index >= 0 && data.fiche) state.fiches[index] = data.fiche;
        renderFiches();
        toast(next === "public" ? "Fiche publiée." : "Fiche rendue privée.");
        await Promise.all([refreshStats(), refreshAudit()]);
      } else if (action === "delete") {
        if (!window.confirm("Supprimer définitivement la fiche « " + title + " » ?")) return;
        await api("/admin/fiches/" + encodeURIComponent(id), { method: "DELETE" });
        state.fiches = state.fiches.filter(function (f) { return f.id !== id; });
        renderFiches();
        toast("Fiche supprimée.");
        await Promise.all([refreshStats(), refreshAudit()]);
      }
    } catch (err) {
      toast((err && err.message) || "Action impossible.", "error");
    }
  }

  async function onEditSubmit(event) {
    event.preventDefault();
    const id = el("edit-id") ? el("edit-id").value : "";
    const fiche = state.fiches.find(function (f) { return f.id === id; });
    if (!fiche) return;
    const title = (el("edit-title") ? el("edit-title").value || "" : "").trim();
    if (title.length < 3) return toast("Titre trop court.", "error");
    const content = JSON.parse(JSON.stringify(fiche.content || {}));
    content.meta = content.meta || {};
    content.meta.title = title;
    content.meta.unit = (el("edit-unit") ? el("edit-unit").value || "" : "").trim();
    content.lecon = (el("edit-lecon") ? el("edit-lecon").value || "" : "").trim();
    content.notes = (el("edit-notes") ? el("edit-notes").value || "" : "").trim();
    const body = {
      content: content,
      design: el("edit-design") ? el("edit-design").value : fiche.design,
      color: el("edit-color") ? el("edit-color").value : fiche.color,
      visibility: el("edit-visibility") ? el("edit-visibility").value : fiche.visibility
    };
    try {
      const data = await api("/admin/fiches/" + encodeURIComponent(id), { method: "POST", body: body });
      const index = state.fiches.findIndex(function (f) { return f.id === id; });
      if (index >= 0 && data.fiche) state.fiches[index] = data.fiche;
      closeEdit();
      renderFiches();
      toast("Fiche modifiée.");
      await Promise.all([refreshStats(), refreshAudit()]);
    } catch (err) {
      toast((err && err.message) || "Modification impossible.", "error");
    }
  }

  // ---------- Actions bibliothèque ----------
  async function onLibraryClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const row = button.closest("tr[data-id]");
    if (!row) return;
    const id = row.getAttribute("data-id");
    const fiche = state.library.find(function (f) { return f.id === id; });
    if (!fiche) return;
    const action = button.getAttribute("data-action");
    try {
      if (action === "view") {
        openPreview(fiche);
      } else if (action === "featured") {
        const next = !fiche.featured;
        const data = await api("/admin/library/" + encodeURIComponent(id), { method: "POST", body: { featured: next } });
        const index = state.library.findIndex(function (f) { return f.id === id; });
        if (index >= 0 && data.fiche) state.library[index] = data.fiche;
        renderLibrary();
        toast(next ? "Mise à la une." : "Retirée de la une.");
        await refreshAudit();
      } else if (action === "rename") {
        const title = window.prompt("Nouveau titre :", ficheMeta(fiche).title || "");
        if (title === null || title.trim().length < 3) return;
        const data = await api("/admin/library/" + encodeURIComponent(id), { method: "POST", body: { title: title.trim() } });
        const index = state.library.findIndex(function (f) { return f.id === id; });
        if (index >= 0 && data.fiche) state.library[index] = data.fiche;
        renderLibrary();
        toast("Titre modifié.");
        await refreshAudit();
      } else if (action === "delete") {
        if (!window.confirm("Supprimer cette fiche de la bibliothèque publique ?")) return;
        await api("/admin/library/" + encodeURIComponent(id), { method: "DELETE" });
        state.library = state.library.filter(function (f) { return f.id !== id; });
        renderLibrary();
        toast("Fiche retirée de la bibliothèque.");
        await refreshAudit();
      }
    } catch (err) {
      toast((err && err.message) || "Action impossible.", "error");
    }
  }

  // ---------- Messages ----------
  async function onNotifySubmit(event) {
    event.preventDefault();
    const user_id = el("notif-target") ? el("notif-target").value || "" : "";
    const title = (el("notif-title") ? el("notif-title").value || "" : "").trim();
    const bodyText = (el("notif-body") ? el("notif-body").value || "" : "").trim();
    if (!title || !bodyText) return toast("Titre et message requis.", "error");
    if (!user_id && !window.confirm("Envoyer ce message à TOUS les utilisateurs ?")) return;
    try {
      const data = await api("/admin/notifications", {
        method: "POST",
        body: { user_id: user_id || null, title: title, body: bodyText }
      });
      toast("Message envoyé à " + fmt(data.count) + " utilisateur(s).");
      if (el("notif-title")) el("notif-title").value = "";
      if (el("notif-body")) el("notif-body").value = "";
      await Promise.all([refreshNotifications(), refreshAudit()]);
    } catch (err) {
      toast((err && err.message) || "Envoi impossible.", "error");
    }
  }

  // ---------- Réglages ----------
  async function onSettingsSubmit(event) {
    event.preventDefault();
    const body = {
      ai_enabled: !!(el("set-ai-enabled") && el("set-ai-enabled").checked),
      ai_model: el("set-ai-model") ? el("set-ai-model").value : "deepseek-chat",
      allow_local_fallback: !!(el("set-local-fallback") && el("set-local-fallback").checked),
      generate_limit_per_hour: Number(el("set-limit") ? el("set-limit").value : 30),
      user_limit_per_hour: Number(el("set-user-limit") ? el("set-user-limit").value : 20),
      signups_enabled: !!(el("set-signups-enabled") && el("set-signups-enabled").checked),
      maintenance_mode: !!(el("set-maintenance-mode") && el("set-maintenance-mode").checked),
      maintenance_message: el("set-maintenance-message") ? el("set-maintenance-message").value.trim() : "",
      default_design: el("set-design") ? el("set-design").value : "classic",
      default_color: el("set-color") ? el("set-color").value : "#3b5bfd",
      site_name: el("set-site-name") ? el("set-site-name").value.trim() : "Fiches.ma",
      site_color: el("set-site-color") ? el("set-site-color").value : "#3b5bfd",
      site_tagline: el("set-site-tagline") ? el("set-site-tagline").value.trim() : "",
      announcement: el("set-announcement") ? el("set-announcement").value.trim() : "",
      analytics_enabled: !!(el("set-analytics-enabled") && el("set-analytics-enabled").checked),
      turnstile_site_key: el("set-turnstile-site") ? el("set-turnstile-site").value.trim() : "",
      turnstile_secret: el("set-turnstile-secret") ? el("set-turnstile-secret").value.trim() : "",
      payment_required: !!(el("set-payment-required") && el("set-payment-required").checked),
      payment_message: el("set-payment-message") ? el("set-payment-message").value.trim() : "",
      payment_url: el("set-payment-url") ? el("set-payment-url").value.trim() : ""
    };
    const button = el("admin-settings-save");
    if (button) button.disabled = true;
    try {
      state.settings = await api("/admin/settings", { method: "POST", body: body });
      fillSettings();
      toast("Réglages enregistrés.");
      if (NS.loadSiteSettings) NS.loadSiteSettings();
      await refreshAudit();
    } catch (err) {
      toast((err && err.message) || "Enregistrement impossible.", "error");
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function downloadCsv(type) {
    try {
      const response = await fetch(NS.apiUrl("/api/admin/export?type=" + encodeURIComponent(type) + "&period=" + encodeURIComponent(state.period)), {
        credentials: "same-origin",
        headers: NS.authHeaders()
      });
      if (!response.ok) throw new Error("Export impossible.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "fiches-ma-" + type + ".csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast("Export CSV téléchargé.");
    } catch (err) {
      toast((err && err.message) || "Export impossible.", "error");
    }
  }

  // ---------- Actualités (Feed) ----------
function renderFeedAdmin() {
  const body = el("admin-feed-list");
  if (!body) return;
  const list = state.feed || [];
  if (!list.length) {
    body.innerHTML = '<div class="cell-empty">Aucune actualité publiée.</div>';
    return;
  }
  body.innerHTML = list
    .map(function (post) {
      const reactions = (post.reactions || []).reduce(function (sum, r) {
        return sum + (Number(r.count) || 0);
      }, 0);
      const comments = (post.comments || []).length;
      return (
        '<article class="admin-feed-item" data-feed-id="' + esc(post.id) + '">' +
        '<div class="admin-feed-item-head">' +
        "<span><strong>" + esc(post.author_name || "Ousstadi") + "</strong> · " + esc(formatDate(post.created_at, true)) + "</span>" +
        '<button class="btn btn-danger btn-sm" type="button" data-feed-delete="' + esc(post.id) + '">Supprimer</button>' +
        "</div>" +
        '<p class="admin-feed-item-content" dir="auto">' + esc(post.content || "") + "</p>" +
        '<div class="admin-feed-item-foot"><span>' + reactions + " réaction(s) · " + comments + " commentaire(s)</span></div>" +
        "</article>"
      );
    })
    .join("");
}

async function refreshFeedAdmin() {
  const data = await api("/feed");
  state.feed = data.posts || [];
  renderFeedAdmin();
}

async function init() {
    /* Accès strictement réservé à l'administrateur : tout autre compte est renvoyé. */
    let user = NS.session.get();
    if (!user || user.role !== "admin") {
      try {
        user = await NS.ensureSession();
      } catch (e) {
        user = null;
      }
    }
    if (!user) {
      window.location.replace("auth.html");
      return;
    }
    if (user.role !== "admin") {
      window.location.replace("index.html");
      return;
    }
    if (typeof fetch !== "function") {
      showDenied();
      return;
    }

    loadAll();
    if (el("admin-site-url")) {
      el("admin-site-url").textContent = window.location.href.split("/admin.html")[0] + "/";
    }

    Array.prototype.forEach.call(document.querySelectorAll(".admin-tab"), function (b) {
      b.addEventListener("click", function () { setTab(b.getAttribute("data-tab")); });
    });

    const periodSel = el("admin-period");
    if (periodSel) {
      periodSel.addEventListener("change", function () {
        state.period = periodSel.value || "30";
        refreshStats().catch(function (err) { toast(err.message || "Erreur", "error"); });
      });
    }
    const refresh = el("admin-refresh");
    if (refresh) refresh.addEventListener("click", function () { loadAll(); });
    const refreshUsersBtn = el("admin-users-refresh");
    if (refreshUsersBtn) refreshUsersBtn.addEventListener("click", function () { refreshUsers().catch(function (err) { toast(err.message || "Erreur", "error"); }); });
    const refreshFichesBtn = el("admin-fiches-refresh");
    if (refreshFichesBtn) refreshFichesBtn.addEventListener("click", function () { refreshFiches().catch(function (err) { toast(err.message || "Erreur", "error"); }); });
    const refreshLibBtn = el("admin-library-refresh");
    if (refreshLibBtn) refreshLibBtn.addEventListener("click", function () { refreshLibrary().catch(function (err) { toast(err.message || "Erreur", "error"); }); });
    const refreshNotifBtn = el("admin-notifications-refresh");
    if (refreshNotifBtn) refreshNotifBtn.addEventListener("click", function () { refreshNotifications().catch(function (err) { toast(err.message || "Erreur", "error"); }); });
    const notifBody = el("admin-notifications-body");
    if (notifBody) {
      notifBody.addEventListener("click", async function (event) {
        const btn = event.target.closest("[data-delete-notification]");
        if (!btn) return;
        const notifId = btn.getAttribute("data-delete-notification");
        if (!notifId) return;
        if (!window.confirm("Supprimer ce message ?")) return;
        btn.disabled = true;
        btn.classList.add("is-loading");
        try {
          await api("/admin/notifications/" + encodeURIComponent(notifId), { method: "DELETE" });
          state.notifications = (state.notifications || []).filter(function (n) {
            return n.id !== notifId;
          });
          renderNotifications();
          toast("Message supprimé.", "success");
          await refreshAudit();
        } catch (err) {
          toast((err && err.message) || "Suppression impossible.", "error");
          btn.disabled = false;
          btn.classList.remove("is-loading");
        }
      });
    }
    const refreshFeedBtn = el("admin-feed-refresh");
    if (refreshFeedBtn) refreshFeedBtn.addEventListener("click", function () { refreshFeedAdmin().catch(function (err) { toast(err.message || "Erreur", "error"); }); });
    const feedForm = el("admin-feed-form");
    if (feedForm) {
      feedForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const textarea = el("admin-feed-content");
        const content = (textarea ? textarea.value : "").trim();
        if (!content) {
          toast("Écris le message de l'actualité.", "error");
          return;
        }
        const btn = el("admin-feed-publish");
        if (btn) btn.disabled = true;
        try {
          await api("/feed", { method: "POST", body: { content: content } });
          if (textarea) textarea.value = "";
          await refreshFeedAdmin();
          toast("Actualité publiée.", "success");
        } catch (err) {
          toast((err && err.message) || "Publication impossible.", "error");
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }
    const feedList = el("admin-feed-list");
    if (feedList) {
      feedList.addEventListener("click", async function (event) {
        const btn = event.target.closest("[data-feed-delete]");
        if (!btn) return;
        if (!window.confirm("Supprimer cette actualité ?")) return;
        btn.disabled = true;
        try {
          await api("/feed/" + encodeURIComponent(btn.getAttribute("data-feed-delete")), { method: "DELETE" });
          await refreshFeedAdmin();
          toast("Actualité supprimée.", "success");
        } catch (err) {
          toast((err && err.message) || "Suppression impossible.", "error");
          btn.disabled = false;
        }
      });
    }

    setInterval(function () {
      if (document.hidden) return;
      if (state.tab === "messages") refreshNotifications().catch(function () {});
    }, 6000);

    const expUsers = el("admin-export-users");
    if (expUsers) expUsers.addEventListener("click", function () { downloadCsv("users"); });
    const expFiches = el("admin-export-fiches");
    if (expFiches) expFiches.addEventListener("click", function () { downloadCsv("fiches"); });
    const expGens = el("admin-export-generations");
    if (expGens) expGens.addEventListener("click", function () { downloadCsv("generations"); });

    const userSearch = el("admin-user-search");
    if (userSearch) userSearch.addEventListener("input", function () { state.userSearch = userSearch.value || ""; renderUsers(); });
    const ficheSearch = el("admin-fiche-search");
    if (ficheSearch) ficheSearch.addEventListener("input", function () { state.ficheSearch = ficheSearch.value || ""; renderFiches(); });
    const ficheVis = el("admin-fiche-visibility");
    if (ficheVis) ficheVis.addEventListener("change", function () { state.ficheVisibility = ficheVis.value || "all"; renderFiches(); });

    const usersBody = el("admin-users-body");
    if (usersBody) usersBody.addEventListener("click", onUsersClick);
    const fichesBody = el("admin-fiches-body");
    if (fichesBody) fichesBody.addEventListener("click", onFichesClick);
    const libBody = el("admin-library-body");
    if (libBody) libBody.addEventListener("click", onLibraryClick);
    const detailBody = el("admin-detail-body");
    if (detailBody) {
      detailBody.addEventListener("click", function (event) {
        const btn = event.target.closest("[data-detail-view]");
        if (!btn) return;
        const fiche = (detailBody._fiches || []).find(function (f) { return f.id === btn.getAttribute("data-detail-view"); });
        if (fiche) {
          closeDetail();
          openPreview(fiche);
        }
      });
    }

    const createToggle = el("admin-create-toggle");
    if (createToggle) {
      createToggle.addEventListener("click", function () {
        if (el("admin-create-user-form")) el("admin-create-user-form").classList.toggle("hidden");
      });
    }
    const createCancel = el("admin-create-cancel");
    if (createCancel) createCancel.addEventListener("click", function () {
      if (el("admin-create-user-form")) el("admin-create-user-form").classList.add("hidden");
    });
    const createForm = el("admin-create-user-form");
    if (createForm) createForm.addEventListener("submit", onCreateUserSubmit);

    const editForm = el("admin-edit-form");
    if (editForm) editForm.addEventListener("submit", onEditSubmit);
    const editClose = el("admin-edit-close");
    if (editClose) editClose.addEventListener("click", closeEdit);
    const editCancel = el("admin-edit-cancel");
    if (editCancel) editCancel.addEventListener("click", closeEdit);
    const editColor = el("edit-color");
    if (editColor) editColor.addEventListener("input", function () {
      if (el("edit-color-code")) el("edit-color-code").textContent = editColor.value.toUpperCase();
    });

    const notifForm = el("admin-notification-form");
    if (notifForm) notifForm.addEventListener("submit", onNotifySubmit);

    const settingsForm = el("admin-settings-form");
    if (settingsForm) settingsForm.addEventListener("submit", onSettingsSubmit);
    const colorInput = el("set-color");
    if (colorInput) colorInput.addEventListener("input", function () {
      if (el("set-color-code")) el("set-color-code").textContent = colorInput.value.toUpperCase();
    });
    const siteColor = el("set-site-color");
    if (siteColor) siteColor.addEventListener("input", function () {
      if (el("set-site-color-code")) el("set-site-color-code").textContent = siteColor.value.toUpperCase();
    });

    const previewClose = el("admin-preview-close");
    if (previewClose) previewClose.addEventListener("click", closePreview);
    const previewWord = el("admin-preview-word");
    if (previewWord) previewWord.addEventListener("click", function () {
      if (state.previewFiche && NS.exportWord) NS.exportWord(state.previewFiche);
    });
    const previewPdf = el("admin-preview-pdf");
    if (previewPdf) previewPdf.addEventListener("click", function () {
      if (state.previewFiche && NS.exportPdf) NS.exportPdf();
    });
    const preview = el("admin-preview");
    if (preview) preview.addEventListener("click", function (event) { if (event.target === preview) closePreview(); });
    const detailClose = el("admin-detail-close");
    if (detailClose) detailClose.addEventListener("click", closeDetail);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closePreview();
        closeEdit();
        closeDetail();
      }
    });
  }

  NS.ready(init);
})();

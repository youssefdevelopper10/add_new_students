/* ============================================================
   messages.js — messages reçus de l'administrateur + réponses
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  let messages = [];

  function el(id) {
    return document.getElementById(id);
  }

  function t(key) {
    return NS.i18n.t(key);
  }

  function esc(value) {
    return NS.escapeHtml(value);
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    try {
      return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) +
        " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return String(iso).slice(0, 10);
    }
  }

  async function api(path, options) {
    const opts = options || {};
    const response = await fetch(NS.apiUrl("/api" + path), {
      method: opts.method || "GET",
      credentials: "same-origin",
      headers: NS.authHeaders(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
    });
    const data = await response.json().catch(function () {
      return null;
    });
    if (!response.ok) {
      const error = new Error((data && data.error) || "Erreur");
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function card(m) {
    const unread = !m.read_at;
    return (
      '<article class="message-card' + (unread ? " is-unread" : "") + '" data-id="' + esc(m.id) + '">' +
      '<div class="message-head">' +
      '<h2 class="message-title">' +
      (unread ? '<span class="message-dot" aria-label="' + esc(t("messages.unread")) + '"></span>' : "") +
      esc(m.title || "Message") +
      "</h2>" +
      '<div class="message-head-actions">' +
      '<span class="message-date">' + esc(formatDate(m.created_at)) + "</span>" +
      '<button class="msg-delete-btn" type="button" data-delete-msg="' + esc(m.id) + '" aria-label="' + esc(t("messages.delete")) + '">' +
      NS.icons.trash + "<span>" + esc(t("messages.delete")) + "</span>" +
      "</button>" +
      "</div>" +
      "</div>" +
      '<p class="message-body">' + esc(m.body || "") + "</p>" +
      (m.reply
        ? '<div class="message-reply-existing"><strong>' + esc(t("messages.yourReply")) + "</strong>" + esc(m.reply) + "</div>"
        : "") +
      '<form class="message-reply-form" data-reply-form>' +
      '<textarea class="textarea" maxlength="800" placeholder="' + esc(t("messages.replyPlaceholder")) + '">' + esc(m.reply || "") + "</textarea>" +
      '<div class="message-reply-actions">' +
      '<button class="btn btn-primary btn-sm" type="submit">' + esc(t("messages.replySend")) + "</button>" +
      "</div>" +
      "</form>" +
      "</article>"
    );
  }

  function render() {
    const container = el("messages-list");
    if (!container) return;
    if (window.Joudada._notifUnread <= 0) NS.updateMessageBadges(0);
    const count = el("messages-count");
    const pill = el("messages-pill");
    if (count) count.textContent = messages.length;
    if (pill) pill.classList.toggle("hidden", !messages.length);

    if (!messages.length) {
      container.innerHTML =
        '<div class="empty">' +
        NS.icons.mail +
        "<p>" + esc(t("messages.empty")) + "</p>" +
        "</div>";
      return;
    }
    container.innerHTML = messages.map(card).join("");
  }

  async function load() {
    const user = await NS.ensureSession();
    if (!user) {
      window.location.href = "auth.html";
      return;
    }
    try {
      const data = await api("/notifications");
      messages = data.notifications || [];
      NS.updateMessageBadges(typeof data.unread_count === "number" ? data.unread_count : 0);
      /* Ouvrir la page = messages vus : on retire les badges non-lus. */
      const unread = messages.filter(function (m) { return !m.read_at; });
      if (unread.length) {
        const results = await Promise.all(
          unread.map(function (m) {
            return api("/notifications/" + encodeURIComponent(m.id) + "/read", { method: "POST", body: {} }).catch(function () {
              return null;
            });
          })
        );
        const now = new Date().toISOString();
        unread.forEach(function (m) { m.read_at = now; });
        const last = results.filter(Boolean).pop();
        const count = last && typeof last.unread_count === "number"
          ? last.unread_count
          : unread.filter(function (m) { return !m.read_at; }).length;
        NS.updateMessageBadges(count);
      }
      render();
    } catch (err) {
      if (err && err.status === 401) {
        window.location.href = "auth.html";
        return;
      }
      render();
    }
  }

  async function onSubmit(event) {
    const form = event.target.closest("[data-reply-form]");
    if (!form) return;
    event.preventDefault();
    const article = form.closest("[data-id]");
    if (!article) return;
    const id = article.getAttribute("data-id");
    const textarea = form.querySelector("textarea");
    const message = (textarea ? textarea.value : "").trim();
    if (!message) {
      NS.toast(t("messages.replyPlaceholder"), "error");
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    try {
      const data = await api("/notifications/" + encodeURIComponent(id) + "/reply", {
        method: "POST",
        body: { message: message }
      });
      const item = messages.find(function (m) { return m.id === id; });
      if (item) {
        item.reply = data.reply || message;
        item.replied_at = data.replied_at || new Date().toISOString();
        item.read_at = item.read_at || new Date().toISOString();
      }
      if (typeof data.unread_count === "number") NS.updateMessageBadges(data.unread_count);
      NS.toast(t("messages.replySent"), "success");
      render();
    } catch (err) {
      NS.toast((err && err.message) || t("messages.replyError"), "error");
      if (button) button.disabled = false;
    }
  }

  async function onDeleteClick(event) {
    const btn = event.target.closest("[data-delete-msg]");
    if (!btn) return;
    const article = btn.closest("[data-id]");
    const id = btn.getAttribute("data-delete-msg");
    if (!id) return;
    if (!window.confirm(t("messages.deleteConfirm"))) return;
    btn.disabled = true;
    btn.classList.add("is-loading");
    try {
      const data = await api("/notifications/" + encodeURIComponent(id), { method: "DELETE" });
      if (article) {
        article.classList.add("is-removing");
        await new Promise(function (resolve) {
          setTimeout(resolve, 220);
        });
      }
      messages = messages.filter(function (m) {
        return m.id !== id;
      });
      if (data && typeof data.unread_count === "number") NS.updateMessageBadges(data.unread_count);
      NS.toast(t("messages.deleted"), "success");
      render();
    } catch (err) {
      NS.toast((err && err.message) || t("messages.deleteError"), "error");
      btn.disabled = false;
      btn.classList.remove("is-loading");
    }
  }

  function onNotificationsEvent(event) {
    const data = event && event.detail ? event.detail : null;
    if (!data || !Array.isArray(data.notifications)) return;
    const next = data.notifications;
    const oldIds = messages.map(function (m) { return m.id; }).join("|");
    const newIds = next.map(function (m) { return m.id; }).join("|");
    if (oldIds === newIds) return;
    messages = next;
    render();
    /* Messages affichés à l'écran = vus : on enlève le badge rouge. */
    const unread = messages.filter(function (m) { return !m.read_at; });
    if (unread.length) {
      const now = new Date().toISOString();
      Promise.all(
        unread.map(function (m) {
          return api("/notifications/" + encodeURIComponent(m.id) + "/read", { method: "POST", body: {} }).catch(function () {
            return null;
          });
        })
      ).then(function () {
        unread.forEach(function (m) { m.read_at = now; });
        NS.updateMessageBadges(0);
      });
    }
  }

  function init() {
    const container = el("messages-list");
    if (container) {
      container.addEventListener("submit", onSubmit);
      container.addEventListener("click", onDeleteClick);
    }
    document.addEventListener("joudada:locale", render);
    document.addEventListener("joudada:notifications", onNotificationsEvent);
    load();
  }

  NS.ready(init);
})();

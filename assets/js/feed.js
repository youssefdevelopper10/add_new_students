/* ============================================================
   feed.js — Feed : news publiées par l'admin, réactions emoji,
   commentaires des utilisateurs connectés.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const DEFAULT_EMOJIS = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F525}", "\u{1F44F}", "\u{1F389}"];
  let posts = [];
  let emojis = DEFAULT_EMOJIS.slice();

  function el(id) {
    return document.getElementById(id);
  }

  function t(key) {
    return NS.i18n.t(key);
  }

  function esc(value) {
    return NS.escapeHtml(value == null ? "" : value);
  }

  function currentUser() {
    return NS.session && NS.session.get ? NS.session.get() : null;
  }

  function isAdmin() {
    const user = currentUser();
    return !!(user && user.role === "admin");
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    try {
      const loc = NS.i18n.locale() === "ar" ? "ar-MA" : NS.i18n.locale() === "en" ? "en-GB" : "fr-FR";
      return d.toLocaleDateString(loc, { day: "2-digit", month: "short", year: "numeric" }) +
        " · " +
        d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return String(iso).slice(0, 10);
    }
  }

  function avatarLetter(name) {
    const text = String(name || "?").trim();
    return esc((text.charAt(0) || "?").toUpperCase());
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
      const error = new Error((data && data.error) || t("feed.error"));
      error.status = response.status;
      error.code = data && data.code;
      throw error;
    }
    return data;
  }

  function requireLogin() {
    if (currentUser()) return true;
    if (NS.showAuthRequiredModal) NS.showAuthRequiredModal();
    else window.location.href = "auth.html";
    return false;
  }

  function commentHtml(comment) {
    return (
      '<div class="feed-comment">' +
      '<span class="feed-comment-avatar">' + avatarLetter(comment.author_name) + "</span>" +
      '<div class="feed-comment-body">' +
      "<strong dir=\"auto\">" + esc(comment.author_name || "Utilisateur") + "</strong>" +
      "<p dir=\"auto\">" + esc(comment.content || "") + "</p>" +
      "</div>" +
      "</div>"
    );
  }

  function postHtml(post) {
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const reactions = Array.isArray(post.reactions) ? post.reactions : [];
    const mine = Array.isArray(post.my_reactions) ? post.my_reactions : [];
    const reactionsHtml = emojis
      .map(function (emoji) {
        const item = reactions.find(function (r) {
          return r.emoji === emoji;
        });
        const count = item ? Number(item.count) || 0 : 0;
        const active = mine.indexOf(emoji) >= 0;
        return (
          '<button class="feed-reaction-btn' + (active ? " is-mine" : "") + '" type="button" ' +
          'data-react="' + esc(emoji) + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          "<span>" + emoji + "</span>" +
          (count > 0 ? '<span class="count">' + count + "</span>" : "") +
          "</button>"
        );
      })
      .join("");
    const commentsHtml = comments.length
      ? comments.map(commentHtml).join("")
      : '<span class="feed-no-comments">' + esc(t("feed.noComments")) + "</span>";
    return (
      '<article class="feed-post" data-post-id="' + esc(post.id) + '">' +
      '<div class="feed-post-head">' +
      '<span class="feed-post-avatar">' + avatarLetter(post.author_name) + "</span>" +
      '<div class="feed-post-meta">' +
      '<strong class="feed-post-author" dir="auto">' + esc(post.author_name || "Ousstadi") + "</strong>" +
      '<span class="feed-post-date">' + esc(formatDate(post.created_at)) + "</span>" +
      "</div>" +
      (isAdmin()
        ? '<button class="feed-post-delete" type="button" data-delete-post="' + esc(post.id) + '">' + esc(t("feed.delete")) + "</button>"
        : "") +
      "</div>" +
      '<p class="feed-post-content" dir="auto">' + esc(post.content || "") + "</p>" +
      '<div class="feed-reactions" role="group" aria-label="' + esc(t("feed.react")) + '">' + reactionsHtml + "</div>" +
      '<div class="feed-comments">' +
      '<h3 class="feed-comments-title">' + esc(t("feed.comments")) + " (" + comments.length + ")</h3>" +
      commentsHtml +
      '<form class="feed-comment-form" data-comment-form="' + esc(post.id) + '">' +
      '<input class="input" type="text" maxlength="1000" autocomplete="off" data-i18n-placeholder="feed.commentPlaceholder" placeholder="' + esc(t("feed.commentPlaceholder")) + '" aria-label="' + esc(t("feed.commentPlaceholder")) + '">' +
      '<button class="btn btn-secondary btn-sm" type="submit">' + esc(t("feed.commentSend")) + "</button>" +
      "</form>" +
      "</div>" +
      "</article>"
    );
  }

  function render() {
    const list = el("feed-list");
    if (!list) return;
    const count = el("feed-count");
    const pill = el("feed-pill");
    if (count) count.textContent = posts.length;
    if (pill) pill.classList.toggle("hidden", !posts.length);
    if (!posts.length) {
      list.innerHTML = '<div class="feed-empty">' + esc(t("feed.empty")) + "</div>";
      return;
    }
    list.innerHTML = posts.map(postHtml).join("");
  }

  async function loadFeed() {
    const list = el("feed-list");
    if (list) list.innerHTML = '<div class="feed-empty">' + esc(t("feed.loading")) + "</div>";
    try {
      const data = await api("/feed");
      posts = Array.isArray(data.posts) ? data.posts : [];
      if (Array.isArray(data.emojis) && data.emojis.length) emojis = data.emojis;
      render();
    } catch (err) {
      if (list) list.innerHTML = '<div class="feed-empty">' + esc(t("feed.error")) + "</div>";
    }
  }

  async function onReact(postId, emoji, button) {
    if (!requireLogin()) return;
    if (button) button.disabled = true;
    try {
      const data = await api("/feed/" + encodeURIComponent(postId) + "/react", {
        method: "POST",
        body: { emoji: emoji }
      });
      const post = posts.find(function (p) {
        return p.id === postId;
      });
      if (post) {
        post.reactions = Array.isArray(data.reactions) ? data.reactions : [];
        post.my_reactions = Array.isArray(data.my_reactions) ? data.my_reactions : [];
      }
      render();
    } catch (err) {
      if (err && err.status === 401) {
        NS.authToken.clear();
        NS.session.clear();
        if (NS.showAuthRequiredModal) NS.showAuthRequiredModal();
        return;
      }
      NS.toast((err && err.message) || t("feed.error"), "error");
      if (button) button.disabled = false;
    }
  }

  async function onComment(form) {
    if (!requireLogin()) return;
    const postId = form.getAttribute("data-comment-form");
    const input = form.querySelector("input");
    const content = (input ? input.value : "").trim();
    if (!postId || !content) return;
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    try {
      const data = await api("/feed/" + encodeURIComponent(postId) + "/comment", {
        method: "POST",
        body: { content: content }
      });
      const post = posts.find(function (p) {
        return p.id === postId;
      });
      if (post && data && data.comment) post.comments = (post.comments || []).concat([data.comment]);
      render();
    } catch (err) {
      if (err && err.status === 401) {
        NS.authToken.clear();
        NS.session.clear();
        if (NS.showAuthRequiredModal) NS.showAuthRequiredModal();
        return;
      }
      NS.toast((err && err.message) || t("feed.error"), "error");
      if (button) button.disabled = false;
    }
  }

  async function onDelete(postId) {
    if (!isAdmin()) return;
    if (!window.confirm(t("feed.deleteConfirm"))) return;
    try {
      await api("/feed/" + encodeURIComponent(postId), { method: "DELETE" });
      posts = posts.filter(function (p) {
        return p.id !== postId;
      });
      render();
    } catch (err) {
      NS.toast((err && err.message) || t("feed.error"), "error");
    }
  }

  function bindEvents() {
    const list = el("feed-list");
    if (list) {
      list.addEventListener("click", function (event) {
        const reactBtn = event.target.closest("[data-react]");
        if (reactBtn) {
          const article = reactBtn.closest("[data-post-id]");
          if (article) onReact(article.getAttribute("data-post-id"), reactBtn.getAttribute("data-react"), reactBtn);
          return;
        }
        const deleteBtn = event.target.closest("[data-delete-post]");
        if (deleteBtn) onDelete(deleteBtn.getAttribute("data-delete-post"));
      });
      list.addEventListener("submit", function (event) {
        const form = event.target.closest("[data-comment-form]");
        if (!form) return;
        event.preventDefault();
        onComment(form);
      });
      list.addEventListener("keydown", function (event) {
        if (event.key !== "Enter") return;
        if (event.target && event.target.matches && event.target.matches("[data-comment-form] input")) {
          event.preventDefault();
          const form = event.target.closest("[data-comment-form]");
          if (form) {
            if (typeof form.requestSubmit === "function") form.requestSubmit();
            else onComment(form);
          }
        }
      });
    }

    const form = el("feed-form");
    if (form) {
      form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!isAdmin()) return;
        const textarea = el("feed-content");
        const content = (textarea ? textarea.value : "").trim();
        if (!content) return;
        const button = form.querySelector('button[type="submit"]');
        if (button) button.disabled = true;
        try {
          const data = await api("/feed", { method: "POST", body: { content: content } });
          if (data && data.post) posts.unshift(data.post);
          if (textarea) textarea.value = "";
          render();
          NS.toast(t("feed.published"), "success");
        } catch (err) {
          NS.toast((err && err.message) || t("feed.error"), "error");
        } finally {
          if (button) button.disabled = false;
        }
      });
    }
  }

  function init() {
    const composer = el("feed-composer");
    if (composer && isAdmin()) composer.classList.remove("hidden");
    bindEvents();
    loadFeed();
    document.addEventListener("joudada:locale", function () {
      render();
      if (composer) composer.classList.toggle("hidden", !isAdmin());
    });
    document.addEventListener("joudada:fiches-synced", function () {
      const c = el("feed-composer");
      if (c && isAdmin()) c.classList.remove("hidden");
    });
  }

  NS.ready(init);
})();

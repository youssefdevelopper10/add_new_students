/* ============================================================
   feed.js — Actualités : lecture publique, réactions emoji,
   commentaires connectés, bouton Actualiser, point rouge non vu.
   La publication est réservée à l'administration (admin.html).
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const DEFAULT_EMOJIS = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F525}", "\u{1F44F}", "\u{1F389}"];
  const HEART_SVG =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  const COMMENT_SVG =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z"/></svg>';
  let posts = [];
  let emojis = DEFAULT_EMOJIS.slice();
  const expandedPosts = {};
  const openedComments = {};
  let focusCommentPost = null;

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

  function localeCode() {
    const loc = NS.i18n.locale();
    return loc === "ar" ? "ar-MA" : loc === "en" ? "en-GB" : "fr-FR";
  }

  function avatarFor(name) {
    const str = String(name || "Fiches.ma");
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) % 6;
    return "assets/img/avatars/avatar-" + (hash + 1) + ".svg";
  }

  function relativeTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    const diff = Math.min(0, d.getTime() - Date.now());
    const sec = Math.round(diff / 1000);
    let rtf = null;
    try {
      rtf = new Intl.RelativeTimeFormat(localeCode(), { numeric: "auto" });
    } catch (e) {
      rtf = null;
    }
    if (!rtf) {
      try {
        return d.toLocaleDateString(localeCode(), { day: "2-digit", month: "short", year: "numeric" });
      } catch (e) {
        return String(iso).slice(0, 10);
      }
    }
    if (Math.abs(sec) < 60) return t("feed.justNow");
    const minutes = Math.round(sec / 60);
    if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
    const days = Math.round(hours / 24);
    if (Math.abs(days) < 7) return rtf.format(days, "day");
    const weeks = Math.round(days / 7);
    if (Math.abs(weeks) < 5) return rtf.format(weeks, "week");
    const months = Math.round(days / 30);
    if (Math.abs(months) < 12) return rtf.format(months, "month");
    return rtf.format(Math.round(days / 365), "year");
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
      '<img class="feed-comment-avatar" src="' + esc(avatarFor(comment.author_name)) + '" alt="" width="32" height="32" loading="lazy">' +
      '<div class="feed-comment-body">' +
      '<strong dir="auto">' + esc(comment.author_name || "Utilisateur") + "</strong>" +
      '<p dir="auto">' + esc(comment.content || "") + "</p>" +
      "</div>" +
      "</div>"
    );
  }

  function postHtml(post) {
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const reactions = Array.isArray(post.reactions) ? post.reactions : [];
    const mine = Array.isArray(post.my_reactions) ? post.my_reactions : [];
    const liked = mine.indexOf("\u2764\uFE0F") >= 0;
    const totalReactions = reactions.reduce(function (sum, item) {
      return sum + (Number(item.count) || 0);
    }, 0);
    const fullText = String(post.content || "");
    const isLong = fullText.length > 260;
    const expanded = !!expandedPosts[post.id];
    const shownText = isLong && !expanded ? fullText.slice(0, 260).trim() + "..." : fullText;
    const commentsOpen = !!openedComments[post.id];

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
      '<img class="feed-post-avatar" src="' + esc(avatarFor(post.author_name)) + '" alt="" width="44" height="44" loading="lazy">' +
      '<div class="feed-post-meta">' +
      '<strong class="feed-post-author" dir="auto">' + esc(post.author_name || "Ousstadi") + "</strong>" +
      '<span class="feed-post-sub">' + esc(t("feed.team")) + " · " + esc(relativeTime(post.created_at)) + "</span>" +
      "</div>" +
      "</div>" +
      '<p class="feed-post-content" dir="auto">' + esc(shownText) + "</p>" +
      (isLong
        ? '<button class="feed-see-more" type="button" data-expand-post="' + esc(post.id) + '">' +
          esc(expanded ? t("feed.seeLess") : t("feed.seeMore")) + "</button>"
        : "") +
      '<div class="feed-reactions" role="group" aria-label="' + esc(t("feed.react")) + '">' + reactionsHtml + "</div>" +
      '<div class="feed-post-stats">' +
      "<span>" + totalReactions + " " + esc(t("feed.likesLabel")) + "</span>" +
      "<span>" + comments.length + " " + esc(t("feed.commentsLabel")) + "</span>" +
      "</div>" +
      '<div class="feed-post-actions">' +
      '<button class="feed-action-btn' + (liked ? " is-liked" : "") + '" type="button" data-react="' + esc("\u2764\uFE0F") + '" aria-pressed="' + (liked ? "true" : "false") + '">' +
      HEART_SVG + "<span>" + esc(t("feed.like")) + "</span></button>" +
      '<button class="feed-action-btn' + (commentsOpen ? " is-open" : "") + '" type="button" data-toggle-comments="' + esc(post.id) + '" aria-expanded="' + (commentsOpen ? "true" : "false") + '">' +
      COMMENT_SVG + "<span>" + esc(t("feed.commentAction")) + "</span></button>" +
      "</div>" +
      '<div class="feed-comments' + (commentsOpen ? " is-open" : "") + '">' +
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
    if (focusCommentPost) {
      const input = list.querySelector('[data-comment-form="' + focusCommentPost + '"] input');
      focusCommentPost = null;
      if (input) input.focus();
    }
  }

  async function loadFeed() {
    const list = el("feed-list");
    const refreshBtn = el("feed-refresh-btn");
    if (refreshBtn) refreshBtn.disabled = true;
    try {
      const data = await api("/feed");
      posts = Array.isArray(data.posts) ? data.posts : [];
      if (Array.isArray(data.emojis) && data.emojis.length) emojis = data.emojis;
      if (NS.markFeedSeen) {
        NS.markFeedSeen(posts[0] && posts[0].created_at ? posts[0].created_at : "");
      }
      render();
    } catch (err) {
      if (list && !posts.length) list.innerHTML = '<div class="feed-empty">' + esc(t("feed.error")) + "</div>";
      else NS.toast((err && err.message) || t("feed.error"), "error");
    } finally {
      if (refreshBtn) refreshBtn.disabled = false;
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
      openedComments[postId] = true;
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

  function bindEvents() {
    const list = el("feed-list");
    if (list) {
      list.addEventListener("click", function (event) {
        const reactBtn = event.target.closest("[data-react]");
        if (reactBtn) {
          const article = reactBtn.closest("[data-post-id]");
          if (article) onReact(article.getAttribute("data-post-id"), reactBtn.getAttribute("data-react"));
          return;
        }
        const commentsBtn = event.target.closest("[data-toggle-comments]");
        if (commentsBtn) {
          const id = commentsBtn.getAttribute("data-toggle-comments");
          openedComments[id] = !openedComments[id];
          if (openedComments[id]) focusCommentPost = id;
          render();
          return;
        }
        const expandBtn = event.target.closest("[data-expand-post]");
        if (expandBtn) {
          const id = expandBtn.getAttribute("data-expand-post");
          expandedPosts[id] = !expandedPosts[id];
          render();
        }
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

    const refreshBtn = el("feed-refresh-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", function () {
        loadFeed();
      });
    }
  }

  function init() {
    bindEvents();
    loadFeed();
    document.addEventListener("joudada:locale", render);
  }

  NS.ready(init);
})();

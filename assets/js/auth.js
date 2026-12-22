/* ============================================================
   auth.js — comptes réels : API /api/auth (base SQLite serveur)
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  let mode = "login";
  let signupsClosed = false;

  const MESSAGES = {
    ar: {
      name: "الاسم مطلوب (حرفان على الأقل).",
      email: "البريد الإلكتروني غير صالح.",
      password: "كلمة المرور قصيرة جدا (6 أحرف على الأقل).",
      exists: "هذا البريد مستعمل بالفعل.",
      invalid: "بيانات الدخول غير صحيحة.",
      suspended: "تم حظر حسابك من طرف الإدارة.",
      closed: "التسجيل مغلق حاليا. حاول لاحقا.",
      server: "تعذر الاتصال بالخادم. حاول مرة أخرى."
    },
    fr: {
      name: "Le nom est requis (2 caractères minimum).",
      email: "E-mail invalide.",
      password: "Mot de passe trop court (6 caractères minimum).",
      exists: "Cet e-mail est déjà utilisé.",
      invalid: "Identifiants incorrects.",
      suspended: "Votre compte a été bloqué par l'administrateur.",
      closed: "Les inscriptions sont fermées pour le moment.",
      server: "Connexion au serveur impossible. Réessayez."
    },
    en: {
      name: "Name is required (2 characters minimum).",
      email: "Invalid email.",
      password: "Password too short (6 characters minimum).",
      exists: "This email is already used.",
      invalid: "Incorrect credentials.",
      suspended: "Your account has been blocked by the administrator.",
      closed: "Sign-ups are currently closed.",
      server: "Unable to reach the server. Please try again."
    }
  };

  const CODE_TO_KEY = {
    "validation.name": "name",
    "validation.email": "email",
    "validation.password": "password",
    "email_exists": "exists",
    "invalid_credentials": "invalid",
    "account_suspended": "suspended",
    "signups_closed": "closed"
  };

  function el(id) {
    return document.getElementById(id);
  }

  function msg(key) {
    const loc = NS.i18n.locale();
    return (MESSAGES[loc] || MESSAGES.fr)[key];
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function showError(text) {
    const box = el("auth-error");
    if (!box) return;
    box.textContent = text;
    box.classList.remove("hidden");
  }

  function clearError() {
    const box = el("auth-error");
    if (box) box.classList.add("hidden");
  }

  function setLoading(form, loading) {
    const button = form ? form.querySelector('button[type="submit"]') : null;
    if (!button) return;
    button.classList.toggle("is-loading", loading);
    button.disabled = loading;
  }

  async function postJson(path, body) {
    const response = await fetch(NS.apiUrl(path), {
      method: "POST",
      headers: NS.authHeaders({ "Content-Type": "application/json" }),
      credentials: "same-origin",
      body: JSON.stringify(body || {})
    });
    const data = await response.json().catch(function () {
      return {};
    });
    return { ok: response.ok, status: response.status, data: data };
  }

  function setMode(next) {
    mode = next;
    const isLogin = mode === "login";

    el("form-login").classList.toggle("hidden", !isLogin);
    el("form-signup").classList.toggle("hidden", isLogin);
    el("auth-heading").textContent = NS.i18n.t(isLogin ? "auth.loginTitle" : "auth.signupTitle");
    el("auth-sub").textContent = NS.i18n.t(isLogin ? "auth.loginSubtitle" : "auth.signupSubtitle");
    el("tab-login").className = "btn btn-sm " + (isLogin ? "btn-secondary" : "btn-ghost");
    el("tab-signup").className = "btn btn-sm " + (isLogin ? "btn-ghost" : "btn-secondary");
    clearError();
  }

  function loginSuccess(data) {
    if (data && data.token) NS.authToken.set(data.token);
    if (data && data.user) NS.session.set(data.user);
    window.location.href = "mes-fiches.html";
  }

  async function onLogin(event) {
    event.preventDefault();
    clearError();

    const form = el("form-login");
    const email = (el("login-email").value || "").trim().toLowerCase();
    const password = el("login-password").value || "";

    if (!validEmail(email)) return showError(msg("email"));
    if (password.length < 6) return showError(msg("password"));

    setLoading(form, true);
    try {
      const res = await postJson("/api/auth/login", { email: email, password: password });
      if (!res.ok) {
        if (res.data && res.data.code === "account_suspended") {
          NS.showBlockedScreen(res.data.message || msg("suspended"));
          return;
        }
        const key = CODE_TO_KEY[res.data.code] || (res.status === 401 ? "invalid" : "server");
        showError(msg(key));
        return;
      }
      loginSuccess(res.data);
    } catch (err) {
      showError(msg("server"));
    } finally {
      setLoading(form, false);
    }
  }

  async function onSignup(event) {
    event.preventDefault();
    clearError();

    if (signupsClosed) {
      showError(msg("closed"));
      return;
    }

    const form = el("form-signup");
    const name = (el("signup-name").value || "").trim();
    const email = (el("signup-email").value || "").trim().toLowerCase();
    const password = el("signup-password").value || "";

    if (name.length < 2) return showError(msg("name"));
    if (!validEmail(email)) return showError(msg("email"));
    if (password.length < 6) return showError(msg("password"));

    setLoading(form, true);
    try {
      const res = await postJson("/api/auth/signup", { name: name, email: email, password: password });
      if (!res.ok) {
        if (res.data && res.data.code === "account_suspended") {
          NS.showBlockedScreen(res.data.message || msg("suspended"));
          return;
        }
        if (res.data && res.data.code === "signups_closed") {
          signupsClosed = true;
        }
        const key = CODE_TO_KEY[res.data.code] || "server";
        showError(msg(key));
        return;
      }
      loginSuccess(res.data);
    } catch (err) {
      showError(msg("server"));
    } finally {
      setLoading(form, false);
    }
  }

  function init() {
    el("tab-login").addEventListener("click", function () {
      setMode("login");
    });
    el("tab-signup").addEventListener("click", function () {
      setMode("signup");
    });

    el("form-login").addEventListener("submit", onLogin);
    el("form-signup").addEventListener("submit", onSignup);

    const wantedTab = NS.getParam("tab") || NS.getParam("mode");
    setMode(wantedTab === "signup" ? "signup" : "login");

    document.addEventListener("joudada:locale", function () {
      setMode(mode);
    });

    /* Réglages : inscriptions ouvertes/fermées + état connecté. */
    if (typeof fetch === "function" && window.location.protocol !== "file:") {
      fetch(NS.apiUrl("/api/settings"), { credentials: "same-origin" })
        .then(function (r) {
          return r.ok ? r.json() : null;
        })
        .then(function (settings) {
          if (settings && settings.signups_enabled === false) {
            signupsClosed = true;
          }
        })
        .catch(function () {});

      fetch(NS.apiUrl("/api/auth/me"), {
        credentials: "same-origin",
        headers: NS.authHeaders()
      })
        .then(function (r) {
          return r
            .json()
            .catch(function () {
              return null;
            })
            .then(function (data) {
              return { ok: r.ok, data: data };
            });
        })
        .then(function (res) {
          const data = res && res.data;
          if (data && data.blocked) {
            NS.showBlockedScreen(data.message);
            return;
          }
          if (data && data.user) {
            NS.session.set(data.user);
            window.location.href = "mes-fiches.html";
          } else {
            NS.authToken.clear();
            NS.session.clear();
          }
        })
        .catch(function () {});
    }
  }

  NS.ready(init);
})();

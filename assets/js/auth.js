/* ============================================================
   auth.js — comptes réels : API /api/auth (base SQLite serveur)
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  let mode = "login";
  let signupsClosed = false;
  const INTRO_SEEN_KEY = "joudada.intro_seen";

  function markIntroSeen() {
    try {
      localStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch (e) {}
  }

  function isNewVisitor() {
    try {
      if (NS.session.get() || NS.authToken.get()) return false;
      return localStorage.getItem(INTRO_SEEN_KEY) !== "1";
    } catch (e) {
      return false;
    }
  }

  function initIntroVideo() {
    const layout = el("auth-layout");
    const intro = el("auth-intro");
    const video = el("auth-video");
    if (!layout || !intro || !video) return;
    if (!isNewVisitor()) return;
    /* Vidéo affichée uniquement au tout premier passage d'un nouveau visiteur. */
    markIntroSeen();
    intro.classList.remove("hidden");
    layout.classList.add("has-video");

    const source = document.createElement("source");
    source.src = "assets/images/video/promo.mp4";
    source.type = "video/mp4";
    video.appendChild(source);
    video.muted = true;
    video.loop = true;
    video.load();
    const playAttempt = video.play();
    if (playAttempt && typeof playAttempt.catch === "function") {
      playAttempt.catch(function () {});
    }

    const unmute = el("auth-unmute");
    function enableSound() {
      video.muted = false;
      video.volume = 1;
      if (unmute) unmute.classList.add("hidden");
      const retry = video.play();
      if (retry && typeof retry.catch === "function") retry.catch(function () {});
    }
    if (unmute) {
      unmute.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        enableSound();
      });
    }
    video.addEventListener("volumechange", function () {
      if (!video.muted && unmute) unmute.classList.add("hidden");
    });
  }

  const MESSAGES = {
    ar: {
      name: "الاسم مطلوب (حرفان على الأقل).",
      email: "البريد الإلكتروني غير صالح.",
      password: "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل، وتتضمن حرفًا ورقمًا ورمزًا خاصًا (مثل . ! @ #).",
      passwordMissing: "كلمة المرور مطلوبة.",
      exists: "هذا البريد مستعمل بالفعل.",
      invalid: "بيانات الدخول غير صحيحة.",
      suspended: "تم حظر حسابك من طرف الإدارة.",
      closed: "التسجيل مغلق حاليا. حاول لاحقا.",
      server: "تعذر الاتصال بالخادم. حاول مرة أخرى."
    },
    fr: {
      name: "Le nom est requis (2 caractères minimum).",
      email: "E-mail invalide.",
      password: "Le mot de passe doit contenir au moins 6 caractères, dont une lettre, un chiffre et un caractère spécial (ex. . ! @ #).",
      passwordMissing: "Mot de passe requis.",
      exists: "Cet e-mail est déjà utilisé.",
      invalid: "Identifiants incorrects.",
      suspended: "Votre compte a été bloqué par l'administrateur.",
      closed: "Les inscriptions sont fermées pour le moment.",
      server: "Connexion au serveur impossible. Réessayez."
    },
    en: {
      name: "Name is required (2 characters minimum).",
      email: "Invalid email.",
      password: "Password must be at least 6 characters and include a letter, a number and a special character (e.g. . ! @ #).",
      passwordMissing: "Password required.",
      exists: "This email is already used.",
      invalid: "Incorrect credentials.",
      suspended: "Your account has been blocked by the administrator.",
      closed: "Sign-ups are currently closed.",
      server: "Unable to reach the server. Please try again."
    }
  };

  function strongPassword(value) {
    const pw = String(value || "");
    return (
      pw.length >= 6 &&
      /[A-Za-z\u00C0-\u024F\u0600-\u06FF]/.test(pw) &&
      /[0-9]/.test(pw) &&
      /[^A-Za-z0-9\u00C0-\u024F\u0600-\u06FF\s]/.test(pw)
    );
  }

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
    const isSignup = mode === "signup";
    const isForgot = mode === "forgot";

    el("form-login").classList.toggle("hidden", !isLogin);
    el("form-signup").classList.toggle("hidden", !isSignup);
    if (el("form-forgot")) el("form-forgot").classList.toggle("hidden", !isForgot);
    const titleKey = isLogin ? "auth.loginTitle" : isSignup ? "auth.signupTitle" : "auth.forgotTitle";
    const subKey = isLogin ? "auth.loginSubtitle" : isSignup ? "auth.signupSubtitle" : "auth.forgotSubtitle";
    el("auth-heading").textContent = NS.i18n.t(titleKey);
    el("auth-sub").textContent = NS.i18n.t(subKey);
    el("tab-login").className = "btn btn-sm " + (isLogin ? "btn-secondary" : "btn-ghost");
    el("tab-signup").className = "btn btn-sm " + (isSignup ? "btn-secondary" : "btn-ghost");
    clearError();
  }

  function loginSuccess(data) {
    markIntroSeen();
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
    if (!password) return showError(msg("passwordMissing"));

    setLoading(form, true);
    try {
      const res = await postJson("/api/auth/login", { email: email, password: password });
      if (!res.ok) {
        if (res.data && res.data.code === "account_suspended") {
          NS.showBlockedScreen(res.data.message || msg("suspended"));
          return;
        }
        const key = CODE_TO_KEY[res.data.code];
        if (key) showError(msg(key));
        else if (res.data && res.data.error) showError(res.data.error);
        else showError(msg(res.status === 401 ? "invalid" : "server"));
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
    if (!strongPassword(password)) return showError(msg("password"));

    setLoading(form, true);
    try {
      const payload = {
        name: name,
        email: email,
        password: password,
        website: el("signup-website") ? el("signup-website").value || "" : ""
      };
      if (window.turnstile && el("turnstile-box")) {
        try {
          const token = window.turnstile.getResponse(el("turnstile-box"));
          if (token) payload.captcha_token = token;
        } catch (e) {}
      }
      const res = await postJson("/api/auth/signup", payload);
      if (!res.ok) {
        if (res.data && res.data.code === "account_suspended") {
          NS.showBlockedScreen(res.data.message || msg("suspended"));
          return;
        }
        if (res.data && res.data.code === "signups_closed") {
          signupsClosed = true;
        }
        const key = CODE_TO_KEY[res.data.code];
        if (key) showError(msg(key));
        else if (res.data && res.data.error) showError(res.data.error);
        else showError(msg("server"));
        if (window.turnstile && el("turnstile-box")) {
          try { window.turnstile.reset(el("turnstile-box")); } catch (e) {}
        }
        return;
      }
      loginSuccess(res.data);
    } catch (err) {
      showError(msg("server"));
    } finally {
      setLoading(form, false);
    }
  }

  async function onForgot(event) {
    event.preventDefault();
    clearError();
    const form = el("form-forgot");
    const email = (el("forgot-email").value || "").trim().toLowerCase();
    if (!validEmail(email)) return showError(msg("email"));
    setLoading(form, true);
    try {
      const res = await postJson("/api/auth/forgot", { email: email });
      if (!res.ok) {
        showError((res.data && res.data.error) || msg("server"));
        return;
      }
      const box = el("auth-error");
      if (box) {
        box.textContent = NS.i18n.t("auth.forgotSent");
        box.style.background = "#ecfdf3";
        box.style.borderColor = "#bbf7d0";
        box.style.color = "#166534";
        box.classList.remove("hidden");
        setTimeout(function () {
          box.style.background = "";
          box.style.borderColor = "";
          box.style.color = "";
        }, 4000);
      }
    } catch (err) {
      showError(msg("server"));
    } finally {
      setLoading(form, false);
    }
  }

  function initTurnstile(siteKey) {
    const box = el("turnstile-box");
    if (!box || !siteKey) return;
    box.classList.remove("hidden");
    let tries = 0;
    const timer = setInterval(function () {
      tries += 1;
      if (window.turnstile && typeof window.turnstile.render === "function") {
        clearInterval(timer);
        try {
          window.turnstile.render(box, { sitekey: siteKey, theme: "light" });
        } catch (e) {}
      } else if (tries > 40) {
        clearInterval(timer);
      }
    }, 250);
    if (!document.querySelector('script[data-turnstile="1"]')) {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.setAttribute("data-turnstile", "1");
      document.head.appendChild(script);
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
    if (el("form-forgot")) el("form-forgot").addEventListener("submit", onForgot);
    if (el("to-forgot")) el("to-forgot").addEventListener("click", function () { setMode("forgot"); });
    if (el("back-to-login")) el("back-to-login").addEventListener("click", function () { setMode("login"); });

    const wantedTab = NS.getParam("tab") || NS.getParam("mode");
    setMode(wantedTab === "signup" ? "signup" : "login");
    initIntroVideo();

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
          if (settings && settings.turnstile_site_key) {
            initTurnstile(settings.turnstile_site_key);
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
            markIntroSeen();
            NS.showBlockedScreen(data.message);
            return;
          }
          if (data && data.user) {
            markIntroSeen();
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

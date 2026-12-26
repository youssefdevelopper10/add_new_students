/* ============================================================
   reset-password.js — lien de réinitialisation Supabase
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  function el(id) {
    return document.getElementById(id);
  }

  function parseParams() {
    const out = {};
    const search = new URLSearchParams(window.location.search || "");
    search.forEach(function (v, k) {
      out[k] = v;
    });
    const hash = String(window.location.hash || "").replace(/^#/, "");
    new URLSearchParams(hash).forEach(function (v, k) {
      out[k] = v;
    });
    return out;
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

  function showMessage(text, type) {
    const box = el("reset-message");
    if (!box) return;
    box.textContent = text;
    box.classList.remove("hidden");
    box.style.background = type === "error" ? "#fef2f2" : "#ecfdf3";
    box.style.borderColor = type === "error" ? "#fecaca" : "#bbf7d0";
    box.style.color = type === "error" ? "#991b1b" : "#166534";
  }

  function init() {
    const params = parseParams();
    const token = params.access_token || params.token || "";
    const form = el("reset-form");
    const sub = el("reset-sub");

    if (!token) {
      if (form) form.classList.add("hidden");
      if (sub) sub.textContent = "Lien de réinitialisation invalide ou expiré.";
      showMessage("Ouvre le lien reçu par e-mail, ou demande un nouveau lien depuis « Mot de passe oublié ».", "error");
      return;
    }

    if (form) {
      form.addEventListener("submit", async function (event) {
        event.preventDefault();
        const pw = el("reset-password") ? el("reset-password").value || "" : "";
        const confirm = el("reset-confirm") ? el("reset-confirm").value || "" : "";
        if (!strongPassword(pw)) {
          return showMessage("Le mot de passe doit contenir au moins 6 caractères, dont une lettre, un chiffre et un caractère spécial (ex. . ! @ #).", "error");
        }
        if (pw !== confirm) return showMessage("Les deux mots de passe ne correspondent pas.", "error");
        const button = el("reset-submit");
        if (button) button.disabled = true;
        try {
          const res = await fetch(NS.apiUrl("/api/auth/reset-password"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ access_token: token, new_password: pw })
          });
          const data = await res.json().catch(function () { return {}; });
          if (!res.ok) {
            showMessage((data && data.error) || "Réinitialisation impossible.", "error");
            return;
          }
          if (form) form.classList.add("hidden");
          if (sub) sub.textContent = "Ton mot de passe a été enregistré.";
          showMessage("Mot de passe modifié avec succès. Tu peux maintenant te connecter.", "success");
          setTimeout(function () {
            window.location.href = "auth.html";
          }, 1800);
        } catch (err) {
          showMessage("Connexion au serveur impossible.", "error");
        } finally {
          if (button) button.disabled = false;
        }
      });
    }
  }

  NS.ready(init);
})();

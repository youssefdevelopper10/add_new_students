/* ============================================================
   api.js — génération d'une joudada
   1) POST /api/generate vers le backend Flask (clé DeepSeek côté serveur)
   2) Repli local automatique si hors ligne, fichier ouvert en file://,
      serveur indisponible ou réponse inutilisable.
   Retour : { content, provider, fallback }
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;
  const CFG = NS.config;

  function delay(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function endpoint() {
    if (CFG.generateEndpoint) return CFG.generateEndpoint;
    const base = String(CFG.apiBase || "").replace(/\/+$/, "");
    return base + "/api/generate";
  }

  function localResult(payload) {
    return {
      content: NS.data.buildContent(payload),
      provider: "local",
      fallback: true,
      usage: null
    };
  }

  function isOffline() {
    return CFG.offlineDemo === true || (typeof window !== "undefined" && window.location.protocol === "file:");
  }

  function fallbackAllowed() {
    return !(NS.siteSettings && NS.siteSettings.allow_local_fallback === false);
  }

  NS.api = {
    endpoint: endpoint,

    async generate(payload) {
      /* Génération réservée aux comptes connectés (protège les tokens IA). */
      const user = await NS.ensureSession();
      if (!user) {
        const gateError = new Error(NS.i18n.t("authRequired.message"));
        gateError.code = "login_required";
        throw gateError;
      }
      if (NS.userNeedsPayment && NS.userNeedsPayment(user)) {
        const payError = new Error((NS.siteSettings && NS.siteSettings.payment_message) || "Compte non activé.");
        payError.code = "payment_required";
        throw payError;
      }

      if (isOffline()) {
        if (!fallbackAllowed()) {
          throw new Error("Le service de génération est indisponible hors ligne.");
        }
        await delay(250);
        return localResult(payload);
      }

      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = controller
        ? setTimeout(function () {
          controller.abort();
        }, CFG.requestTimeoutMs || 60000)
        : null;

      try {
        const response = await fetch(endpoint(), {
          method: "POST",
          credentials: "same-origin",
          headers: NS.authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined
        });

        const json = await response.json().catch(function () {
          return null;
        });

        if (!response.ok) {
          /* 4xx = requête invalide : on remonte le message au professeur. */
          if (response.status >= 400 && response.status < 500) {
            const error = new Error((json && json.error) || "Requête invalide (" + response.status + ")");
            error.status = response.status;
            error.code = json && json.code;
            error.payment_url = json && json.payment_url;
            throw error;
          }
          /* 5xx : le serveur est en difficulté -> repli local (si autorisé par l'admin). */
          if (!fallbackAllowed()) {
            const unavailable = new Error("Le service de génération est momentanément indisponible. Réessayez.");
            unavailable.status = response.status;
            throw unavailable;
          }
          console.warn("[joudada] API indisponible (" + response.status + "), repli local.");
          return localResult(payload);
        }

        if (!json || !json.content) return localResult(payload);

        const provider = json.provider || "template";
        return {
          content: json.content,
          provider: provider,
          fallback: provider !== "deepseek",
          usage: json.usage || null
        };
      } catch (err) {
        if (err && err.status >= 400 && err.status < 500) throw err;
        if (err && err.code === "login_required") throw err;
        if (!fallbackAllowed()) {
          throw new Error("Le service de génération est momentanément indisponible. Réessayez.");
        }
        console.warn("[joudada] Erreur réseau, repli local :", err);
        return localResult(payload);
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
  };
})();

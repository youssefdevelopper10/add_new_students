/* ============================================================
   cloud.js — synchronisation des fiches avec le compte serveur
   (SQLite via /api/fiches). Sans compte connecté : tout reste local.
   ============================================================ */

(function () {
  "use strict";

  const NS = window.Joudada;

  function enabled() {
    return typeof fetch === "function" && (typeof window === "undefined" || window.location.protocol !== "file:");
  }

  function userId() {
    const user = NS.session && NS.session.get ? NS.session.get() : null;
    return user && user.id ? String(user.id) : null;
  }

  async function pushFiche(fiche) {
    if (!enabled() || !userId() || !fiche || !fiche.id) return false;
    try {
      const response = await fetch(NS.apiUrl("/api/fiches"), {
        method: "POST",
        credentials: "same-origin",
        headers: NS.authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          id: fiche.id,
          author: fiche.author || "",
          author_email: fiche.author_email || "",
          status: fiche.status || "published",
          visibility: fiche.visibility || "private",
          provider: fiche.provider || "",
          design: fiche.design || "classic",
          color: fiche.color || "#3b5bfd",
          school: fiche.school || "",
          usage: fiche.usage || null,
          content: fiche.content,
          created_at: fiche.created_at || ""
        })
      });
      return response.ok;
    } catch (err) {
      return false;
    }
  }

  async function removeFiche(id) {
    if (!enabled() || !userId() || !id) return false;
    try {
      const response = await fetch(NS.apiUrl("/api/fiches") + "/" + encodeURIComponent(id), {
        method: "DELETE",
        credentials: "same-origin",
        headers: NS.authHeaders()
      });
      return response.ok || response.status === 404;
    } catch (err) {
      return false;
    }
  }

  async function pullFiches() {
    const response = await fetch(NS.apiUrl("/api/fiches"), {
      credentials: "same-origin",
      headers: NS.authHeaders()
    });
    if (!response.ok) throw new Error("sync failed");
    const data = await response.json();
    return Array.isArray(data.fiches) ? data.fiches : [];
  }

  async function sync() {
    if (!enabled() || !userId()) return false;
    const uid = userId();
    try {
      let serverList = await pullFiches();
      const localForUser = NS.data.getUserFiches();

      /* Compte vide + fiches invité créées avant connexion : on les récupère. */
      if (serverList.length === 0 && localForUser.length === 0) {
        const guest = NS.data.getGuestFiches();
        if (guest.length) {
          for (let i = 0; i < guest.length; i++) {
            await pushFiche(guest[i]);
          }
          NS.data.clearGuestFiches();
          serverList = await pullFiches();
        }
      }

      /* Fiches locales absentes du serveur (hors ligne) : on les envoie. */
      const serverIds = {};
      serverList.forEach(function (f) {
        serverIds[f.id] = true;
      });
      let pushed = false;
      for (let i = 0; i < localForUser.length; i++) {
        const fiche = localForUser[i];
        if (!serverIds[fiche.id]) {
          const ok = await pushFiche(fiche);
          if (ok) pushed = true;
        }
      }
      if (pushed) serverList = await pullFiches();

      /* L'utilisateur a changé pendant l'attente : on abandonne. */
      if (userId() !== uid) return false;

      NS.data.replaceUserFiches(serverList);
      document.dispatchEvent(new CustomEvent("joudada:fiches-synced"));
      return true;
    } catch (err) {
      return false;
    }
  }

  NS.cloud = {
    enabled: enabled,
    pushFiche: pushFiche,
    removeFiche: removeFiche,
    sync: sync
  };
})();

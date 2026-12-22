// ============================================================
// Fiches.ma — Edge Function "api"
// Routes (sous /functions/v1/api) :
//   GET  /health
//   POST /auth/signup | /auth/login | /auth/logout | /auth/profile
//   GET  /auth/me
//   GET  /fiches ; POST /fiches ; DELETE /fiches/:id
//   POST /generate (DeepSeek)
// ============================================================

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
};

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", ...extra },
  });
}

function env(name: string, fallback = ""): string {
  return (Deno.env.get(name) || fallback).trim();
}

const supabaseUrl = () => (env("FICHES_SUPABASE_URL") || env("SUPABASE_URL")).replace(/\/+$/, "");
const serviceKey = () => env("FICHES_SERVICE_KEY") || env("SUPABASE_SERVICE_ROLE_KEY");
const anonKey = () => env("FICHES_ANON_KEY") || env("SUPABASE_ANON_KEY") || serviceKey();
const secretKey = () => env("SECRET_KEY") || "fiches-ma-secret";

async function sbFetch(
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; payload: any }> {
  const h: Record<string, string> = {
    apikey: serviceKey(),
    Authorization: "Bearer " + serviceKey(),
    "Content-Type": "application/json",
    Accept: "application/json",
    ...headers,
  };
  const res = await fetch(supabaseUrl() + path, {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let payload: any = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = text;
  }
  return { status: res.status, payload };
}

// ---------- Session cookie (HMAC-SHA256) ----------
function b64urlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(value: string): Uint8Array {
  let s = value.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacKey(): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secretKey()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function signSession(uid: string): Promise<string> {
  const payload = b64urlEncode(JSON.stringify({ uid, exp: Math.floor(Date.now() / 1000) + 30 * 24 * 3600 }));
  const key = await hmacKey();
  const sig = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)),
  );
  return payload + "." + b64urlEncode(sig);
}

async function verifySession(value: string | undefined): Promise<string | null> {
  if (!value || !value.includes(".")) return null;
  const idx = value.lastIndexOf(".");
  const payload = value.slice(0, idx);
  const sig = value.slice(idx + 1);
  try {
    const key = await hmacKey();
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      b64urlDecode(sig),
      new TextEncoder().encode(payload),
    );
    if (!valid) return null;
    const data = JSON.parse(new TextDecoder().decode(b64urlDecode(payload)));
    if (!data || !data.uid || Number(data.exp || 0) < Math.floor(Date.now() / 1000)) return null;
    return String(data.uid);
  } catch {
    return null;
  }
}

function getCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq > 0 && trimmed.slice(0, eq) === name) {
      try {
        return decodeURIComponent(trimmed.slice(eq + 1));
      } catch {
        return trimmed.slice(eq + 1);
      }
    }
  }
  return undefined;
}

function sessionCookie(value: string, maxAge = 30 * 24 * 3600): string {
  return `joudada_session=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearCookie(): string {
  return "joudada_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
}

async function currentUid(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization") || "";
  if (/^bearer\s+/i.test(auth)) {
    const uid = await verifySession(auth.replace(/^bearer\s+/i, "").trim());
    if (uid) return uid;
  }
  return await verifySession(getCookie(req, "joudada_session"));
}

function publicUser(u: any): any {
  const meta = (u && u.user_metadata) || {};
  const email = String((u && u.email) || "");
  const name = String(meta.full_name || meta.name || email.split("@")[0] || "");
  return {
    id: u.id,
    name,
    email,
    school: String(meta.school || ""),
    created_at: String((u && u.created_at) || ""),
  };
}

async function adminGetUser(uid: string): Promise<any | null> {
  const { status, payload } = await sbFetch("GET", "/auth/v1/admin/users/" + encodeURIComponent(uid));
  if (status === 200 && payload && payload.id) return payload;
  return null;
}

// ---------- Auth routes ----------
async function handleSignup(req: Request): Promise<Response> {
  const data = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = String(data.name || "").trim().slice(0, 80);
  const email = String(data.email || "").trim().toLowerCase().slice(0, 120);
  const password = String(data.password || "");
  const school = String(data.school || "").trim().slice(0, 100);

  if (name.length < 2) return json({ error: "Le nom est requis (2 caractères minimum).", code: "validation.name" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "E-mail invalide.", code: "validation.email" }, 400);
  if (password.length < 6) return json({ error: "Mot de passe trop court (6 caractères minimum).", code: "validation.password" }, 400);

  const { status, payload } = await sbFetch("POST", "/auth/v1/admin/users", {
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name, school },
  });
  if (status === 422) return json({ error: "Cet e-mail est déjà utilisé.", code: "email_exists" }, 409);
  if ((status !== 200 && status !== 201) || !payload || !payload.id) {
    return json({ error: "Service de comptes indisponible. Réessayez.", code: "server_error" }, 503);
  }
  const user = publicUser(payload);
  await sbFetch(
    "POST",
    "/rest/v1/profiles",
    { id: user.id, full_name: name, school },
    { Prefer: "resolution=merge-duplicates,return=minimal" },
  );
  const token = await signSession(user.id);
  return json({ user, token }, 201, { "Set-Cookie": sessionCookie(token) });
}

async function handleLogin(req: Request): Promise<Response> {
  const data = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = String(data.email || "").trim().toLowerCase();
  const password = String(data.password || "");
  const { status, payload } = await sbFetch(
    "POST",
    "/auth/v1/token?grant_type=password",
    { email, password },
    { apikey: anonKey(), Authorization: "Bearer " + anonKey() },
  );
  if (status === 200 && payload && payload.user) {
    const user = publicUser(payload.user);
    const token = await signSession(user.id);
    return json({ user, token }, 200, { "Set-Cookie": sessionCookie(token) });
  }
  if ([400, 401, 422].includes(status)) {
    return json({ error: "Identifiants incorrects.", code: "invalid_credentials" }, 401);
  }
  return json({ error: "Service de comptes indisponible. Réessayez.", code: "server_error" }, 503);
}

async function handleMe(req: Request): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ user: null });
  const user = await adminGetUser(uid);
  if (!user) return json({ user: null }, 200, { "Set-Cookie": clearCookie() });
  return json({ user: publicUser(user) });
}

async function handleProfile(req: Request): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const data = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = String(data.name || "").trim().slice(0, 80);
  const school = String(data.school || "").trim().slice(0, 100);
  if (name.length < 2) return json({ error: "Le nom est requis (2 caractères minimum).", code: "validation.name" }, 400);
  const { status, payload } = await sbFetch(
    "PUT",
    "/auth/v1/admin/users/" + encodeURIComponent(uid),
    { user_metadata: { full_name: name, school } },
  );
  if (status !== 200 || !payload) {
    return json({ error: "Mise à jour du profil impossible.", code: "server_error" }, 503);
  }
  await sbFetch(
    "PATCH",
    "/rest/v1/profiles?id=eq." + encodeURIComponent(uid),
    { full_name: name, school },
    { Prefer: "return=minimal" },
  );
  return json({ user: publicUser(payload) });
}

// ---------- Fiches ----------
const DESIGNS = ["classic", "modern", "minimal", "royal"];
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function cleanUsage(value: any): any | null {
  if (!value || typeof value !== "object") return null;
  const num = (v: any) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  };
  const cleaned = {
    model: String(value.model || "").slice(0, 40),
    prompt_tokens: num(value.prompt_tokens),
    completion_tokens: num(value.completion_tokens),
    total_tokens: num(value.total_tokens),
    cached_tokens: num(value.cached_tokens),
    reasoning_tokens: num(value.reasoning_tokens),
    duration_ms: num(value.duration_ms),
  };
  if (!(cleaned.total_tokens || cleaned.prompt_tokens || cleaned.completion_tokens)) return null;
  return cleaned;
}

function fichePublic(row: any): any {
  let content = row.content;
  if (typeof content === "string") {
    try {
      content = JSON.parse(content);
    } catch {
      content = {};
    }
  }
  let usage = row.usage;
  if (typeof usage === "string") {
    try {
      usage = JSON.parse(usage);
    } catch {
      usage = null;
    }
  }
  return {
    id: row.id,
    user_id: row.user_id,
    author: row.author || "",
    author_email: row.author_email || "",
    status: row.status || "published",
    visibility: row.visibility || "private",
    provider: row.provider || "",
    design: row.design || "classic",
    color: row.color || "#6A3D9A",
    content: content && typeof content === "object" ? content : {},
    usage: usage && typeof usage === "object" ? usage : null,
    created_at: row.created_at || "",
    updated_at: row.updated_at || "",
  };
}

async function handleFichesList(req: Request): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/fiches?select=*&user_id=eq." + encodeURIComponent(uid) + "&order=updated_at.desc",
  );
  if (status !== 200 || !Array.isArray(payload)) {
    return json({ error: "Lecture des fiches impossible.", code: "server_error" }, 503);
  }
  return json({ fiches: payload.map(fichePublic) });
}

async function handleFicheSave(req: Request): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const data = (await req.json().catch(() => null)) as Record<string, any> | null;
  if (!data || typeof data !== "object") return json({ error: "Requête invalide.", code: "validation.payload" }, 400);
  const content = data.content;
  if (!content || typeof content !== "object" || !content.meta || !String(content.meta.title || "").trim()) {
    return json({ error: "Contenu de fiche invalide.", code: "validation.content" }, 400);
  }
  let id = String(data.id || "").trim();
  if (!/^[A-Za-z0-9_-]{3,64}$/.test(id)) {
    const bytes = new Uint8Array(7);
    crypto.getRandomValues(bytes);
    id = "f-" + Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  const existingRes = await sbFetch(
    "GET",
    "/rest/v1/fiches?select=*&id=eq." + encodeURIComponent(id) + "&limit=1",
  );
  const existing = existingRes.status === 200 && Array.isArray(existingRes.payload) ? existingRes.payload[0] : null;
  if (existing && String(existing.user_id) !== uid) {
    return json({ error: "Identifiant de fiche déjà utilisé.", code: "conflict" }, 409);
  }
  const now = new Date().toISOString();
  const statusVal = ["published", "draft"].includes(data.status) ? data.status : "published";
  const visibility = ["public", "private"].includes(data.visibility) ? data.visibility : "private";

  let design = String(data.design || "").trim().toLowerCase();
  if (!DESIGNS.includes(design)) design = existing && DESIGNS.includes(existing.design) ? existing.design : "classic";
  let color = String(data.color || "").trim();
  if (!COLOR_RE.test(color)) {
    color = existing && COLOR_RE.test(existing.color || "") ? existing.color : "#6A3D9A";
  }
  color = color.toUpperCase();

  let usage = cleanUsage(data.usage);
  if (!usage && existing && existing.usage && !("usage" in data)) usage = cleanUsage(existing.usage);

  const row = {
    id,
    user_id: uid,
    author: String(data.author || "").slice(0, 80),
    author_email: String(data.author_email || "").slice(0, 120),
    status: statusVal,
    visibility,
    provider: String(data.provider || "").slice(0, 20),
    design,
    color,
    content,
    usage,
    created_at: existing ? existing.created_at : String(data.created_at || now).slice(0, 40) || now,
    updated_at: now,
  };
  const saved = await sbFetch(
    "POST",
    "/rest/v1/fiches?on_conflict=id",
    row,
    { Prefer: "resolution=merge-duplicates,return=representation" },
  );
  if (saved.status !== 200 && saved.status !== 201) {
    return json({ error: "Enregistrement de la fiche impossible.", code: "server_error" }, 503);
  }
  return json({ fiche: fichePublic(Array.isArray(saved.payload) ? saved.payload[0] : row) });
}

async function handleFicheDelete(req: Request, id: string): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const { status, payload } = await sbFetch(
    "DELETE",
    "/rest/v1/fiches?id=eq." + encodeURIComponent(id) + "&user_id=eq." + encodeURIComponent(uid),
    undefined,
    { Prefer: "return=representation" },
  );
  const deleted = (status === 200 || status === 204) && (Array.isArray(payload) ? payload.length > 0 : status === 204);
  if (!deleted) return json({ error: "Fiche introuvable.", code: "not_found" }, 404);
  return json({ ok: true });
}

// ---------- Génération (DeepSeek) ----------
const LEVELS = ["cp", "ce1", "ce2", "cm1", "cm2", "6ap", "1ac", "2ac", "3ac", "tc", "1bac", "2bac"];
const SUBJECTS = [
  "arabe", "francais", "anglais", "espagnol", "amazigh",
  "maths", "sciences", "svt", "pc", "informatique",
  "social", "islamique", "philosophie", "economie", "gestion",
  "droit", "art", "sport",
];
const LANGUAGES = ["ar", "fr", "en", "es"];
const SUBJECT_LANGUAGES: Record<string, string> = {
  arabe: "ar",
  francais: "fr",
  anglais: "en",
  espagnol: "es",
  islamique: "ar",
};
const LANGUAGE_NAMES: Record<string, string> = {
  ar: "arabe (العربية)",
  fr: "français",
  en: "anglais (English)",
  es: "espagnol (Español)",
};
const LANGUAGE_HINTS: Record<string, string> = {
  ar: "Consigne stricte : toute la fiche (titres des phases, objectifs, étapes, notes) doit être rédigée en arabe, jamais en français.",
  en: "Strict rule: the whole fiche (phase titles, objectives, steps, notes) must be written in English only, never in French. Example phase title: “Phase 1: Warm-up and discovery (10 min)”.",
  es: "Regla estricta: toda la ficha (títulos de las fases, objetivos, etapas, notas) debe estar redactada en español, nunca en francés. Ejemplo de título de fase: «Fase 1: Situación inicial y descubrimiento (10 min)». Strict rule: write everything in Spanish, never in French.",
};
const SUBJECT_NAMES: Record<string, string> = {
  arabe: "Langue arabe",
  francais: "Langue française",
  anglais: "Anglais",
  espagnol: "Espagnol",
  amazigh: "Langue amazighe",
  maths: "Mathématiques",
  sciences: "Sciences",
  svt: "Sciences de la vie et de la Terre (SVT)",
  pc: "Physique-Chimie",
  informatique: "Informatique",
  social: "Histoire-Géographie",
  islamique: "Éducation islamique",
  philosophie: "Philosophie",
  economie: "Sciences économiques",
  gestion: "Sciences de gestion",
  droit: "Droit",
  art: "Éducation artistique",
  sport: "Éducation physique",
};
const LEVEL_NAMES: Record<string, string> = {
  cp: "CP (1ère année primaire)",
  ce1: "CE1 (2ème année primaire)",
  ce2: "CE2 (3ème année primaire)",
  cm1: "CM1 (4ème année primaire)",
  cm2: "CM2 (5ème année primaire)",
  "6ap": "6AP (6ème année primaire)",
  "1ac": "1AC (1ère année collège)",
  "2ac": "2AC (2ème année collège)",
  "3ac": "3AC (3ème année collège)",
  tc: "Tronc commun (lycée)",
  "1bac": "1BAC (1ère année du baccalauréat)",
  "2bac": "2BAC (2ème année du baccalauréat)",
};

const SYSTEM_PROMPT =
  "Tu es un(e) inspecteur(rice) pédagogique de l'enseignement scolaire au Maroc " +
  "(primaire, collège, lycée). Tu rédiges des joudadas (fiches pédagogiques) claires, " +
  "réalistes et conformes aux pratiques de classe. Tu réponds UNIQUEMENT avec un objet " +
  "JSON valide, sans texte autour, sans balises Markdown.";

function cycleName(level: string): string {
  if (["cp", "ce1", "ce2", "cm1", "cm2", "6ap"].includes(level)) return "primaire";
  if (["1ac", "2ac", "3ac"].includes(level)) return "collège (secondaire collégial)";
  if (["tc", "1bac", "2bac"].includes(level)) return "lycée (secondaire qualifiant, baccalauréat)";
  return "primaire";
}

const SCRIPT_RE = /<(script|style)\b[^>]*>.*?<\/\1\s*>/gi;
const TAG_RE = /<[^>]*>/g;
const SPACE_RE = /\s+/g;

function clean(value: unknown, limit = 500): string {
  return String(value ?? "")
    .replace(SCRIPT_RE, " ")
    .replace(TAG_RE, " ")
    .replace(SPACE_RE, " ")
    .trim()
    .slice(0, limit);
}

function detectLanguage(payload: Record<string, any>): string {
  const explicit = String(payload.language || "").trim().toLowerCase();
  if (LANGUAGES.includes(explicit)) return explicit;
  const subject = String(payload.subject || "");
  if (SUBJECT_LANGUAGES[subject]) return SUBJECT_LANGUAGES[subject];
  const blob = ["title", "unit", "material", "notes"].map((k) => String(payload[k] || "")).join(" ");
  if (/[\u0600-\u06FF]/.test(blob)) return "ar";
  return "fr";
}

function validatePayload(payload: Record<string, any>): Record<string, any> {
  const title = clean(payload.title, 120);
  if (title.length < 3) throw { status: 400, code: "validation.title", message: "Le titre de la leçon est requis (3 caractères minimum)." };
  let duration = 45;
  const rawDuration = payload.duration ?? payload.duration_min;
  if (rawDuration !== undefined && rawDuration !== null && rawDuration !== "") {
    duration = Number(rawDuration);
    if (!Number.isFinite(duration)) throw { status: 400, code: "validation.duration", message: "La durée doit être un nombre compris entre 15 et 180 minutes." };
  }
  duration = Math.trunc(duration);
  if (duration < 15 || duration > 180) throw { status: 400, code: "validation.duration", message: "La durée doit être comprise entre 15 et 180 minutes." };
  return {
    level: LEVELS.includes(payload.level) ? payload.level : "ce2",
    subject: SUBJECTS.includes(payload.subject) ? payload.subject : "francais",
    unit: clean(payload.unit, 80),
    title,
    duration,
    material: clean(payload.material, 500),
    language: detectLanguage(payload),
    notes: clean(payload.notes, 500),
  };
}

function buildPrompt(p: Record<string, any>): string {
  const lang = p.language || "fr";
  return [
    `Rédige une joudada complète pour la leçon demandée, ENTIÈREMENT en ${LANGUAGE_NAMES[lang] || "français"}.`,
    LANGUAGE_HINTS[lang] || "",
    "",
    "Schéma JSON exact attendu :",
    "{",
    '  "lecon": "string : résumé de la leçon en 1 à 2 phrases",',
    '  "objectifs": ["string", "string", "..."],',
    '  "materiel": "string : matériel lisible, séparé par des virgules",',
    '  "phases": [',
    "    {",
    '      "titre": "string : nom de la phase avec sa durée, ex. Phase 1 : ... (10 min)",',
    '      "etapes": [',
    '        { "nom": "string", "prof": "string", "eleve": "string" }',
    "      ]",
    "    }",
    "  ],",
    '  "notes": "string : conseil pratique pour l\'enseignant (ou chaîne vide)"',
    "}",
    "",
    "Règles :",
    "- 2 à 6 objectifs formulés avec des verbes d'action, adaptés au niveau et au cycle indiqués (primaire, collège ou lycée/baccalauréat).",
    "- Exactement 3 phases dans l'ordre pédagogique (mise en situation/découverte, construction/entraînement, évaluation/clôture).",
    "- Chaque phase contient 1 à 3 étapes ; chaque étape décrit l'étape, l'activité du professeur et celle de l'apprenant.",
    "- La somme des durées des phases est égale à la durée totale de la séance.",
    "- Le contenu doit porter précisément sur la leçon indiquée (pas de généralités).",
    "- Utilise le matériel indiqué par l'enseignant s'il est fourni ; sinon propose un matériel réaliste d'une classe marocaine.",
    "- Pour l'éducation islamique, reste général et n'invente pas de rulings religieux.",
    "- Aucun contenu dangereux, discriminatoire ou hors programme. Pas de HTML.",
    "",
    "Données de la leçon :",
    `- Niveau : ${LEVEL_NAMES[p.level] || p.level}`,
    `- Matière : ${SUBJECT_NAMES[p.subject] || p.subject}`,
    `- Cycle : ${cycleName(p.level)}`,
    `- Unité : ${p.unit || "(non précisée)"}`,
    `- Leçon (sujet choisi par l'enseignant) : ${p.title}`,
    `- Durée totale : ${p.duration} minutes`,
    `- Matériel pédagogique : ${p.material || "(au choix de l'enseignant)"}`,
    `- Consignes supplémentaires : ${p.notes || "(aucune)"}`,
  ].join("\n");
}

function parseJsonObject(text: string): any | null {
  if (!text) return null;
  let s = text.trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) s = fence[1].trim();
  try {
    return JSON.parse(s);
  } catch {
    const start = s.indexOf("{");
    const end = s.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(s.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function cleanList(value: any, maxItems: number, limit: number): string[] {
  let list: any[] = [];
  if (typeof value === "string") list = value.split(/\r?\n/).filter((line) => line.trim());
  else if (Array.isArray(value)) list = value;
  const out: string[] = [];
  for (const item of list) {
    const text = clean(item, limit);
    if (text) out.push(text);
  }
  return out.slice(0, maxItems);
}

function normalizeContent(data: any, payload: Record<string, any>): any {
  if (!data || typeof data !== "object") throw new Error("invalid");
  const objectifs = cleanList(data.objectifs, 6, 300);
  if (!objectifs.length) throw new Error("objectifs");
  const phases: any[] = [];
  const rawPhases = Array.isArray(data.phases) ? data.phases : [];
  rawPhases.slice(0, 4).forEach((phase: any, index: number) => {
    if (!phase || typeof phase !== "object") return;
    const steps: any[] = [];
    const rawSteps = Array.isArray(phase.etapes) ? phase.etapes : [];
    rawSteps.slice(0, 3).forEach((step: any) => {
      if (!step || typeof step !== "object") return;
      const cleaned = {
        nom: clean(step.nom, 120),
        prof: clean(step.prof, 700),
        eleve: clean(step.eleve, 700),
      };
      if (cleaned.nom || cleaned.prof || cleaned.eleve) steps.push(cleaned);
    });
    if (!steps.length) return;
    phases.push({ titre: clean(phase.titre, 160) || `Phase ${index + 1}`, etapes: steps });
  });
  if (!phases.length) throw new Error("phases");
  const rawDate = clean(data.date, 10);
  const contentDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : new Date().toISOString().slice(0, 10);
  return {
    meta: {
      level: payload.level,
      subject: payload.subject,
      unit: payload.unit || "",
      title: payload.title,
      duration_min: payload.duration,
      language: payload.language,
      date: contentDate,
    },
    lecon: clean(data.lecon, 800) || payload.title,
    objectifs,
    materiel: clean(data.materiel, 500) || payload.material || "",
    phases,
    notes: clean(data.notes, 500) || payload.notes || "",
    competence: clean(data.competence, 800),
    prerequis: clean(data.prerequis, 600),
    evaluation: clean(data.evaluation, 600),
    remediation: clean(data.remediation, 600),
    prolongement: clean(data.prolongement, 600),
  };
}

const rateHits = new Map<string, number[]>();
const RATE_LIMIT = Math.max(1, Number(env("GENERATE_LIMIT_PER_HOUR", "30")) || 30);

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - 3600_000;
  const list = (rateHits.get(ip) || []).filter((t) => t > cutoff);
  if (list.length >= RATE_LIMIT) {
    rateHits.set(ip, list);
    return true;
  }
  list.push(now);
  rateHits.set(ip, list);
  if (rateHits.size > 500) {
    for (const [key, times] of rateHits) {
      const recent = times.filter((t) => t > cutoff);
      if (recent.length) rateHits.set(key, recent);
      else rateHits.delete(key);
    }
  }
  return false;
}

async function handleGenerate(req: Request): Promise<Response> {
  const ip =
    req.headers.get("cf-connecting-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  if (rateLimited(ip)) {
    return json({ error: "Limite de générations atteinte pour le moment. Réessayez plus tard.", code: "rate_limit" }, 429);
  }
  const raw = (await req.json().catch(() => null)) as Record<string, any> | null;
  if (!raw || typeof raw !== "object") {
    return json({ error: "Requête JSON invalide.", code: "validation.payload" }, 400);
  }
  let payload: Record<string, any>;
  try {
    payload = validatePayload(raw);
  } catch (err: any) {
    return json({ error: err.message || "Requête invalide.", code: err.code || "validation.error" }, err.status || 400);
  }

  const apiKey = env("DEEPSEEK_API_KEY");
  if (!apiKey) {
    return json({ error: "Service IA non configuré.", code: "ai_unavailable" }, 503);
  }
  const model = env("DEEPSEEK_MODEL", "deepseek-chat") || "deepseek-chat";
  let base = env("DEEPSEEK_BASE_URL", "https://api.deepseek.com").replace(/\/+$/, "") || "https://api.deepseek.com";
  const url = base.endsWith("/chat/completions") ? base : base + "/chat/completions";
  const timeout = Math.max(5, Number(env("DEEPSEEK_TIMEOUT", "45")) || 45) * 1000;
  const started = Date.now();

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildPrompt(payload) },
        ],
        temperature: 0.5,
        response_format: { type: "json_object" },
        stream: false,
      }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) throw new Error("DeepSeek HTTP " + response.status);
    const data = await response.json();
    const elapsed = Date.now() - started;
    const src = data.usage || {};
    const promptDetails = src.prompt_tokens_details || {};
    const completionDetails = src.completion_tokens_details || {};
    const num = (v: any) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    };
    const usage = {
      model,
      prompt_tokens: num(src.prompt_tokens),
      completion_tokens: num(src.completion_tokens),
      total_tokens: num(src.total_tokens),
      cached_tokens: num(src.prompt_cache_hit_tokens ?? promptDetails.cached_tokens ?? 0),
      reasoning_tokens: num(completionDetails.reasoning_tokens ?? 0),
      duration_ms: elapsed,
    };
    console.log(
      `[deepseek] usage: model=${usage.model} prompt_tokens=${usage.prompt_tokens} completion_tokens=${usage.completion_tokens} total_tokens=${usage.total_tokens} cached_tokens=${usage.cached_tokens} reasoning_tokens=${usage.reasoning_tokens} duration_ms=${usage.duration_ms}`,
    );
    const text = data?.choices?.[0]?.message?.content || "";
    const parsed = parseJsonObject(text);
    if (!parsed) throw new Error("invalid JSON");
    const content = normalizeContent(parsed, payload);
    return json({ content, provider: "deepseek", usage });
  } catch (err) {
    console.error("[generate] fallback:", err instanceof Error ? err.message : String(err));
    return json({ error: "Génération IA indisponible.", code: "generation_failed" }, 502);
  }
}

// ---------- Routeur ----------
Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const url = new URL(req.url);
  let path = url.pathname;
  path = path.replace(/^\/functions\/v1\/api(?=\/|$)/, "");
  path = path.replace(/^\/api(?=\/|$)/, "");
  if (!path) path = "/";
  if (!path.startsWith("/")) path = "/" + path;

  try {
    if (req.method === "GET" && (path === "/health" || path === "/")) {
      const configured = !!env("DEEPSEEK_API_KEY");
      const model = env("DEEPSEEK_MODEL", "deepseek-chat") || "deepseek-chat";
      return json({
        ok: true,
        ai_configured: configured,
        provider: configured ? "deepseek" : "template",
        model: configured ? model : null,
        storage: "supabase",
      });
    }
    if (req.method === "GET" && path === "/auth/me") return await handleMe(req);
    if (req.method === "POST" && path === "/auth/signup") return await handleSignup(req);
    if (req.method === "POST" && path === "/auth/login") return await handleLogin(req);
    if (req.method === "POST" && path === "/auth/logout") {
      return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });
    }
    if (req.method === "POST" && path === "/auth/profile") return await handleProfile(req);
    if (req.method === "GET" && path === "/fiches") return await handleFichesList(req);
    if (req.method === "POST" && path === "/fiches") return await handleFicheSave(req);
    if (req.method === "DELETE" && path.startsWith("/fiches/")) {
      const id = decodeURIComponent(path.slice("/fiches/".length));
      return await handleFicheDelete(req, id);
    }
    if (req.method === "POST" && path === "/generate") return await handleGenerate(req);
    return json({ error: "Introuvable.", code: "not_found" }, 404);
  } catch (err) {
    console.error("[api] unexpected error:", err);
    return json({ error: "Erreur serveur.", code: "server_error" }, 500);
  }
});

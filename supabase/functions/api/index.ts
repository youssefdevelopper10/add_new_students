// ============================================================
// Fiches.ma — Edge Function "api"
// Routes (sous /functions/v1/api) :
//   GET  /health
//   POST /auth/signup | /auth/login | /auth/logout | /auth/profile
//   GET  /auth/me
//   GET  /fiches ; POST /fiches ; DELETE /fiches/:id
//   POST /generate (DeepSeek)
// ============================================================

const ALLOWED_ORIGIN =
  (Deno.env.get("ALLOWED_ORIGIN") || "https://youssefdevelopper10.github.io").replace(/\/+$/, "");

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  Vary: "Origin",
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

async function verifyUid(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization") || "";
  if (/^bearer\s+/i.test(auth)) {
    const uid = await verifySession(auth.replace(/^bearer\s+/i, "").trim());
    if (uid) return uid;
  }
  return await verifySession(getCookie(req, "joudada_session"));
}

async function getProfile(uid: string): Promise<any | null> {
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/profiles?select=*&id=eq." + encodeURIComponent(uid) + "&limit=1",
  );
  if (status === 200 && Array.isArray(payload)) return payload[0] || null;
  return null;
}

async function currentUid(req: Request): Promise<string | null> {
  const uid = await verifyUid(req);
  if (!uid) return null;
  const prof = await getProfile(uid);
  if (!prof || prof.suspended === true) return null;
  return uid;
}

const OWNER_EMAIL = "youssefcontact13@gmail.com";

async function requireAdmin(req: Request): Promise<{ uid: string } | Response> {
  const uid = await verifyUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const prof = await getProfile(uid);
  const authUser = await adminGetUser(uid);
  if (
    !prof ||
    prof.role !== "admin" ||
    prof.suspended === true ||
    !authUser ||
    String(authUser.email || "").toLowerCase() !== OWNER_EMAIL
  ) {
    return json({ error: "Accès réservé à l'administrateur.", code: "forbidden" }, 403);
  }
  return { uid };
}

const AVATAR_PRESET_RE = /^assets\/images\/avatars\/avatar-[1-6]\.svg$/;
const AVATAR_LEGACY_RE = /^assets\/img\/avatars\/avatar-[1-6]\.svg$/;
const AVATAR_DATA_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

function cleanAvatar(value: unknown): string | null {
  let s = String(value || "").trim();
  if (!s) return "";
  if (AVATAR_LEGACY_RE.test(s)) s = s.replace("assets/img/", "assets/images/");
  if (AVATAR_PRESET_RE.test(s)) return s;
  if (AVATAR_DATA_RE.test(s) && s.length <= 350000) return s;
  return null;
}

function publicUser(u: any, profile?: any): any {
  const meta = (u && u.user_metadata) || {};
  const email = String((u && u.email) || "");
  const name = String(
    (profile && profile.full_name) || meta.full_name || meta.name || email.split("@")[0] || "",
  );
  const role = (profile && profile.role) || "teacher";
  let avatar = profile ? String(profile.avatar || "") : "";
  if (AVATAR_LEGACY_RE.test(avatar)) avatar = avatar.replace("assets/img/", "assets/images/");
  return {
    id: u.id,
    name,
    email,
    school: String((profile && profile.school) || meta.school || ""),
    role,
    paid: role === "admin" ? true : !!(profile && profile.paid === true),
    avatar: AVATAR_PRESET_RE.test(avatar) || (AVATAR_DATA_RE.test(avatar) && avatar.length <= 350000) ? avatar : "",
    created_at: String((u && u.created_at) || ""),
  };
}

async function adminGetUser(uid: string): Promise<any | null> {
  const { status, payload } = await sbFetch("GET", "/auth/v1/admin/users/" + encodeURIComponent(uid));
  if (status === 200 && payload && payload.id) return payload;
  return null;
}

// ---------- Réglages du site ----------
const SETTING_DEFAULTS: Record<string, any> = {
  ai_enabled: true,
  ai_model: "deepseek-chat",
  allow_local_fallback: true,
  generate_limit_per_hour: 30,
  user_limit_per_hour: 20,
  default_design: "classic",
  default_color: "#6A3D9A",
  announcement: "",
  signups_enabled: true,
  maintenance_mode: false,
  maintenance_message: "Le site est momentanément en maintenance. Revenez dans quelques minutes.",
  site_name: "Fiches.ma",
  site_color: "#6A3D9A",
  site_tagline: "Des fiches pédagogiques pour le primaire, le collège et le lycée.",
  turnstile_site_key: "",
  turnstile_secret: "",
  analytics_enabled: true,
  site_url: "https://youssefdevelopper10.github.io/add_new_students",
  payment_required: true,
  payment_url: "",
  payment_message:
    "Votre compte n'est pas encore activé. Pour générer des fiches, contactez l'administrateur afin de régler votre accès.",
};

async function getSettings(): Promise<Record<string, any>> {
  const settings: Record<string, any> = { ...SETTING_DEFAULTS };
  const { status, payload } = await sbFetch("GET", "/rest/v1/settings?select=key,value");
  if (status === 200 && Array.isArray(payload)) {
    for (const row of payload) {
      if (row && row.key in settings && row.value !== undefined) settings[row.key] = row.value;
    }
  }
  return settings;
}

function publicSettings(s: Record<string, any>) {
  const colorOk = (v: any) => COLOR_RE.test(String(v || ""));
  return {
    ai_enabled: s.ai_enabled !== false,
    ai_model: s.ai_model === "deepseek-flash" ? "deepseek-flash" : "deepseek-chat",
    allow_local_fallback: s.allow_local_fallback !== false,
    generate_limit_per_hour: Math.max(1, Number(s.generate_limit_per_hour) || 30),
    user_limit_per_hour: Math.max(1, Number(s.user_limit_per_hour) || 20),
    default_design: DESIGNS.includes(s.default_design) ? s.default_design : "classic",
    default_color: colorOk(s.default_color) ? String(s.default_color).toUpperCase() : "#6A3D9A",
    announcement: String(s.announcement || "").slice(0, 300),
    signups_enabled: s.signups_enabled !== false,
    maintenance_mode: s.maintenance_mode === true,
    maintenance_message: String(s.maintenance_message || SETTING_DEFAULTS.maintenance_message).slice(0, 300),
    site_name: String(s.site_name || "Fiches.ma").slice(0, 40),
    site_color: colorOk(s.site_color) ? String(s.site_color).toUpperCase() : "#6A3D9A",
    site_tagline: String(s.site_tagline || SETTING_DEFAULTS.site_tagline).slice(0, 160),
    turnstile_site_key: String(s.turnstile_site_key || "").slice(0, 120),
    turnstile_configured: !!String(s.turnstile_secret || "").trim(),
    analytics_enabled: s.analytics_enabled !== false,
    site_url: String(s.site_url || SETTING_DEFAULTS.site_url).replace(/\/+$/, ""),
    payment_required: s.payment_required !== false,
    payment_url: String(s.payment_url || "").slice(0, 300),
    payment_message: String(s.payment_message || SETTING_DEFAULTS.payment_message).slice(0, 400),
  };
}

async function logAudit(
  adminUid: string,
  adminEmail: string,
  action: string,
  target = "",
  details: Record<string, any> = {},
): Promise<void> {
  try {
    await sbFetch(
      "POST",
      "/rest/v1/audit_log",
      {
        admin_id: adminUid || null,
        admin_email: adminEmail || "",
        action,
        target,
        details,
      },
      { Prefer: "return=minimal" },
    );
  } catch {
    // le journal d'audit ne bloque jamais une action
  }
}

async function saveSetting(key: string, value: any): Promise<boolean> {
  const { status } = await sbFetch(
    "POST",
    "/rest/v1/settings?on_conflict=key",
    { key, value, updated_at: new Date().toISOString() },
    { Prefer: "resolution=merge-duplicates,return=minimal" },
  );
  return status === 200 || status === 201;
}

async function logGeneration(record: Record<string, any>): Promise<void> {
  try {
    await sbFetch(
      "POST",
      "/rest/v1/generations",
      {
        user_id: record.user_id || null,
        provider: record.provider || "deepseek",
        model: record.model || "",
        status: record.status || "ok",
        prompt_tokens: record.prompt_tokens || 0,
        completion_tokens: record.completion_tokens || 0,
        total_tokens: record.total_tokens || 0,
        cached_tokens: record.cached_tokens || 0,
        reasoning_tokens: record.reasoning_tokens || 0,
        duration_ms: record.duration_ms || 0,
        ip: record.ip || "",
      },
      { Prefer: "return=minimal" },
    );
  } catch {
    // le journal ne doit jamais bloquer une génération
  }
}

// Règle mot de passe : 6 caractères minimum, avec lettre, chiffre et caractère spécial.
function passwordError(password: string): string | null {
  const pw = String(password || "");
  if (pw.length < 6) {
    return "Le mot de passe doit contenir au moins 6 caractères, dont une lettre, un chiffre et un caractère spécial (ex. . ! @ #).";
  }
  if (!/[A-Za-z\u00C0-\u024F\u0600-\u06FF]/.test(pw)) {
    return "Le mot de passe doit contenir au moins une lettre, un chiffre et un caractère spécial (ex. . ! @ #).";
  }
  if (!/[0-9]/.test(pw)) {
    return "Le mot de passe doit contenir au moins un chiffre et un caractère spécial (ex. . ! @ #).";
  }
  if (!/[^A-Za-z0-9\u00C0-\u024F\u0600-\u06FF\s]/.test(pw)) {
    return "Le mot de passe doit contenir au moins un caractère spécial (ex. . ! @ #).";
  }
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
  const pwErr = passwordError(password);
  if (pwErr) return json({ error: pwErr, code: "validation.password" }, 400);

  const ip =
    req.headers.get("cf-connecting-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  if (String(data.website || "").trim()) {
    return json({ error: "Inscription refusée.", code: "spam" }, 400);
  }
  if (signupRateLimited(ip)) {
    return json({ error: "Trop de tentatives d'inscription. Réessayez plus tard.", code: "rate_limit" }, 429);
  }
  const settings = await getSettings();
  if (settings.signups_enabled === false) {
    return json({ error: "Les inscriptions sont fermées pour le moment.", code: "signups_closed" }, 403);
  }
  if (settings.turnstile_secret) {
    const token = String(data.captcha_token || "").trim();
    if (!token) {
      return json({ error: "Veuillez valider le contrôle anti-robot.", code: "captcha_required" }, 400);
    }
    try {
      const verifyBody = new URLSearchParams();
      verifyBody.set("secret", String(settings.turnstile_secret));
      verifyBody.set("response", token);
      verifyBody.set("remoteip", ip);
      const verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: verifyBody.toString(),
      });
      const verifyJson = await verifyRes.json();
      if (!verifyJson || verifyJson.success !== true) {
        return json({ error: "Contrôle anti-robot échoué. Réessayez.", code: "captcha_failed" }, 400);
      }
    } catch {
      return json({ error: "Contrôle anti-robot indisponible. Réessayez.", code: "captcha_failed" }, 400);
    }
  }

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
  await sbFetch(
    "POST",
    "/rest/v1/profiles",
    { id: payload.id, full_name: name, school },
    { Prefer: "resolution=merge-duplicates,return=minimal" },
  );
  const profile = await getProfile(payload.id);
  const user = publicUser(payload, profile);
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
    const profile = await getProfile(user.id);
    if (profile && profile.suspended === true) {
      return json(
        {
          error: profile.blocked_message || "Votre compte a été bloqué par l'administrateur.",
          code: "account_suspended",
          blocked: true,
          message: profile.blocked_message || "",
        },
        403,
      );
    }
    const token = await signSession(user.id);
    return json({ user: publicUser(payload.user, profile), token }, 200, { "Set-Cookie": sessionCookie(token) });
  }
  if ([400, 401, 422].includes(status)) {
    return json({ error: "Identifiants incorrects.", code: "invalid_credentials" }, 401);
  }
  return json({ error: "Service de comptes indisponible. Réessayez.", code: "server_error" }, 503);
}

async function handleMe(req: Request): Promise<Response> {
  const uid = await verifyUid(req);
  if (!uid) return json({ user: null });
  const user = await adminGetUser(uid);
  if (!user) return json({ user: null }, 200, { "Set-Cookie": clearCookie() });
  const profile = await getProfile(uid);
  if (profile && profile.suspended === true) {
    return json(
      {
        blocked: true,
        code: "account_suspended",
        message: profile.blocked_message || "",
        user: null,
      },
      403,
    );
  }
  return json({ user: publicUser(user, profile) });
}

async function verifyCurrentPassword(email: string, password: string): Promise<boolean> {
  const { status } = await sbFetch(
    "POST",
    "/auth/v1/token?grant_type=password",
    { email, password },
    { apikey: anonKey(), Authorization: "Bearer " + anonKey() },
  );
  return status === 200;
}

async function handleChangePassword(req: Request): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const current = String(data.current_password || "");
  const next = String(data.new_password || "");
  const pwErr = passwordError(next);
  if (pwErr) {
    return json({ error: pwErr, code: "validation.password" }, 400);
  }
  const authUser = await adminGetUser(uid);
  if (!authUser || !authUser.email) return json({ error: "Compte introuvable.", code: "not_found" }, 404);
  if (!(await verifyCurrentPassword(authUser.email, current))) {
    return json({ error: "Mot de passe actuel incorrect.", code: "invalid_current_password" }, 400);
  }
  const { status } = await sbFetch("PUT", "/auth/v1/admin/users/" + encodeURIComponent(uid), { password: next });
  if (status !== 200) return json({ error: "Modification impossible.", code: "server_error" }, 503);
  return json({ ok: true });
}

async function handleForgotPassword(req: Request): Promise<Response> {
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const email = String(data.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "E-mail invalide.", code: "validation.email" }, 400);
  }
  const settings = await getSettings();
  const siteUrl = String(settings.site_url || SETTING_DEFAULTS.site_url).replace(/\/+$/, "");
  const redirect = siteUrl + "/reset-password.html";
  await sbFetch(
    "POST",
    "/auth/v1/recover?redirect_to=" + encodeURIComponent(redirect),
    { email },
    { apikey: anonKey(), Authorization: "Bearer " + anonKey() },
  );
  // Toujours répondre OK (pas d'énumération d'e-mails).
  return json({ ok: true });
}

async function handleResetPassword(req: Request): Promise<Response> {
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const accessToken = String(data.access_token || "").trim();
  const next = String(data.new_password || "");
  const pwErr = passwordError(next);
  if (pwErr) {
    return json({ error: pwErr, code: "validation.password" }, 400);
  }
  if (!accessToken) return json({ error: "Lien de réinitialisation invalide.", code: "invalid_token" }, 400);
  const { status, payload } = await sbFetch(
    "GET",
    "/auth/v1/user",
    undefined,
    { apikey: anonKey(), Authorization: "Bearer " + accessToken },
  );
  if (status !== 200 || !payload || !payload.id) {
    return json({ error: "Lien de réinitialisation expiré ou invalide.", code: "invalid_token" }, 400);
  }
  const uid = payload.id;
  const update = await sbFetch("PUT", "/auth/v1/admin/users/" + encodeURIComponent(uid), { password: next });
  if (update.status !== 200) return json({ error: "Réinitialisation impossible.", code: "server_error" }, 503);
  return json({ ok: true });
}

async function handleProfile(req: Request): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const data = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = String(data.name || "").trim().slice(0, 80);
  const school = String(data.school || "").trim().slice(0, 100);
  if (name.length < 2) return json({ error: "Le nom est requis (2 caractères minimum).", code: "validation.name" }, 400);
  const patch: Record<string, any> = { full_name: name, school };
  if ("avatar" in data) {
    const avatar = cleanAvatar(data.avatar);
    if (avatar === null) {
      return json({ error: "Image de profil invalide (formats acceptés : JPG, PNG, WebP).", code: "validation.avatar" }, 400);
    }
    patch.avatar = avatar;
  }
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
    patch,
    { Prefer: "return=minimal" },
  );
  const profile = await getProfile(uid);
  return json({ user: publicUser(payload, profile) });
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
  if (content && typeof content === "object") {
    const meta = content.meta || {};
    if (meta.unit !== undefined && meta.unit !== null) {
      const lang = String(meta.language || SUBJECT_LANGUAGES[meta.subject] || "fr");
      content = { ...content, meta: { ...meta, unit: localizeUnit(meta.unit, lang) } };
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
    school: row.school || "",
    share_slug: row.share_slug || null,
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
    school: String(data.school || (existing && existing.school) || "").slice(0, 100),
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

async function handleFicheShare(req: Request, id: string, method: string): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/fiches?select=*&id=eq." + encodeURIComponent(id) + "&user_id=eq." + encodeURIComponent(uid) + "&limit=1",
  );
  const existing = status === 200 && Array.isArray(payload) ? payload[0] : null;
  if (!existing) return json({ error: "Fiche introuvable.", code: "not_found" }, 404);
  if (method === "DELETE") {
    await sbFetch(
      "PATCH",
      "/rest/v1/fiches?id=eq." + encodeURIComponent(id),
      { share_slug: null },
      { Prefer: "return=minimal" },
    );
    return json({ ok: true, slug: null });
  }
  let slug = existing.share_slug || "";
  if (!slug) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    slug = "s" + Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
    const patch = await sbFetch(
      "PATCH",
      "/rest/v1/fiches?id=eq." + encodeURIComponent(id),
      { share_slug: slug },
      { Prefer: "return=minimal" },
    );
    if (patch.status !== 204 && patch.status !== 200) {
      return json({ error: "Partage impossible.", code: "server_error" }, 503);
    }
  }
  return json({ ok: true, slug });
}

async function handleShareGet(slug: string): Promise<Response> {
  if (!slug) return json({ error: "Lien invalide.", code: "not_found" }, 404);
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/fiches?select=*&share_slug=eq." + encodeURIComponent(slug) + "&limit=1",
  );
  const row = status === 200 && Array.isArray(payload) ? payload[0] : null;
  if (!row) return json({ error: "Fiche introuvable ou partage désactivé.", code: "not_found" }, 404);
  const fiche = fichePublic(row);
  delete fiche.user_id;
  delete fiche.author_email;
  delete fiche.usage;
  return json({ fiche });
}

async function handleAnalytics(req: Request): Promise<Response> {
  const settings = await getSettings();
  if (settings.analytics_enabled === false) return json({ ok: true });
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const path = String(data.path || "").trim().slice(0, 120);
  if (path) {
    try {
      await sbFetch("POST", "/rest/v1/page_views", { path }, { Prefer: "return=minimal" });
    } catch {
      // analytics ne bloque jamais
    }
  }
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
  ar: "Consigne stricte : toute la fiche (le titre de la leçon, les titres des phases, objectifs, étapes, notes) doit être rédigée en arabe, jamais en français ni en translittération latine.",
  en: "Strict rule: the whole fiche (lesson title, phase titles, objectives, steps, notes) must be written in English only, never in French. Example phase title: “Phase 1: Warm-up and discovery (10 min)”.",
  es: "Regla estricta: toda la ficha (título de la lección, títulos de las fases, objetivos, etapas, notas) debe estar redactada en español, nunca en francés. Ejemplo de título de fase: «Fase 1: Situación inicial y descubrimiento (10 min)». Strict rule: write everything in Spanish, never in French.",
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

const UNIT_WORDS: Record<string, string> = { ar: "الوحدة", fr: "Unité", en: "Unit", es: "Unidad" };

function localizeUnit(value: unknown, lang: string): string {
  const raw = String(value == null ? "" : value).trim();
  if (!raw) return "";
  const target = UNIT_WORDS[lang] ? lang : "fr";
  const label = UNIT_WORDS[target];
  const lower = raw.toLowerCase();
  const match = lower.match(/^(unite|unité|unit|unidad|الوحدة|الوحده|وحدة)(?=$|[\s0-9\u0660-\u0669:.\-–])/);
  if (match) {
    const tail = raw.slice(match[1].length).replace(/^[\s:\-–]+/, "").trim();
    return label + (tail ? " " + tail : "");
  }
  if (/^[0-9\u0660-\u0669]+$/.test(raw)) return label + " " + raw;
  return raw;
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
  const language = detectLanguage(payload);
  return {
    level: LEVELS.includes(payload.level) ? payload.level : "ce2",
    subject: SUBJECTS.includes(payload.subject) ? payload.subject : "francais",
    unit: localizeUnit(clean(payload.unit, 80), language),
    title,
    duration,
    material: clean(payload.material, 500),
    language,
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
    `  "title": "string : titre de la leçon traduit et rédigé dans la langue de la fiche (${LANGUAGE_NAMES[lang] || "français"})",`,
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
    "- Le champ \"title\" doit être le titre de la leçon TRADUIT et rédigé dans la même langue que le reste de la fiche. Exemple : si la matière est l'arabe et que l'enseignant a saisi un titre en français, en darija ou en translittération latine (ex. « al maf3oul almotla9 »), écris le titre en arabe correct (ex. « المفعول المطلق »). Ne recopie jamais un titre latin dans une fiche en arabe.",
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
    `- Leçon (sujet choisi par l'enseignant, à traduire dans le titre et le contenu de la fiche) : ${p.title}`,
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
  const title = clean(data.title, 120) || payload.title;
  return {
    meta: {
      level: payload.level,
      subject: payload.subject,
      unit: localizeUnit(payload.unit || "", payload.language || "fr"),
      title,
      duration_min: payload.duration,
      language: payload.language,
      date: contentDate,
    },
    lecon: clean(data.lecon, 800) || title,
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

function rateLimited(ip: string, limit = RATE_LIMIT): boolean {
  const now = Date.now();
  const cutoff = now - 3600_000;
  const list = (rateHits.get(ip) || []).filter((t) => t > cutoff);
  if (list.length >= limit) {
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

const signupHits = new Map<string, number[]>();

function signupRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - 3600_000;
  const list = (signupHits.get(ip) || []).filter((t) => t > cutoff);
  if (list.length >= 10) {
    signupHits.set(ip, list);
    return true;
  }
  list.push(now);
  signupHits.set(ip, list);
  return false;
}

async function countRecentGenerations(query: string): Promise<number> {
  const { status, payload } = await sbFetch("GET", "/rest/v1/generations?select=id&" + query);
  return status === 200 && Array.isArray(payload) ? payload.length : 0;
}

async function handleGenerate(req: Request): Promise<Response> {
  const ip =
    req.headers.get("cf-connecting-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  const settings = await getSettings();

  // Génération strictement réservée aux comptes connectés (protège les tokens DeepSeek).
  const userId = await currentUid(req);
  if (!userId) {
    return json(
      {
        error: "Vous n'avez pas accès à la génération sans compte. Connectez-vous ou créez un compte.",
        code: "login_required",
      },
      401,
    );
  }
  const userProfile = await getProfile(userId);
  const isAdmin = !!userProfile && userProfile.role === "admin";
  if (settings.maintenance_mode === true && !isAdmin) {
    return json(
      {
        error: String(settings.maintenance_message || "Le site est momentanément en maintenance."),
        code: "maintenance",
      },
      503,
    );
  }
  if (settings.payment_required !== false && !isAdmin && !(userProfile && userProfile.paid === true)) {
    return json(
      {
        error: String(settings.payment_message || SETTING_DEFAULTS.payment_message),
        code: "payment_required",
        payment_required: true,
        payment_url: String(settings.payment_url || ""),
      },
      403,
    );
  }

  const limit = Math.max(1, Number(settings.generate_limit_per_hour) || RATE_LIMIT);
  const userLimit = Math.max(1, Number(settings.user_limit_per_hour) || 20);
  const cutoffIso = new Date(Date.now() - 3600_000).toISOString();
  const userCount = await countRecentGenerations(
    "user_id=eq." + encodeURIComponent(userId) + "&created_at=gte." + encodeURIComponent(cutoffIso),
  );
  if (userCount >= userLimit) {
    return json(
      {
        error: "Limite de générations atteinte pour votre compte. Réessayez plus tard.",
        code: "user_rate_limit",
      },
      429,
    );
  }
  const ipCount = await countRecentGenerations(
    "ip=eq." + encodeURIComponent(ip) + "&created_at=gte." + encodeURIComponent(cutoffIso),
  );
  if (ipCount >= limit) {
    return json({ error: "Limite de générations atteinte pour le moment. Réessayez plus tard.", code: "rate_limit" }, 429);
  }
  if (settings.ai_enabled === false) {
    return json({ error: "La génération IA est désactivée par l'administrateur.", code: "ai_disabled" }, 503);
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
  const envModel = env("DEEPSEEK_MODEL", "deepseek-chat") || "deepseek-chat";
  const model = settings.ai_model === "deepseek-flash" || settings.ai_model === "deepseek-chat"
    ? settings.ai_model
    : envModel;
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
    await logGeneration({
      user_id: userId,
      provider: "deepseek",
      model,
      status: "ok",
      prompt_tokens: usage.prompt_tokens,
      completion_tokens: usage.completion_tokens,
      total_tokens: usage.total_tokens,
      cached_tokens: usage.cached_tokens,
      reasoning_tokens: usage.reasoning_tokens,
      duration_ms: usage.duration_ms,
      ip,
    });
    return json({ content, provider: "deepseek", usage });
  } catch (err) {
    console.error("[generate] fallback:", err instanceof Error ? err.message : String(err));
    await logGeneration({
      user_id: userId,
      provider: "deepseek",
      model,
      status: "error",
      duration_ms: Date.now() - started,
      ip,
    });
    return json({ error: "Génération IA indisponible.", code: "generation_failed" }, 502);
  }
}

// ---------- Administration ----------
function estimateCostUsd(gens: any[]): number {
  let prompt = 0, completion = 0, cached = 0;
  for (const g of gens) {
    prompt += Number(g.prompt_tokens) || 0;
    completion += Number(g.completion_tokens) || 0;
    cached += Number(g.cached_tokens) || 0;
  }
  const nonCached = Math.max(0, prompt - cached);
  return (nonCached * 0.27 + cached * 0.07 + completion * 1.1) / 1e6;
}

function periodCutoff(period: string): number {
  const p = ["7", "30", "all"].includes(period) ? period : "30";
  if (p === "all") return 0;
  return Date.now() - (p === "7" ? 7 : 30) * 86400000;
}

async function handleAdminStats(period = "30"): Promise<Response> {
  const [authRes, profRes, fichesRes, genRes, viewsRes] = await Promise.all([
    sbFetch("GET", "/auth/v1/admin/users?page=1&per_page=1000"),
    sbFetch("GET", "/rest/v1/profiles?select=*"),
    sbFetch("GET", "/rest/v1/fiches?select=id,user_id,visibility,status,updated_at"),
    sbFetch("GET", "/rest/v1/generations?select=*&order=created_at.desc&limit=10000"),
    sbFetch("GET", "/rest/v1/page_views?select=path,created_at&order=created_at.desc&limit=5000"),
  ]);
  const authUsers = authRes.payload && Array.isArray(authRes.payload.users) ? authRes.payload.users : [];
  const profiles = Array.isArray(profRes.payload) ? profRes.payload : [];
  const fiches = Array.isArray(fichesRes.payload) ? fichesRes.payload : [];
  const allGens = Array.isArray(genRes.payload) ? genRes.payload : [];
  const allViews = Array.isArray(viewsRes.payload) ? viewsRes.payload : [];
  const periodKey = ["7", "30", "all"].includes(period) ? period : "30";
  const cutoff = periodCutoff(periodKey);
  const gens = cutoff
    ? allGens.filter((g: any) => new Date(g.created_at).getTime() >= cutoff)
    : allGens;

  const now = new Date();
  const todayStart = new Date(now.toISOString().slice(0, 10) + "T00:00:00.000Z").getTime();
  const weekStart = now.getTime() - 7 * 86400000;
  const tokens = { prompt: 0, completion: 0, total: 0, cached: 0 };
  for (const g of gens) {
    tokens.prompt += Number(g.prompt_tokens) || 0;
    tokens.completion += Number(g.completion_tokens) || 0;
    tokens.total += Number(g.total_tokens) || 0;
    tokens.cached += Number(g.cached_tokens) || 0;
  }
  const costUsd = estimateCostUsd(gens);

  const profMap = new Map(profiles.map((p: any) => [p.id, p]));
  const authMap = new Map(authUsers.map((u: any) => [u.id, u]));
  const userLabel = (uid: string) => {
    if (!uid) return "Invit?";
    const p: any = profMap.get(uid);
    if (p && p.full_name) return p.full_name;
    const u: any = authMap.get(uid);
    return (u && u.email) || p?.full_name || "Utilisateur";
  };
  const userEmail = (uid: string) => {
    const u: any = authMap.get(uid);
    if (u && u.email) return u.email;
    const p: any = profMap.get(uid);
    return (p && p.email) || "";
  };

  const dayCounts = new Map<string, number>();
  const dayAgg = new Map<string, { count: number; prompt: number; completion: number; cached: number }>();
  const perUserMap = new Map<string, any>();
  for (const g of gens) {
    const day = String(g.created_at || "").slice(0, 10);
    if (day) {
      dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
      const agg = dayAgg.get(day) || { count: 0, prompt: 0, completion: 0, cached: 0 };
      agg.count += 1;
      agg.prompt += Number(g.prompt_tokens) || 0;
      agg.completion += Number(g.completion_tokens) || 0;
      agg.cached += Number(g.cached_tokens) || 0;
      dayAgg.set(day, agg);
    }
    if (g.user_id) {
      const entry = perUserMap.get(g.user_id) || {
        user_id: g.user_id,
        user: userLabel(g.user_id),
        email: userEmail(g.user_id),
        generations: 0,
        prompt_tokens: 0,
        completion_tokens: 0,
        cached_tokens: 0,
        total_tokens: 0,
      };
      entry.generations += 1;
      entry.prompt_tokens += Number(g.prompt_tokens) || 0;
      entry.completion_tokens += Number(g.completion_tokens) || 0;
      entry.cached_tokens += Number(g.cached_tokens) || 0;
      entry.total_tokens += Number(g.total_tokens) || 0;
      perUserMap.set(g.user_id, entry);
    }
  }
  const perUser = Array.from(perUserMap.values())
    .map((u: any) => ({ ...u, costUsd: estimateCostUsd([{ prompt_tokens: u.prompt_tokens, completion_tokens: u.completion_tokens, cached_tokens: u.cached_tokens }]) }))
    .sort((a: any, b: any) => b.costUsd - a.costUsd);

  const daysCount = periodKey === "7" ? 7 : 30;
  const series: Array<{ date: string; label: string; count: number; costUsd: number }> = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const agg = dayAgg.get(key);
    series.push({
      date: key,
      label: key.slice(5),
      count: dayCounts.get(key) || 0,
      costUsd: agg ? estimateCostUsd([{ prompt_tokens: agg.prompt, completion_tokens: agg.completion, cached_tokens: agg.cached }]) : 0,
    });
  }

  const recent = gens.slice(0, 12).map((g: any) => ({
    id: g.id,
    created_at: g.created_at,
    status: g.status,
    model: g.model,
    total_tokens: Number(g.total_tokens) || 0,
    prompt_tokens: Number(g.prompt_tokens) || 0,
    completion_tokens: Number(g.completion_tokens) || 0,
    user: userLabel(g.user_id),
  }));

  const viewsFiltered = cutoff
    ? allViews.filter((v: any) => new Date(v.created_at).getTime() >= cutoff)
    : allViews;
  const viewPages = new Map<string, number>();
  for (const v of viewsFiltered) {
    const p = String(v.path || "/").slice(0, 80);
    viewPages.set(p, (viewPages.get(p) || 0) + 1);
  }
  const topPages = Array.from(viewPages.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([path, count]) => ({ path, count }));
  const visits = {
    total: viewsFiltered.length,
    today: viewsFiltered.filter((v: any) => new Date(v.created_at).getTime() >= todayStart).length,
    week: viewsFiltered.filter((v: any) => new Date(v.created_at).getTime() >= weekStart).length,
    topPages,
  };

  return json({
    period: periodKey,
    visits,
    usersCount: authUsers.length,
    adminsCount: profiles.filter((p: any) => p.role === "admin").length,
    suspendedCount: profiles.filter((p: any) => p.suspended === true).length,
    fichesCount: fiches.length,
    publicFichesCount: fiches.filter((f: any) => f.visibility === "public" && f.status === "published").length,
    generationsCount: gens.length,
    generationsAllTime: allGens.length,
    generationsToday: gens.filter((g: any) => new Date(g.created_at).getTime() >= todayStart).length,
    generationsWeek: gens.filter((g: any) => new Date(g.created_at).getTime() >= weekStart).length,
    tokens,
    costUsd,
    costMad: costUsd * 10,
    series,
    perUser,
    recent,
  });
}

async function handleAdminUsers(): Promise<Response> {
  const [authRes, profRes, fichesRes] = await Promise.all([
    sbFetch("GET", "/auth/v1/admin/users?page=1&per_page=1000"),
    sbFetch("GET", "/rest/v1/profiles?select=*"),
    sbFetch("GET", "/rest/v1/fiches?select=user_id"),
  ]);
  const authUsers = authRes.payload && Array.isArray(authRes.payload.users) ? authRes.payload.users : [];
  const profiles = Array.isArray(profRes.payload) ? profRes.payload : [];
  const fiches = Array.isArray(fichesRes.payload) ? fichesRes.payload : [];
  const counts = new Map<string, number>();
  for (const f of fiches) counts.set(f.user_id, (counts.get(f.user_id) || 0) + 1);
  const profMap = new Map(profiles.map((p: any) => [p.id, p]));
  const users = authUsers
    .map((u: any) => {
      const p: any = profMap.get(u.id) || {};
      const meta = u.user_metadata || {};
      return {
        id: u.id,
        email: u.email || "",
        name: p.full_name || meta.full_name || "",
        school: p.school || meta.school || "",
        avatar: p.avatar || "",
        role: p.role || "teacher",
        paid: (p.role || "teacher") === "admin" ? true : p.paid === true,
        suspended: p.suspended === true,
        blocked_message: p.blocked_message || "",
        created_at: u.created_at || "",
        last_sign_in_at: u.last_sign_in_at || "",
        fiches_count: counts.get(u.id) || 0,
      };
    })
    .sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at)));
  return json({ users });
}

async function handleAdminUserDetails(targetId: string): Promise<Response> {
  const authUser = await adminGetUser(targetId);
  if (!authUser) return json({ error: "Utilisateur introuvable.", code: "not_found" }, 404);
  const [profile, fichesRes, genRes] = await Promise.all([
    getProfile(targetId),
    sbFetch("GET", "/rest/v1/fiches?select=*&user_id=eq." + encodeURIComponent(targetId) + "&order=updated_at.desc"),
    sbFetch("GET", "/rest/v1/generations?select=*&user_id=eq." + encodeURIComponent(targetId) + "&order=created_at.desc&limit=5000"),
  ]);
  const fiches = Array.isArray(fichesRes.payload) ? fichesRes.payload : [];
  const gens = Array.isArray(genRes.payload) ? genRes.payload : [];
  const tokens = { prompt: 0, completion: 0, total: 0, cached: 0 };
  for (const g of gens) {
    tokens.prompt += Number(g.prompt_tokens) || 0;
    tokens.completion += Number(g.completion_tokens) || 0;
    tokens.total += Number(g.total_tokens) || 0;
    tokens.cached += Number(g.cached_tokens) || 0;
  }
  return json({
    user: {
      ...publicUser(authUser, profile || {}),
      suspended: !!(profile && profile.suspended),
      paid: !!(profile && (profile.paid === true || profile.role === "admin")),
      blocked_message: (profile && profile.blocked_message) || "",
      last_sign_in_at: authUser.last_sign_in_at || "",
    },
    fiches: fiches.map(fichePublic),
    stats: {
      generations: gens.length,
      tokens,
      costUsd: estimateCostUsd(gens),
      lastGeneration: gens.length ? gens[0].created_at : null,
    },
  });
}

async function handleAdminFiches(): Promise<Response> {
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/fiches?select=*&order=updated_at.desc",
  );
  if (status !== 200 || !Array.isArray(payload)) {
    return json({ error: "Lecture des fiches impossible.", code: "server_error" }, 503);
  }
  return json({ fiches: payload.map(fichePublic) });
}

// ---------- Biblioth?que officielle ----------
function libraryPublic(row: any): any {
  let content = row.content;
  if (typeof content === "string") {
    try {
      content = JSON.parse(content);
    } catch {
      content = {};
    }
  }
  if (!content || typeof content !== "object") content = {};
  const meta = content.meta || {};
  content.meta = {
    ...meta,
    title: meta.title || row.title || "",
    level: meta.level || row.level || "ce2",
    subject: meta.subject || row.subject || "francais",
    unit: meta.unit !== undefined ? meta.unit : row.unit || "",
    duration_min: meta.duration_min || 45,
    language: meta.language || "fr",
    date: meta.date || String(row.created_at || "").slice(0, 10),
  };
  return {
    id: row.id,
    author: row.author || "Fiches.ma",
    author_email: "",
    visibility: "public",
    status: "published",
    provider: "library",
    design: row.design || "classic",
    color: row.color || "#6A3D9A",
    content,
    featured: row.featured === true,
    official: true,
    created_at: row.created_at || "",
    updated_at: row.updated_at || "",
  };
}

async function handleLibraryList(): Promise<Response> {
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/library_fiches?select=*&order=featured.desc,updated_at.desc",
  );
  if (status !== 200 || !Array.isArray(payload)) return json({ fiches: [] });
  return json({ fiches: payload.map(libraryPublic) });
}

async function handleAdminLibraryAdd(data: Record<string, any>): Promise<Response> {
  const ficheId = String(data.fiche_id || "").trim();
  if (!ficheId) return json({ error: "Fiche manquante.", code: "validation.fiche_id" }, 400);
  const { status: fs, payload: fp } = await sbFetch(
    "GET",
    "/rest/v1/fiches?select=*&id=eq." + encodeURIComponent(ficheId) + "&limit=1",
  );
  const fiche = fs === 200 && Array.isArray(fp) ? fp[0] : null;
  if (!fiche) return json({ error: "Fiche introuvable.", code: "not_found" }, 404);
  let content = fiche.content;
  if (typeof content === "string") {
    try { content = JSON.parse(content); } catch { content = {}; }
  }
  const meta = (content && content.meta) || {};
  const row = {
    id: "lib-" + ficheId,
    title: meta.title || "Fiche",
    level: meta.level || "ce2",
    subject: meta.subject || "francais",
    unit: meta.unit || "",
    content: content || {},
    design: fiche.design || "classic",
    color: fiche.color || "#6A3D9A",
    author: data.author || fiche.author || "Fiches.ma",
    featured: data.featured === true,
    updated_at: new Date().toISOString(),
  };
  const { status, payload } = await sbFetch(
    "POST",
    "/rest/v1/library_fiches?on_conflict=id",
    row,
    { Prefer: "resolution=merge-duplicates,return=representation" },
  );
  if (status !== 200 && status !== 201) {
    return json({ error: "Ajout ? la biblioth?que impossible.", code: "server_error" }, 503);
  }
  return json({ fiche: libraryPublic(Array.isArray(payload) ? payload[0] : row) });
}

async function handleAdminLibraryUpdate(req: Request, id: string): Promise<Response> {
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const current = await sbFetch(
    "GET",
    "/rest/v1/library_fiches?select=*&id=eq." + encodeURIComponent(id) + "&limit=1",
  );
  const existing = current.status === 200 && Array.isArray(current.payload) ? current.payload[0] : null;
  if (!existing) return json({ error: "Fiche introuvable.", code: "not_found" }, 404);
  const patch: Record<string, any> = {};
  if ("featured" in data) patch.featured = data.featured === true;
  if ("title" in data && String(data.title || "").trim()) patch.title = String(data.title).trim().slice(0, 160);
  if ("level" in data && LEVELS.includes(data.level)) patch.level = data.level;
  if ("subject" in data && SUBJECTS.includes(data.subject)) patch.subject = data.subject;
  if ("unit" in data) patch.unit = String(data.unit || "").slice(0, 80);
  if ("design" in data && DESIGNS.includes(data.design)) patch.design = data.design;
  if ("color" in data && COLOR_RE.test(String(data.color || ""))) patch.color = String(data.color).toUpperCase();
  if ("content" in data && data.content && typeof data.content === "object") patch.content = data.content;
  if (patch.title || patch.level || patch.subject || patch.unit !== undefined) {
    let content = existing.content;
    if (typeof content === "string") {
      try { content = JSON.parse(content); } catch { content = {}; }
    }
    content = content && typeof content === "object" ? content : {};
    content.meta = {
      ...(content.meta || {}),
      ...(patch.title ? { title: patch.title } : {}),
      ...(patch.level ? { level: patch.level } : {}),
      ...(patch.subject ? { subject: patch.subject } : {}),
      ...(patch.unit !== undefined ? { unit: patch.unit } : {}),
    };
    patch.content = content;
  }
  if (!Object.keys(patch).length) return json({ error: "Rien ? modifier.", code: "validation.payload" }, 400);
  patch.updated_at = new Date().toISOString();
  const { status, payload } = await sbFetch(
    "PATCH",
    "/rest/v1/library_fiches?id=eq." + encodeURIComponent(id),
    patch,
    { Prefer: "return=representation" },
  );
  if (status !== 200 || !Array.isArray(payload) || !payload.length) {
    return json({ error: "Mise ? jour impossible.", code: "server_error" }, 503);
  }
  return json({ fiche: libraryPublic(payload[0]) });
}

// ---------- Notifications ----------
function notificationPublic(n: any): any {
  return {
    id: n.id,
    title: n.title || "",
    body: n.body || "",
    created_at: n.created_at || "",
    read_at: n.read_at || null,
    reply: n.reply || "",
    replied_at: n.replied_at || null,
  };
}

async function unreadNotificationsCount(uid: string): Promise<number> {
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/notifications?select=id&user_id=eq." + encodeURIComponent(uid) + "&read_at=is.null",
  );
  return status === 200 && Array.isArray(payload) ? payload.length : 0;
}

async function handleNotificationsList(req: Request): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/notifications?select=*&user_id=eq." + encodeURIComponent(uid) + "&order=created_at.desc&limit=100",
  );
  const rows = status === 200 && Array.isArray(payload) ? payload : [];
  const unread = rows.filter((n: any) => !n.read_at).length;
  return json({ notifications: rows.map(notificationPublic), unread_count: unread });
}

async function handleNotificationRead(req: Request, id: string): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  await sbFetch(
    "PATCH",
    "/rest/v1/notifications?id=eq." + encodeURIComponent(id) + "&user_id=eq." + encodeURIComponent(uid) + "&read_at=is.null",
    { read_at: new Date().toISOString() },
    { Prefer: "return=minimal" },
  );
  return json({ ok: true, unread_count: await unreadNotificationsCount(uid) });
}

async function handleNotificationDelete(req: Request, id: string): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const { status } = await sbFetch(
    "DELETE",
    "/rest/v1/notifications?id=eq." + encodeURIComponent(id) + "&user_id=eq." + encodeURIComponent(uid),
    undefined,
    { Prefer: "return=minimal" },
  );
  if (status !== 204 && status !== 200) {
    return json({ error: "Suppression impossible.", code: "server_error" }, 503);
  }
  return json({ ok: true, unread_count: await unreadNotificationsCount(uid) });
}

async function handleNotificationReply(req: Request, id: string): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const message = String(data.message || "").trim().slice(0, 800);
  if (!message) return json({ error: "La réponse est vide.", code: "validation.reply" }, 400);
  const existing = await sbFetch(
    "GET",
    "/rest/v1/notifications?select=*&id=eq." + encodeURIComponent(id) + "&user_id=eq." + encodeURIComponent(uid) + "&limit=1",
  );
  const row = existing.status === 200 && Array.isArray(existing.payload) ? existing.payload[0] : null;
  if (!row) return json({ error: "Message introuvable.", code: "not_found" }, 404);
  const now = new Date().toISOString();
  const patch: Record<string, any> = { reply: message, replied_at: now };
  if (!row.read_at) patch.read_at = now;
  const { status } = await sbFetch(
    "PATCH",
    "/rest/v1/notifications?id=eq." + encodeURIComponent(id) + "&user_id=eq." + encodeURIComponent(uid),
    patch,
    { Prefer: "return=minimal" },
  );
  if (status !== 204 && status !== 200) {
    return json({ error: "Envoi de la réponse impossible.", code: "server_error" }, 503);
  }
  const adminRes = await sbFetch("GET", "/rest/v1/profiles?select=id&role=eq.admin&limit=1");
  const adminRow = adminRes.status === 200 && Array.isArray(adminRes.payload) ? adminRes.payload[0] : null;
  const adminId = adminRow && adminRow.id ? String(adminRow.id) : "";

  /* L'admin répond à une réponse d'un client depuis sa page Messages :
     le message part uniquement au client concerné (created_by = uid du client). */
  if (adminId && uid === adminId && row.user_id === adminId && row.created_by && String(row.created_by) !== adminId) {
    const targetUid = String(row.created_by);
    await sbFetch(
      "POST",
      "/rest/v1/notifications",
      {
        user_id: targetUid,
        title: "Réponse de l'administrateur",
        body: message,
        created_by: adminId,
      },
      { Prefer: "return:minimal" },
    );
    return json({ ok: true, reply: message, replied_at: now, unread_count: await unreadNotificationsCount(uid) });
  }

  /* La réponse du client apparaît uniquement dans les messages de l'administrateur. */
  if (!row.reply || row.reply !== message) {
    if (adminId && adminId !== uid) {
      const authorName = (await feedAuthorName(uid)) || "Utilisateur";
      await sbFetch(
        "POST",
        "/rest/v1/notifications",
        {
          user_id: adminId,
          title: "Réponse de " + authorName,
          body: message,
          created_by: uid,
        },
        { Prefer: "return:minimal" },
      );
    }
  }
  return json({ ok: true, reply: message, replied_at: now, unread_count: await unreadNotificationsCount(uid) });
}

async function handleAdminNotificationsList(): Promise<Response> {
  const [notifRes, profRes] = await Promise.all([
    sbFetch("GET", "/rest/v1/notifications?select=*&order=created_at.desc&limit=80"),
    sbFetch("GET", "/rest/v1/profiles?select=id,full_name"),
  ]);
  const notifications = Array.isArray(notifRes.payload) ? notifRes.payload : [];
  const profiles = Array.isArray(profRes.payload) ? profRes.payload : [];
  const profMap = new Map(profiles.map((p: any) => [p.id, p]));
  return json({
    notifications: notifications.map((n: any) => ({
      id: n.id,
      user_id: n.user_id,
      user_name: (profMap.get(n.user_id) as any)?.full_name || "Utilisateur",
      title: n.title || "",
      body: n.body || "",
      created_at: n.created_at || "",
      read_at: n.read_at || null,
      reply: n.reply || "",
      replied_at: n.replied_at || null,
    })),
  });
}

async function handleAdminNotificationsSend(data: Record<string, any>, adminUid: string): Promise<Response> {
  const title = String(data.title || "").trim().slice(0, 120);
  const body = String(data.body || "").trim().slice(0, 800);
  const target = String(data.user_id || "").trim();
  if (!title || !body) return json({ error: "Titre et message requis.", code: "validation.message" }, 400);
  let userIds: string[] = [];
  if (target) {
    if (target === adminUid) {
      return json({ error: "Choisis un destinataire autre que l'administrateur.", code: "validation.target" }, 400);
    }
    userIds = [target];
  } else {
    const { status, payload } = await sbFetch("GET", "/rest/v1/profiles?select=id,role");
    if (status === 200 && Array.isArray(payload)) {
      userIds = payload
        .filter((p: any) => String(p.id) !== String(adminUid) && p.role !== "admin")
        .map((p: any) => p.id);
    }
  }
  if (!userIds.length) return json({ error: "Aucun destinataire.", code: "no_recipient" }, 400);
  const rows = userIds.map((uid) => ({
    user_id: uid,
    title,
    body,
    created_by: adminUid,
  }));
  const { status } = await sbFetch("POST", "/rest/v1/notifications", rows, { Prefer: "return=minimal" });
  if (status !== 201 && status !== 200) {
    return json({ error: "Envoi impossible.", code: "server_error" }, 503);
  }
  return json({ ok: true, count: rows.length });
}

// ---------- Export CSV ----------
function csvCell(value: any): string {
  const s = String(value ?? "");
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

async function handleAdminExport(type: string, period = "30"): Promise<Response> {
  let header: string[] = [];
  let rows: any[][] = [];
  if (type === "users") {
    const [authRes, profRes, fichesRes] = await Promise.all([
      sbFetch("GET", "/auth/v1/admin/users?page=1&per_page=1000"),
      sbFetch("GET", "/rest/v1/profiles?select=*"),
      sbFetch("GET", "/rest/v1/fiches?select=user_id"),
    ]);
    const authUsers = authRes.payload?.users || [];
    const profiles = Array.isArray(profRes.payload) ? profRes.payload : [];
    const fiches = Array.isArray(fichesRes.payload) ? fichesRes.payload : [];
    const counts = new Map<string, number>();
    for (const f of fiches) counts.set(f.user_id, (counts.get(f.user_id) || 0) + 1);
    const profMap = new Map(profiles.map((p: any) => [p.id, p]));
    header = ["id", "email", "nom", "ecole", "role", "suspendu", "fiches", "inscription", "derniere_connexion"];
    rows = authUsers.map((u: any) => {
      const p: any = profMap.get(u.id) || {};
      return [
        u.id, u.email || "", p.full_name || u.user_metadata?.full_name || "", p.school || "",
        p.role || "teacher", p.suspended === true ? "oui" : "non", counts.get(u.id) || 0,
        u.created_at || "", u.last_sign_in_at || "",
      ];
    });
  } else if (type === "fiches") {
    const { status, payload } = await sbFetch("GET", "/rest/v1/fiches?select=*&order=updated_at.desc");
    const fiches = status === 200 && Array.isArray(payload) ? payload : [];
    header = ["id", "titre", "niveau", "matiere", "unite", "auteur", "email_auteur", "visibilite", "statut", "design", "couleur", "fournisseur", "creation", "modification"];
    rows = fiches.map((f: any) => {
      const m = (f.content && f.content.meta) || {};
      return [
        f.id, m.title || "", m.level || "", m.subject || "", m.unit || "", f.author || "",
        f.author_email || "", f.visibility || "", f.status || "", f.design || "", f.color || "",
        f.provider || "", f.created_at || "", f.updated_at || "",
      ];
    });
  } else if (type === "generations") {
    const cutoff = periodCutoff(period);
    const { status, payload } = await sbFetch("GET", "/rest/v1/generations?select=*&order=created_at.desc&limit=10000");
    const gens = status === 200 && Array.isArray(payload) ? payload : [];
    const filtered = cutoff ? gens.filter((g: any) => new Date(g.created_at).getTime() >= cutoff) : gens;
    const authRes = await sbFetch("GET", "/auth/v1/admin/users?page=1&per_page=1000");
    const authUsers = authRes.payload?.users || [];
    const emailMap = new Map(authUsers.map((u: any) => [u.id, u.email || ""]));
    header = ["id", "date", "utilisateur", "email", "modele", "statut", "tokens_entree", "tokens_sortie", "tokens_total", "tokens_cache", "duree_ms"];
    rows = filtered.map((g: any) => [
      g.id, g.created_at || "", g.user_id || "", emailMap.get(g.user_id) || "", g.model || "",
      g.status || "", g.prompt_tokens || 0, g.completion_tokens || 0, g.total_tokens || 0,
      g.cached_tokens || 0, g.duration_ms || 0,
    ]);
  } else {
    return json({ error: "Type d'export invalide.", code: "validation.type" }, 400);
  }
  const csv = "\uFEFF" + [header.map(csvCell).join(",")].concat(rows.map((r) => r.map(csvCell).join(","))).join("\r\n");
  return new Response(csv, {
    status: 200,
    headers: {
      ...CORS,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fiches-ma-' + type + '.csv"',
    },
  });
}

function randomPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const special = "!@#$%&*.-_";
  const all = upper + lower + digits + special;
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const chars = [
    upper[bytes[0] % upper.length],
    lower[bytes[1] % lower.length],
    digits[bytes[2] % digits.length],
    special[bytes[3] % special.length],
  ];
  for (let i = 4; i < bytes.length; i++) chars.push(all[bytes[i] % all.length]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = bytes[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

// ---------- Feed : news admin + réactions + commentaires ----------
const FEED_EMOJIS = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F525}", "\u{1F44F}", "\u{1F389}"];

async function feedAuthorName(uid: string): Promise<string> {
  const prof = await getProfile(uid);
  if (prof && prof.full_name) return String(prof.full_name).slice(0, 80);
  const u = await adminGetUser(uid);
  const email = (u && u.email) || "";
  return (email ? email.split("@")[0] : "Utilisateur").slice(0, 80);
}

function feedPostRow(p: any, reactions: any[], comments: any[], uid: string | null, avatars: Record<string, string> = {}): any {
  const counts = new Map<string, number>();
  const mine: string[] = [];
  for (const r of reactions) {
    if (r.post_id !== p.id) continue;
    counts.set(r.emoji, (counts.get(r.emoji) || 0) + 1);
    if (uid && r.user_id === uid) mine.push(r.emoji);
  }
  return {
    id: p.id,
    content: p.content || "",
    author_name: p.author_name || "Ousstadi",
    author_avatar: avatars[p.admin_id] || "",
    created_at: p.created_at || "",
    reactions: Array.from(counts.entries()).map(([emoji, count]) => ({ emoji, count })),
    my_reactions: mine,
    comments: comments
      .filter((c) => c.post_id === p.id)
      .map((c) => ({
        id: c.id,
        author_name: c.author_name || "Utilisateur",
        author_avatar: avatars[c.user_id] || "",
        content: c.content || "",
        created_at: c.created_at || "",
        mine: !!(uid && c.user_id === uid),
      })),
  };
}

async function handleFeedList(req: Request): Promise<Response> {
  const uid = await currentUid(req);
  const [postsRes, reactionsRes, commentsRes, profilesRes] = await Promise.all([
    sbFetch("GET", "/rest/v1/feed_posts?select=*&order=created_at.desc&limit=50"),
    sbFetch("GET", "/rest/v1/feed_reactions?select=post_id,user_id,emoji&order=created_at.asc&limit=5000"),
    sbFetch("GET", "/rest/v1/feed_comments?select=*&order=created_at.asc&limit=5000"),
    sbFetch("GET", "/rest/v1/profiles?select=id,avatar"),
  ]);
  const posts = postsRes.status === 200 && Array.isArray(postsRes.payload) ? postsRes.payload : [];
  const reactions = reactionsRes.status === 200 && Array.isArray(reactionsRes.payload) ? reactionsRes.payload : [];
  const comments = commentsRes.status === 200 && Array.isArray(commentsRes.payload) ? commentsRes.payload : [];
  const avatars: Record<string, string> = {};
  if (profilesRes.status === 200 && Array.isArray(profilesRes.payload)) {
    for (const profile of profilesRes.payload) avatars[profile.id] = String(profile.avatar || "");
  }
  return json({
    posts: posts.map((p: any) => feedPostRow(p, reactions, comments, uid, avatars)),
    emojis: FEED_EMOJIS,
  });
}

async function handleFeedLatest(): Promise<Response> {
  const { status, payload } = await sbFetch(
    "GET",
    "/rest/v1/feed_posts?select=id,created_at&order=created_at.desc&limit=1",
  );
  const row = status === 200 && Array.isArray(payload) ? payload[0] : null;
  return json({ latest: row ? { id: row.id, created_at: row.created_at } : null });
}

async function handleFeedCreate(req: Request): Promise<Response> {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const content = String(data.content || "").trim().slice(0, 3000);
  if (!content) return json({ error: "Le message est vide.", code: "validation.feed" }, 400);
  const authorName = (await feedAuthorName(admin.uid)) || "Ousstadi";
  const adminProfile = await getProfile(admin.uid);
  const { status, payload } = await sbFetch(
    "POST",
    "/rest/v1/feed_posts",
    { admin_id: admin.uid, author_name: authorName, content },
    { Prefer: "return=representation" },
  );
  const row = status === 201 || status === 200 ? (Array.isArray(payload) ? payload[0] : payload) : null;
  if (!row || !row.id) return json({ error: "Publication impossible.", code: "server_error" }, 503);
  const avatars: Record<string, string> = { [admin.uid]: adminProfile ? String(adminProfile.avatar || "") : "" };
  return json({ post: feedPostRow(row, [], [], admin.uid, avatars) });
}

async function handleFeedDelete(req: Request, id: string): Promise<Response> {
  const admin = await requireAdmin(req);
  if (admin instanceof Response) return admin;
  const { status } = await sbFetch("DELETE", "/rest/v1/feed_posts?id=eq." + encodeURIComponent(id));
  if (status !== 204 && status !== 200) return json({ error: "Suppression impossible.", code: "server_error" }, 503);
  return json({ ok: true });
}

async function handleFeedReact(req: Request, id: string): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const emoji = String(data.emoji || "");
  if (FEED_EMOJIS.indexOf(emoji) < 0) return json({ error: "Réaction invalide.", code: "validation.emoji" }, 400);
  const postRes = await sbFetch("GET", "/rest/v1/feed_posts?select=id&id=eq." + encodeURIComponent(id) + "&limit=1");
  const post = postRes.status === 200 && Array.isArray(postRes.payload) ? postRes.payload[0] : null;
  if (!post) return json({ error: "Publication introuvable.", code: "not_found" }, 404);
  const existing = await sbFetch(
    "GET",
    "/rest/v1/feed_reactions?select=id&post_id=eq." + encodeURIComponent(id) +
      "&user_id=eq." + encodeURIComponent(uid) + "&emoji=eq." + encodeURIComponent(emoji) + "&limit=1",
  );
  const row = existing.status === 200 && Array.isArray(existing.payload) ? existing.payload[0] : null;
  if (row) {
    await sbFetch("DELETE", "/rest/v1/feed_reactions?id=eq." + encodeURIComponent(row.id));
  } else {
    await sbFetch(
      "POST",
      "/rest/v1/feed_reactions",
      { post_id: id, user_id: uid, emoji },
      { Prefer: "return=minimal" },
    );
  }
  const rx = await sbFetch("GET", "/rest/v1/feed_reactions?select=user_id,emoji&post_id=eq." + encodeURIComponent(id));
  const rows = rx.status === 200 && Array.isArray(rx.payload) ? rx.payload : [];
  const counts = new Map<string, number>();
  const mine: string[] = [];
  for (const r of rows) {
    counts.set(r.emoji, (counts.get(r.emoji) || 0) + 1);
    if (r.user_id === uid) mine.push(r.emoji);
  }
  return json({
    ok: true,
    reactions: Array.from(counts.entries()).map(([emoji, count]) => ({ emoji, count })),
    my_reactions: mine,
  });
}

async function handleFeedComment(req: Request, id: string): Promise<Response> {
  const uid = await currentUid(req);
  if (!uid) return json({ error: "Connectez-vous d'abord.", code: "login_required" }, 401);
  const data = (await req.json().catch(() => ({}))) as Record<string, any>;
  const content = String(data.content || "").trim().slice(0, 1000);
  if (!content) return json({ error: "Le commentaire est vide.", code: "validation.comment" }, 400);
  const postRes = await sbFetch("GET", "/rest/v1/feed_posts?select=id&id=eq." + encodeURIComponent(id) + "&limit=1");
  const post = postRes.status === 200 && Array.isArray(postRes.payload) ? postRes.payload[0] : null;
  if (!post) return json({ error: "Publication introuvable.", code: "not_found" }, 404);
  const authorName = (await feedAuthorName(uid)) || "Utilisateur";
  const commenterProfile = await getProfile(uid);
  const authorAvatar = commenterProfile ? String(commenterProfile.avatar || "") : "";
  const { status, payload } = await sbFetch(
    "POST",
    "/rest/v1/feed_comments",
    { post_id: id, user_id: uid, author_name: authorName, content },
    { Prefer: "return=representation" },
  );
  const row = status === 201 || status === 200 ? (Array.isArray(payload) ? payload[0] : payload) : null;
  if (!row || !row.id) return json({ error: "Commentaire impossible.", code: "server_error" }, 503);
  return json({
    comment: {
      id: row.id,
      author_name: row.author_name || authorName,
      author_avatar: authorAvatar,
      content: row.content || content,
      created_at: row.created_at || "",
      mine: true,
    },
  });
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
    if (req.method === "POST" && path === "/auth/password") return await handleChangePassword(req);
    if (req.method === "POST" && path === "/auth/forgot") return await handleForgotPassword(req);
    if (req.method === "POST" && path === "/auth/reset-password") return await handleResetPassword(req);
    if (req.method === "GET" && path === "/fiches") return await handleFichesList(req);
    if (req.method === "POST" && path === "/fiches") return await handleFicheSave(req);
    const shareMatch = path.match(/^\/fiches\/([^/]+)\/share$/);
    if (shareMatch && (req.method === "POST" || req.method === "DELETE")) {
      return await handleFicheShare(req, decodeURIComponent(shareMatch[1]), req.method);
    }
    if (req.method === "DELETE" && path.startsWith("/fiches/")) {
      const id = decodeURIComponent(path.slice("/fiches/".length));
      return await handleFicheDelete(req, id);
    }
    if (req.method === "POST" && path === "/generate") return await handleGenerate(req);

    // Réglages publics + bibliothèque + notifications + partage + analytics
    if (req.method === "GET" && path === "/settings") {
      return json(publicSettings(await getSettings()));
    }
    if (req.method === "GET" && path === "/library") return await handleLibraryList();
    const publicShareMatch = path.match(/^\/share\/([^/]+)$/);
    if (req.method === "GET" && publicShareMatch) {
      return await handleShareGet(decodeURIComponent(publicShareMatch[1]));
    }
    if (req.method === "POST" && path === "/analytics") return await handleAnalytics(req);
    if (req.method === "GET" && path === "/notifications") return await handleNotificationsList(req);
    const notifReadMatch = path.match(/^\/notifications\/([^/]+)\/read$/);
    if (req.method === "POST" && notifReadMatch) {
      return await handleNotificationRead(req, decodeURIComponent(notifReadMatch[1]));
    }
    const notifReplyMatch = path.match(/^\/notifications\/([^/]+)\/reply$/);
    if (req.method === "POST" && notifReplyMatch) {
      return await handleNotificationReply(req, decodeURIComponent(notifReplyMatch[1]));
    }
    const notifDeleteMatch = path.match(/^\/notifications\/([^/]+)$/);
    if (req.method === "DELETE" && notifDeleteMatch) {
      return await handleNotificationDelete(req, decodeURIComponent(notifDeleteMatch[1]));
    }

    // Feed public (lecture) + publication admin + réactions/commentaires connectés
    if (req.method === "GET" && path === "/feed/latest") return await handleFeedLatest();
    if (req.method === "GET" && path === "/feed") return await handleFeedList(req);
    if (req.method === "POST" && path === "/feed") return await handleFeedCreate(req);
    const feedReactMatch = path.match(/^\/feed\/([^/]+)\/react$/);
    if (req.method === "POST" && feedReactMatch) {
      return await handleFeedReact(req, decodeURIComponent(feedReactMatch[1]));
    }
    const feedCommentMatch = path.match(/^\/feed\/([^/]+)\/comment$/);
    if (req.method === "POST" && feedCommentMatch) {
      return await handleFeedComment(req, decodeURIComponent(feedCommentMatch[1]));
    }
    const feedDeleteMatch = path.match(/^\/feed\/([^/]+)$/);
    if (req.method === "DELETE" && feedDeleteMatch) {
      return await handleFeedDelete(req, decodeURIComponent(feedDeleteMatch[1]));
    }

    // ---------- Routes admin ----------
    if (path === "/admin" || path.startsWith("/admin/")) {
      const admin = await requireAdmin(req);
      if (admin instanceof Response) return admin;
      const adminUid = admin.uid;
      const adminAuthUser = await adminGetUser(adminUid);
      const adminEmail = (adminAuthUser && adminAuthUser.email) || "";

      if (req.method === "GET" && path === "/admin/stats") {
        return await handleAdminStats(url.searchParams.get("period") || "30");
      }
      if (req.method === "GET" && path === "/admin/audit") {
        const { status, payload } = await sbFetch(
          "GET",
          "/rest/v1/audit_log?select=*&order=created_at.desc&limit=100",
        );
        return json({ logs: status === 200 && Array.isArray(payload) ? payload : [] });
      }
      if (req.method === "GET" && path === "/admin/export") {
        return await handleAdminExport(
          url.searchParams.get("type") || "",
          url.searchParams.get("period") || "30",
        );
      }

      // ----- Utilisateurs -----
      if (path === "/admin/users") {
        if (req.method === "GET") return await handleAdminUsers();
        if (req.method === "POST") {
          const data = (await req.json().catch(() => ({}))) as Record<string, any>;
          const name = String(data.name || "").trim().slice(0, 80);
          const email = String(data.email || "").trim().toLowerCase().slice(0, 120);
          const password = String(data.password || "").trim();
          const school = String(data.school || "").trim().slice(0, 100);
          const role = "teacher";
          if (name.length < 2) return json({ error: "Le nom est requis (2 caractères minimum).", code: "validation.name" }, 400);
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "E-mail invalide.", code: "validation.email" }, 400);
          const pwErr = passwordError(password);
          if (pwErr) return json({ error: pwErr, code: "validation.password" }, 400);
          const { status, payload } = await sbFetch("POST", "/auth/v1/admin/users", {
            email,
            password,
            email_confirm: true,
            user_metadata: { full_name: name, school },
          });
          if (status === 422) return json({ error: "Cet e-mail est déjà utilisé.", code: "email_exists" }, 409);
          if ((status !== 200 && status !== 201) || !payload || !payload.id) {
            return json({ error: "Création impossible.", code: "server_error" }, 503);
          }
          const paid = data.paid === true || role === "admin";
          await sbFetch(
            "POST",
            "/rest/v1/profiles",
            { id: payload.id, full_name: name, school, role, paid },
            { Prefer: "resolution=merge-duplicates,return=minimal" },
          );
          await logAudit(adminUid, adminEmail, "create_user", payload.id, { email, role, paid });
          const user = publicUser(payload, { full_name: name, school, role, paid });
          return json({ user }, 201);
        }
      }

      const detailsMatch = path.match(/^\/admin\/users\/([^/]+)\/details$/);
      if (req.method === "GET" && detailsMatch) {
        return await handleAdminUserDetails(decodeURIComponent(detailsMatch[1]));
      }

      const impMatch = path.match(/^\/admin\/users\/([^/]+)\/impersonate$/);
      if (req.method === "POST" && impMatch) {
        const targetId = decodeURIComponent(impMatch[1]);
        const targetAuth = await adminGetUser(targetId);
        if (!targetAuth) return json({ error: "Utilisateur introuvable.", code: "not_found" }, 404);
        const profile = await getProfile(targetId);
        const token = await signSession(targetId);
        await logAudit(adminUid, adminEmail, "impersonate", targetId, { email: targetAuth.email || "" });
        return json({ token, user: publicUser(targetAuth, profile || {}) });
      }

      const userMatch = path.match(/^\/admin\/users\/([^/]+)(?:\/(role|suspend|password|paid))?$/);
      if (userMatch) {
        const targetId = decodeURIComponent(userMatch[1]);
        const action = userMatch[2];
        if (req.method === "POST" && action === "paid") {
          const data = (await req.json().catch(() => ({}))) as Record<string, any>;
          const paid = data.paid === true;
          const { status } = await sbFetch(
            "PATCH",
            "/rest/v1/profiles?id=eq." + encodeURIComponent(targetId),
            { paid },
            { Prefer: "return=minimal" },
          );
          if (status !== 204 && status !== 200) return json({ error: "Mise à jour impossible.", code: "server_error" }, 503);
          await logAudit(adminUid, adminEmail, paid ? "set_paid" : "unset_paid", targetId, {});
          return json({ ok: true, paid });
        }
        if (req.method === "POST" && action === "role") {
          const data = (await req.json().catch(() => ({}))) as Record<string, any>;
          const role = data.role === "admin" ? "admin" : data.role === "teacher" ? "teacher" : "";
          if (!role) return json({ error: "Rôle invalide.", code: "validation.role" }, 400);
          if (role === "admin") {
            return json({ error: "Un seul administrateur est autorisé.", code: "owner_only" }, 403);
          }
          if (targetId === adminUid) {
            return json({ error: "Impossible de retirer votre propre rôle admin.", code: "self_role" }, 400);
          }
          const { status } = await sbFetch(
            "PATCH",
            "/rest/v1/profiles?id=eq." + encodeURIComponent(targetId),
            { role },
            { Prefer: "return=minimal" },
          );
          if (status !== 204 && status !== 200) return json({ error: "Mise à jour impossible.", code: "server_error" }, 503);
          await logAudit(adminUid, adminEmail, "set_role", targetId, { role });
          return json({ ok: true, role });
        }
        if (req.method === "POST" && action === "suspend") {
          const data = (await req.json().catch(() => ({}))) as Record<string, any>;
          const suspended = data.suspended === true;
          const message = String(data.message || "").trim().slice(0, 300);
          if (targetId === adminUid && suspended) {
            return json({ error: "Impossible de vous suspendre vous-même.", code: "self_suspend" }, 400);
          }
          const { status } = await sbFetch(
            "PATCH",
            "/rest/v1/profiles?id=eq." + encodeURIComponent(targetId),
            {
              suspended,
              blocked_message: suspended ? message : "",
              suspended_at: suspended ? new Date().toISOString() : null,
            },
            { Prefer: "return=minimal" },
          );
          if (status !== 204 && status !== 200) return json({ error: "Mise à jour impossible.", code: "server_error" }, 503);
          await logAudit(adminUid, adminEmail, suspended ? "suspend_user" : "unsuspend_user", targetId, { message });
          return json({ ok: true, suspended, message: suspended ? message : "" });
        }
        if (req.method === "POST" && action === "password") {
          const data = (await req.json().catch(() => ({}))) as Record<string, any>;
          const password = String(data.password || "").trim() || randomPassword();
          const pwErr = passwordError(password);
          if (pwErr) {
            return json({ error: pwErr, code: "validation.password" }, 400);
          }
          const { status } = await sbFetch(
            "PUT",
            "/auth/v1/admin/users/" + encodeURIComponent(targetId),
            { password },
          );
          if (status !== 200) return json({ error: "Réinitialisation impossible.", code: "server_error" }, 503);
          await logAudit(adminUid, adminEmail, "reset_password", targetId, {});
          return json({ ok: true, password });
        }
        if (req.method === "DELETE" && !action) {
          if (targetId === adminUid) {
            return json({ error: "Impossible de supprimer votre propre compte.", code: "self_delete" }, 400);
          }
          const { status } = await sbFetch("DELETE", "/auth/v1/admin/users/" + encodeURIComponent(targetId));
          if (status !== 200 && status !== 204) return json({ error: "Suppression impossible.", code: "server_error" }, 503);
          await logAudit(adminUid, adminEmail, "delete_user", targetId, {});
          return json({ ok: true });
        }
      }

      // ----- Fiches -----
      if (req.method === "GET" && path === "/admin/fiches") return await handleAdminFiches();
      const ficheMatch = path.match(/^\/admin\/fiches\/([^/]+)$/);
      if (ficheMatch) {
        const ficheId = decodeURIComponent(ficheMatch[1]);
        if (req.method === "POST") {
          const data = (await req.json().catch(() => ({}))) as Record<string, any>;
          const patch: Record<string, any> = {};
          if ("visibility" in data) {
            if (!["public", "private"].includes(data.visibility)) {
              return json({ error: "Visibilité invalide.", code: "validation.visibility" }, 400);
            }
            patch.visibility = data.visibility;
            patch.status = data.visibility === "public" ? "published" : "draft";
          }
          if ("content" in data) {
            const content = data.content;
            if (!content || typeof content !== "object" || !content.meta || !String(content.meta.title || "").trim()) {
              return json({ error: "Contenu de fiche invalide.", code: "validation.content" }, 400);
            }
            patch.content = content;
          }
          if ("design" in data) {
            if (!DESIGNS.includes(data.design)) return json({ error: "Design invalide.", code: "validation.design" }, 400);
            patch.design = data.design;
          }
          if ("color" in data) {
            if (!COLOR_RE.test(String(data.color || ""))) return json({ error: "Couleur invalide.", code: "validation.color" }, 400);
            patch.color = String(data.color).toUpperCase();
          }
          if (!Object.keys(patch).length) return json({ error: "Rien à modifier.", code: "validation.payload" }, 400);
          const { status, payload } = await sbFetch(
            "PATCH",
            "/rest/v1/fiches?id=eq." + encodeURIComponent(ficheId),
            patch,
            { Prefer: "return=representation" },
          );
          if (status !== 200 || !Array.isArray(payload) || !payload.length) {
            return json({ error: "Fiche introuvable.", code: "not_found" }, 404);
          }
          await logAudit(adminUid, adminEmail, "edit_fiche", ficheId, { fields: Object.keys(patch) });
          return json({ fiche: fichePublic(payload[0]) });
        }
        if (req.method === "DELETE") {
          const { status, payload } = await sbFetch(
            "DELETE",
            "/rest/v1/fiches?id=eq." + encodeURIComponent(ficheId),
            undefined,
            { Prefer: "return=representation" },
          );
          const deleted = status === 200 && Array.isArray(payload) && payload.length > 0;
          if (!deleted) return json({ error: "Fiche introuvable.", code: "not_found" }, 404);
          await logAudit(adminUid, adminEmail, "delete_fiche", ficheId, {});
          return json({ ok: true });
        }
      }

      // ----- Bibliothèque officielle -----
      if (path === "/admin/library") {
        if (req.method === "GET") return await handleLibraryList();
        if (req.method === "POST") {
          const data = (await req.json().catch(() => ({}))) as Record<string, any>;
          const response = await handleAdminLibraryAdd(data);
          const cloned = await response.clone().json().catch(() => null);
          if (response.ok) {
            await logAudit(adminUid, adminEmail, "library_add", String(data.fiche_id || ""), {});
          }
          return json(cloned || { error: "Erreur" }, response.status);
        }
      }
      const libMatch = path.match(/^\/admin\/library\/([^/]+)$/);
      if (libMatch) {
        const libId = decodeURIComponent(libMatch[1]);
        if (req.method === "POST") {
          const response = await handleAdminLibraryUpdate(req, libId);
          const cloned = await response.clone().json().catch(() => null);
          if (response.ok) await logAudit(adminUid, adminEmail, "library_update", libId, {});
          return json(cloned || { error: "Erreur" }, response.status);
        }
        if (req.method === "DELETE") {
          const { status, payload } = await sbFetch(
            "DELETE",
            "/rest/v1/library_fiches?id=eq." + encodeURIComponent(libId),
            undefined,
            { Prefer: "return=representation" },
          );
          const deleted = status === 200 && Array.isArray(payload) && payload.length > 0;
          if (!deleted) return json({ error: "Fiche introuvable.", code: "not_found" }, 404);
          await logAudit(adminUid, adminEmail, "library_delete", libId, {});
          return json({ ok: true });
        }
      }

      // ----- Notifications -----
      if (req.method === "GET" && path === "/admin/notifications") {
        return await handleAdminNotificationsList();
      }
      if (req.method === "POST" && path === "/admin/notifications") {
        const data = (await req.json().catch(() => ({}))) as Record<string, any>;
        const response = await handleAdminNotificationsSend(data, adminUid);
        const cloned = await response.clone().json().catch(() => null);
        if (response.ok) {
          await logAudit(adminUid, adminEmail, "notify", String(data.user_id || "all"), { title: data.title || "" });
        }
        return json(cloned || { error: "Erreur" }, response.status);
      }
      const adminNotifDeleteMatch = path.match(/^\/admin\/notifications\/([^/]+)$/);
      if (req.method === "DELETE" && adminNotifDeleteMatch) {
        const notifId = decodeURIComponent(adminNotifDeleteMatch[1]);
        const { status, payload } = await sbFetch(
          "DELETE",
          "/rest/v1/notifications?id=eq." + encodeURIComponent(notifId),
          undefined,
          { Prefer: "return=representation" },
        );
        const deleted = status === 200 && Array.isArray(payload) && payload.length > 0;
        if (!deleted) return json({ error: "Message introuvable.", code: "not_found" }, 404);
        await logAudit(adminUid, adminEmail, "delete_notification", notifId, {});
        return json({ ok: true });
      }

      // ----- Réglages -----
      if (path === "/admin/settings") {
        if (req.method === "GET") return json(publicSettings(await getSettings()));
        if (req.method === "POST") {
          const data = (await req.json().catch(() => ({}))) as Record<string, any>;
          const updates: Array<[string, any]> = [];
          if ("ai_enabled" in data) updates.push(["ai_enabled", data.ai_enabled === true]);
          if ("ai_model" in data) {
            if (!["deepseek-chat", "deepseek-flash"].includes(data.ai_model)) {
              return json({ error: "Modèle IA invalide.", code: "validation.model" }, 400);
            }
            updates.push(["ai_model", data.ai_model]);
          }
          if ("allow_local_fallback" in data) updates.push(["allow_local_fallback", data.allow_local_fallback !== false]);
          if ("generate_limit_per_hour" in data) {
            const n = Number(data.generate_limit_per_hour);
            if (!Number.isFinite(n) || n < 1 || n > 1000) {
              return json({ error: "La limite doit être entre 1 et 1000.", code: "validation.limit" }, 400);
            }
            updates.push(["generate_limit_per_hour", Math.floor(n)]);
          }
          if ("user_limit_per_hour" in data) {
            const n = Number(data.user_limit_per_hour);
            if (!Number.isFinite(n) || n < 1 || n > 1000) {
              return json({ error: "La limite utilisateur doit être entre 1 et 1000.", code: "validation.limit" }, 400);
            }
            updates.push(["user_limit_per_hour", Math.floor(n)]);
          }
          if ("default_design" in data) {
            if (!DESIGNS.includes(data.default_design)) {
              return json({ error: "Design invalide.", code: "validation.design" }, 400);
            }
            updates.push(["default_design", data.default_design]);
          }
          if ("default_color" in data) {
            const c = String(data.default_color || "").trim();
            if (!COLOR_RE.test(c)) return json({ error: "Couleur invalide.", code: "validation.color" }, 400);
            updates.push(["default_color", c.toUpperCase()]);
          }
          if ("announcement" in data) updates.push(["announcement", String(data.announcement || "").slice(0, 300)]);
          if ("signups_enabled" in data) updates.push(["signups_enabled", data.signups_enabled !== false]);
          if ("maintenance_mode" in data) updates.push(["maintenance_mode", data.maintenance_mode === true]);
          if ("maintenance_message" in data) {
            updates.push(["maintenance_message", String(data.maintenance_message || "").slice(0, 300) || SETTING_DEFAULTS.maintenance_message]);
          }
          if ("site_name" in data) {
            const name = String(data.site_name || "").trim().slice(0, 40);
            if (!name) return json({ error: "Nom du site requis.", code: "validation.site_name" }, 400);
            updates.push(["site_name", name]);
          }
          if ("site_color" in data) {
            const c = String(data.site_color || "").trim();
            if (!COLOR_RE.test(c)) return json({ error: "Couleur du site invalide.", code: "validation.site_color" }, 400);
            updates.push(["site_color", c.toUpperCase()]);
          }
          if ("site_tagline" in data) updates.push(["site_tagline", String(data.site_tagline || "").slice(0, 160)]);
          if ("turnstile_site_key" in data) {
            updates.push(["turnstile_site_key", String(data.turnstile_site_key || "").trim().slice(0, 120)]);
          }
          if ("turnstile_secret" in data) {
            const secret = String(data.turnstile_secret || "").trim();
            if (secret === "__clear__") updates.push(["turnstile_secret", ""]);
            else if (secret) updates.push(["turnstile_secret", secret.slice(0, 200)]);
          }
          if ("analytics_enabled" in data) updates.push(["analytics_enabled", data.analytics_enabled !== false]);
          if ("payment_required" in data) updates.push(["payment_required", data.payment_required !== false]);
          if ("payment_url" in data) {
            const u = String(data.payment_url || "").trim().slice(0, 300);
            if (u && !/^(https?:\/\/|mailto:|tel:)/i.test(u)) {
              return json({ error: "Lien de paiement invalide (https://, mailto: ou tel:).", code: "validation.payment_url" }, 400);
            }
            updates.push(["payment_url", u]);
          }
          if ("payment_message" in data) {
            updates.push(["payment_message", String(data.payment_message || "").slice(0, 400) || SETTING_DEFAULTS.payment_message]);
          }
          if ("site_url" in data) {
            const siteUrl = String(data.site_url || "").trim().replace(/\/+$/, "").slice(0, 160);
            if (siteUrl && !/^https?:\/\//i.test(siteUrl)) {
              return json({ error: "URL du site invalide.", code: "validation.site_url" }, 400);
            }
            if (siteUrl) updates.push(["site_url", siteUrl]);
          }
          for (const [key, value] of updates) {
            const ok = await saveSetting(key, value);
            if (!ok) return json({ error: "Enregistrement des réglages impossible.", code: "server_error" }, 503);
          }
          if (updates.length) {
            await logAudit(adminUid, adminEmail, "update_settings", "site", { keys: updates.map((u) => u[0]) });
          }
          return json(publicSettings(await getSettings()));
        }
      }
    }

    return json({ error: "Introuvable.", code: "not_found" }, 404);
  } catch (err) {
    console.error("[api] unexpected error:", err);
    return json({ error: "Erreur serveur.", code: "server_error" }, 500);
  }
});


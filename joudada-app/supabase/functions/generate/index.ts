// ============================================================
// fiche.ma — Edge Function : génération d'une joudada
// Déploiement : supabase functions deploy generate
// Secrets : GEMINI_API_KEY, AI_PROVIDER (gemini|openai)
// ============================================================

import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const LEVELS = ["cp", "ce1", "ce2", "cm1", "cm2"];
const SUBJECTS = ["arabe", "francais", "maths", "sciences", "islamique", "social", "art", "sport"];
const LANGS = ["ar", "fr", "en"];

const DAILY_LIMIT = Number(Deno.env.get("DAILY_LIMIT") ?? "10");

interface Payload {
  level: string;
  subject: string;
  unit?: string;
  title: string;
  duration?: number;
  language?: string;
  notes?: string;
}

interface Step {
  nom: string;
  prof: string;
  eleve: string;
}

interface Phase {
  titre: string;
  etapes: Step[];
}

interface Content {
  meta: {
    level: string;
    subject: string;
    unit: string;
    title: string;
    duration_min: number;
    language: string;
    date: string;
  };
  lecon: string;
  objectifs: string[];
  materiel: string;
  phases: Phase[];
  notes: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

function buildPrompt(p: Payload): string {
  const langName = ({ ar: "arabe", fr: "français", en: "anglais" } as Record<string, string>)[p.language ?? "ar"];
  return [
    "Tu es un(e) inspecteur(rice) pédagogique de l'enseignement primaire au Maroc.",
    "Tu rédiges des joudadas (fiches pédagogiques) claires, réalistes et conformes aux pratiques de classe.",
    `Rédige la fiche ENTIÈREMENT en ${langName}.`,
    "",
    "Contraintes de forme : réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, sans balises Markdown.",
    "Schéma exact attendu :",
    `{
  "lecon": "string",
  "objectifs": ["string", "..."],
  "materiel": "string",
  "phases": [
    {
      "titre": "string (avec la durée de la phase)",
      "etapes": [
        { "nom": "string", "prof": "string", "eleve": "string" }
      ]
    }
  ],
  "notes": "string"
}`,
    "",
    "Contraintes de fond :",
    "- 2 à 6 objectifs, formulés avec des verbes d'action.",
    "- 2 à 4 phases, dans l'ordre pédagogique, avec la durée de chaque phase dans le titre.",
    "- Chaque phase contient 1 à 3 étapes ; chaque étape décrit l'étape, l'activité du professeur et celle de l'apprenant.",
    "- La somme des durées des phases doit correspondre à la durée totale.",
    "- Le matériel est une chaîne lisible, séparée par des virgules.",
    "- Adapte le vocabulaire et les activités au niveau indiqué.",
    "- Reste concret : matériel réellement disponible dans une classe marocaine.",
    "- Aucun contenu dangereux, discriminatoire ou hors programme.",
    "",
    "Données de la leçon :",
    `- Niveau : ${p.level}`,
    `- Matière : ${p.subject}`,
    `- Unité : ${p.unit || "(non précisée)"}`,
    `- Titre : ${p.title}`,
    `- Durée totale : ${p.duration ?? 45} minutes`,
    `- Consignes supplémentaires : ${p.notes || "(aucune)"}`,
  ].join("\n");
}

async function callGemini(prompt: string): Promise<{ raw: unknown; tokensIn?: number; tokensOut?: number }> {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) throw new Error("GEMINI_API_KEY manquante");
  const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.0-flash";

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5, responseMimeType: "application/json" },
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini ${response.status} : ${(await response.text()).slice(0, 300)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return {
    raw: JSON.parse(text),
    tokensIn: data?.usageMetadata?.promptTokenCount,
    tokensOut: data?.usageMetadata?.candidatesTokenCount,
  };
}

async function callOpenAI(prompt: string): Promise<{ raw: unknown; tokensIn?: number; tokensOut?: number }> {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) throw new Error("OPENAI_API_KEY manquante");
  const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini";

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "Tu réponds uniquement en JSON valide." },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI ${response.status} : ${(await response.text()).slice(0, 300)}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content ?? "";
  return {
    raw: JSON.parse(text),
    tokensIn: data?.usage?.prompt_tokens,
    tokensOut: data?.usage?.completion_tokens,
  };
}

function cleanString(value: unknown, max: number): string {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function cleanList(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanString(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function validate(raw: unknown, payload: Payload): Content {
  if (!raw || typeof raw !== "object") throw new Error("Réponse IA invalide");
  const r = raw as Record<string, unknown>;

  const duration = Math.min(180, Math.max(15, Number(payload.duration) || 45));

  const phasesRaw = Array.isArray(r.phases) ? r.phases : [];
  const phases: Phase[] = phasesRaw
    .slice(0, 4)
    .map((item) => {
      const p = (item ?? {}) as Record<string, unknown>;
      const stepsRaw = Array.isArray(p.etapes) ? p.etapes : [];
      const etapes: Step[] = stepsRaw
        .slice(0, 3)
        .map((step) => {
          const s = (step ?? {}) as Record<string, unknown>;
          return {
            nom: cleanString(s.nom, 160),
            prof: cleanString(s.prof, 600),
            eleve: cleanString(s.eleve, 600),
          };
        })
        .filter((s) => s.nom || s.prof || s.eleve);

      return {
        titre: cleanString(p.titre, 200),
        etapes,
      };
    })
    .filter((p) => p.titre && p.etapes.length > 0);

  if (phases.length < 2) throw new Error("Phases incomplètes");

  const objectifs = cleanList(r.objectifs, 6, 300);
  if (objectifs.length < 2) throw new Error("Objectifs incomplets");

  return {
    meta: {
      level: LEVELS.includes(payload.level) ? payload.level : "ce2",
      subject: SUBJECTS.includes(payload.subject) ? payload.subject : "arabe",
      unit: cleanString(payload.unit, 80),
      title: cleanString(payload.title, 120),
      duration_min: duration,
      language: LANGS.includes(payload.language ?? "") ? (payload.language as string) : "ar",
      date: new Date().toISOString().slice(0, 10),
    },
    lecon: cleanString(r.lecon, 800) || cleanString(payload.title, 120),
    objectifs,
    materiel: cleanString(r.materiel, 500),
    phases,
    notes: cleanString(r.notes, 600),
  };
}

serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // --- Authentification ---
    const authHeader = request.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    let userId: string | null = null;

    if (token) {
      const { data, error } = await supabase.auth.getUser(token);
      if (!error && data?.user) userId = data.user.id;
    }

    const allowAnon = Deno.env.get("ALLOW_ANON") === "true";
    if (!userId && !allowAnon) return json({ error: "Authentification requise" }, 401);

    // --- Quota journalier ---
    if (userId) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from("generations")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", since);

      if ((count ?? 0) >= DAILY_LIMIT) {
        return json({ error: "Quota journalier atteint", limit: DAILY_LIMIT }, 429);
      }
    }

    // --- Payload ---
    const payload = (await request.json()) as Payload;
    if (!payload || typeof payload.title !== "string" || payload.title.trim().length < 3) {
      return json({ error: "Titre invalide" }, 400);
    }
    if (!LEVELS.includes(payload.level)) return json({ error: "Niveau invalide" }, 400);
    if (!SUBJECTS.includes(payload.subject)) return json({ error: "Matière invalide" }, 400);

    const prompt = buildPrompt(payload);
    const provider = (Deno.env.get("AI_PROVIDER") ?? "gemini").toLowerCase();

    const result = provider === "openai" ? await callOpenAI(prompt) : await callGemini(prompt);
    const content = validate(result.raw, payload);

    // --- Journal (service role : contourne RLS) ---
    await supabase.from("generations").insert({
      user_id: userId,
      provider,
      status: "ok",
      tokens_in: result.tokensIn ?? null,
      tokens_out: result.tokensOut ?? null,
    });

    return json({ content });
  } catch (error) {
    console.error("[generate]", error);
    return json({ error: error instanceof Error ? error.message : "Erreur inconnue" }, 500);
  }
});

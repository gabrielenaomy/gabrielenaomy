// =========================================================
// Gabriel & Naomy — função "notify" (Supabase Edge Function)
//
// Modos (campo "mode" no corpo):
//   event  → alguém criou algo novo: avisa o OUTRO (nunca quem criou).
//            Exige o login do site (token do usuário).
//   test   → manda um aviso de teste só para o aparelho que pediu.
//            Exige o login do site.
//   daily  → roda todo dia pelo cron: aniversários dos Marcos e
//            cartinhas trancadas que abrem hoje. Exige CRON_SECRET.
//
// Segredos (Supabase > Edge Functions > Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET
//   (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm prontos.)
// Ao criar a função, DESLIGUE "Enforce JWT verification":
// a própria função confere o login e o segredo do cron.
// =========================================================
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.50.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") || SUPABASE_URL, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Sub = { id: string; data: { sub: webpush.PushSubscription; who?: string | null } };
type Payload = { title: string; body?: string; url?: string; tag?: string };

async function subscriptions(): Promise<Sub[]> {
  const { data, error } = await admin.from("push_subscriptions").select("id, data");
  if (error) throw error;
  return (data || []) as Sub[];
}

/** Envia para cada assinatura; apaga as que o celular já cancelou. */
async function send(subs: Sub[], p: Payload) {
  let ok = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification(s.data.sub, JSON.stringify(p), { TTL: 60 * 60 * 24 });
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
      else console.error("push falhou", code, (e as Error).message);
    }
  }));
  return ok;
}

/** Data de hoje no horário de Brasília (AAAA-MM-DD). */
const todayBR = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const short = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${Number(d)}/${Number(m)}`;
};

async function daily() {
  const today = todayBR();
  const year = Number(today.slice(0, 4));
  const notes: Payload[] = [];

  // Marcos: qualquer momento com milestone, ou da categoria "Primeira vez" (a não ser que tenham tirado)
  const { data: moments } = await admin.from("moments").select("data");
  for (const row of moments || []) {
    const m = row.data as { title?: string; date?: string; category?: string; milestone?: boolean; id?: string };
    const isMark = m.milestone === true || (m.milestone !== false && m.category === "primeira");
    if (!isMark || !m.date || m.date >= today || m.date.slice(5) !== today.slice(5)) continue;
    const n = year - Number(m.date.slice(0, 4));
    notes.push({ title: `Hoje faz ${n} ${n === 1 ? "ano" : "anos"}!`, body: m.title || "Um marco de vocês", url: "#primeiras", tag: `marco-${m.id}-${year}` });
  }

  // Cartinhas trancadas que abrem hoje
  const { data: letters } = await admin.from("letters").select("data");
  for (const row of letters || []) {
    const l = row.data as { title?: string; unlockAt?: string; unlockLabel?: string; id?: string };
    if (l.unlockAt !== today) continue;
    notes.push({ title: l.unlockLabel ? `Hoje é o dia: ${l.unlockLabel}` : "Uma cartinha abriu hoje", body: `A cartinha “${l.title || "Para você"}” já pode ser lida.`, url: "#cartinhas", tag: `carta-${l.id}` });
  }

  if (!notes.length) return { today, sent: 0 };
  const subs = await subscriptions();
  let sent = 0;
  for (const n of notes) sent += await send(subs, n);
  return { today, avisos: notes.length, sent, quando: short(today) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "use POST" }, 405);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* corpo vazio */ }

  try {
    if (body.mode === "daily") {
      if (!Deno.env.get("CRON_SECRET") || req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return json({ error: "não autorizado" }, 401);
      return json(await daily());
    }

    // event / test: só para quem fez login no site
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: "faça login" }, 401);

    if (body.mode === "test") {
      const subs = (await subscriptions()).filter((s) => s.id === body.id);
      const sent = await send(subs, { title: "Teste de aviso", body: "Se você está vendo isto, os avisos estão funcionando.", url: "./" });
      return json({ sent });
    }

    if (body.mode === "event") {
      const from = typeof body.from === "string" ? body.from : null;
      const subs = (await subscriptions()).filter((s) => !from || s.data.who !== from);
      const who = from === "gabriel" ? "Gabriel" : from === "naomy" ? "Naomy" : "";
      const title = String(body.title || "Novidade no site").slice(0, 80);
      const text = String(body.body || "").slice(0, 160);
      const sent = await send(subs, { title: who ? `${who}: ${title}` : title, body: text, url: String(body.url || "./") });
      return json({ sent });
    }

    return json({ error: "modo desconhecido" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});

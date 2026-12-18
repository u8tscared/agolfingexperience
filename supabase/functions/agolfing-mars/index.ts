// Connecteur Claude ↔ Mars (logiciel de réservation de l'agence, Mach Associates).
// Fonction edge SÉPARÉE du serveur de la nouvelle plateforme (agolfing-mcp) : connecteur à part dans Claude,
// clés à part, aucune table age_* utilisée.
//   POST /agolfing-mars/mcp?key=…   protocole MCP (Streamable HTTP, réponses JSON)
//   GET  /agolfing-mars/health?key=… état : connexion Mars configurée, écriture verrouillée ou non
// Secrets Supabase :
//   MARS_USER / MARS_PASSWORD   compte Mars utilisé par le robot (saisis par Marceau, jamais lus par Claude)
//   MARS_MCP_KEYS               JSON { "<clé>": "<prénom>" } : une adresse de connecteur par personne
//   MARS_WRITE                  "on" pour autoriser les outils d'écriture (verrouillés par défaut)
// Journal des écritures (photo avant / après pour revenir en arrière) : schéma privé `mars`, non exposé par l'API.
import postgres from "npm:postgres@3.4.5";
import { AsyncLocalStorage } from "node:async_hooks";
import { makeMars, MARS_INSTRUCTIONS, releaseBookings } from "./mars.ts";
import { makeHabitudes, HABITUDES_INSTRUCTIONS } from "./habitudes.ts";

const sql: any = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2, idle_timeout: 20 });
const actor = new AsyncLocalStorage<{ n: string }>();
const who = () => actor.getStore()?.n ?? "Claude";

let ready: Promise<void> | null = null;
const ensureJournal = () => ready ??= (async () => {
  await sql`create schema if not exists mars`;
  await sql`create table if not exists mars.journal (
    id bigserial primary key, at timestamptz not null default now(), who text not null, tool text not null,
    booking text, action text not null, before jsonb, after jsonb, ok boolean, error text,
    undone_at timestamptz, undone_by text, undo_of bigint)`;
  await sql`revoke all on schema mars from anon, authenticated`.catch(() => {});
})().catch((e) => { ready = null; throw e; });

const journal = {
  async add(e: { tool: string; booking?: string; action: string; before?: unknown; after?: unknown; ok?: boolean; error?: string; undo_of?: number }) {
    await ensureJournal();
    const r = await sql`insert into mars.journal (who, tool, booking, action, before, after, ok, error, undo_of)
      values (${who()}, ${e.tool}, ${e.booking ?? null}, ${e.action}, ${e.before === undefined ? null : sql.json(e.before)}, ${e.after === undefined ? null : sql.json(e.after)}, ${e.ok ?? null}, ${e.error ?? null}, ${e.undo_of ?? null})
      returning id`;
    return Number(r[0].id);
  },
  async update(id: number, patch: { after?: unknown; ok?: boolean; error?: string; booking?: string }) {
    await sql`update mars.journal set after = ${patch.after === undefined ? null : sql.json(patch.after)}, ok = ${patch.ok ?? null}, error = ${patch.error ?? null}, booking = coalesce(booking, ${patch.booking ?? null}) where id = ${id}`;
  },
  async get(id: number) { await ensureJournal(); return (await sql`select * from mars.journal where id = ${id}`)[0] ?? null; },
  async list(a: { booking?: string; limit?: number }) {
    await ensureJournal();
    const lim = Math.min(a.limit ?? 30, 200);
    return a.booking
      ? await sql`select id, at, who, tool, booking, action, ok, error, undone_at, undone_by, undo_of from mars.journal where booking = ${a.booking} order by id desc limit ${lim}`
      : await sql`select id, at, who, tool, booking, action, ok, error, undone_at, undone_by, undo_of from mars.journal order by id desc limit ${lim}`;
  },
  async lastCheck() { await ensureJournal(); return (await sql`select at, ok, after from mars.journal where tool = 'mars_verifier' order by id desc limit 1`)[0] ?? null; },
  async markUndone(id: number) { await sql`update mars.journal set undone_at = now(), undone_by = ${who()} where id = ${id}`; },
};

const MARS = makeMars({ journal, who, writeEnabled: () => (Deno.env.get("MARS_WRITE") ?? "").toLowerCase() === "on" });
const HAB = makeHabitudes(sql, who);
const TOOLS = [...MARS.tools, ...HAB.tools];
const INSTRUCTIONS = `AGE Mars Connecteur (A Golfing Experience) : Mars est le logiciel de réservation actuel de l'agence (dossiers, devis, clients, rapports).${MARS_INSTRUCTIONS}${HABITUDES_INSTRUCTIONS}
- Réponds en français, de façon concise.`;

function keys(): Record<string, string> {
  try { return JSON.parse(Deno.env.get("MARS_MCP_KEYS") ?? "{}"); } catch { return {}; }
}
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-session-id, mcp-protocol-version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS, DELETE",
  "Access-Control-Expose-Headers": "mcp-session-id",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...CORS } });

async function handleRpc(m: any) {
  const { id, method, params } = m;
  const ok = (result: any) => ({ jsonrpc: "2.0", id, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (id === undefined || id === null) return null;
  switch (method) {
    case "initialize":
      return ok({
        protocolVersion: ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"].includes(params?.protocolVersion) ? params.protocolVersion : "2025-06-18",
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: "age-mars-connecteur", title: "AGE Mars Connecteur", version: "1.0.0",
          websiteUrl: "https://u8tscared.github.io/agolfingexperience/",
          icons: [
            { src: "https://u8tscared.github.io/agolfingexperience/img/app-192.png", mimeType: "image/png", sizes: ["192x192"] },
            { src: "https://u8tscared.github.io/agolfingexperience/img/app-512.png", mimeType: "image/png", sizes: ["512x512"] },
          ],
        },
        instructions: INSTRUCTIONS + await HAB.pourConsignes(),
      });
    case "ping": return ok({});
    case "tools/list":
      return ok({ tools: TOOLS.map(({ name, title, description, inputSchema, annotations }: any) => ({ name, title, description, inputSchema, annotations: { title, ...annotations } })) });
    case "resources/list": return ok({ resources: [] });
    case "prompts/list": return ok({ prompts: [] });
    case "tools/call": {
      const tool = TOOLS.find((t: any) => t.name === params?.name);
      if (!tool) return err(-32602, `Outil inconnu : ${params?.name}`);
      try {
        const out = await tool.run(params?.arguments ?? {}).finally(async () => { const f = await releaseBookings().catch((e) => [String(e)]); if (f.length) console.error("Close Booking impossible :", f.join(" ; ")); });
        return ok({ content: [{ type: "text", text: typeof out === "string" ? out : JSON.stringify(out, null, 1) }] });
      } catch (e) {
        return ok({ content: [{ type: "text", text: `Erreur : ${(e as Error).message}` }], isError: true });
      }
    }
    default: return err(-32601, `Méthode non prise en charge : ${method}`);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const key = url.searchParams.get("key") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const name = key ? keys()[key] : undefined;
  if (!name) return json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Clé d'accès invalide" } }, 401);
  try {
    if (path.endsWith("/health")) {
      return json({ ok: true, personne: name, mars_configure: !!(Deno.env.get("MARS_USER") && Deno.env.get("MARS_PASSWORD")), ecriture: (Deno.env.get("MARS_WRITE") ?? "").toLowerCase() === "on" ? "autorisée" : "verrouillée", outils: TOOLS.length });
    }
    if (path.endsWith("/mcp")) {
      if (req.method === "GET") return new Response("Flux SSE non proposé : utilisez POST.", { status: 405, headers: { Allow: "POST", ...CORS } });
      if (req.method === "DELETE") return new Response(null, { status: 204, headers: CORS });
      const body = await req.json();
      return await actor.run({ n: name }, async () => {
        if (Array.isArray(body)) {
          const out = (await Promise.all(body.map(handleRpc))).filter(Boolean);
          return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
        }
        const out = await handleRpc(body);
        return out ? json(out) : new Response(null, { status: 202, headers: CORS });
      });
    }
    return json({ error: "Introuvable" }, 404);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

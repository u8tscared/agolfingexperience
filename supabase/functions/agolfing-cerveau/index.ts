// AGE Cerveau : le connecteur « mémoire commune » de l'agence A Golfing Experience.
// Indépendant de Mars et de WordPress (qui pourront disparaître) : il garde ce que l'équipe apprend à Claude,
// pour que le Claude de chaque membre l'applique, quel que soit son projet ou son organisation Claude.
//   POST /agolfing-cerveau/mcp?key=…   protocole MCP (Streamable HTTP, réponses JSON)
//   GET  /agolfing-cerveau/health?key=…
// Clés : les mêmes adresses que les connecteurs Mars et WordPress (secret MARS_MCP_KEYS, JSON { "<clé>": "<prénom>" }) ;
// CERVEAU_MCP_KEYS, s'il existe, ajoute d'autres clés (même format).
// Données : schéma privé `agence` (habitudes + journal), non exposé par l'API.
import postgres from "npm:postgres@3.4.5";
import { AsyncLocalStorage } from "node:async_hooks";
import { makeHabitudes, HABITUDES_INSTRUCTIONS } from "./habitudes.ts";

const sql: any = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2, idle_timeout: 20 });
const actor = new AsyncLocalStorage<{ n: string }>();
const who = () => actor.getStore()?.n ?? "Claude";

const HAB = makeHabitudes(sql, who);
const TOOLS = HAB.tools;
const INSTRUCTIONS = `AGE Cerveau (A Golfing Experience) : la mémoire commune de l'agence, partagée par toute l'équipe (Sophie, Stéphane, Christie, Steve, Marceau).${HABITUDES_INSTRUCTIONS}
- Réponds en français, de façon concise.`;

function keys(): Record<string, string> {
  const read = (n: string) => { try { return JSON.parse(Deno.env.get(n) ?? "{}"); } catch { return {}; } };
  return { ...read("MARS_MCP_KEYS"), ...read("CERVEAU_MCP_KEYS") };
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
          name: "age-cerveau", title: "AGE Cerveau", version: "1.0.0",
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
        const out = await tool.run(params?.arguments ?? {});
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
    if (path.endsWith("/health")) return json({ ok: true, personne: name, outils: TOOLS.length });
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

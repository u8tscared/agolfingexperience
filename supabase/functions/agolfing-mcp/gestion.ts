// A Golfing Experience — outils MCP de gestion : fournisseurs et contrats (tarifs nets, allotements,
// historique des prix), CRM fournisseurs (contacts, échanges, visites et tests), coûts et marge par
// dossier, paiements fournisseurs, voyages de groupe, tâches et rappels, export comptable.
// Les règles de calcul sont dans assets/gestion-core.mjs, partagé avec le Studio.
import { AsyncLocalStorage } from "node:async_hooks";
import * as GC from "../../../assets/gestion-core.mjs";
import { SCHEMA, SCHEMA_RESA } from "./gestion-schema.ts";

type Ctx = {
  sql: any; me: () => { who: string | null; n: string }; actor: AsyncLocalStorage<any>;
  loadTrips: (w?: any) => Promise<any[]>; findTrip: (q: string) => Promise<any>; findClient: (q: string) => Promise<any>;
  linesOf: (t: any) => any[]; totalOf: (l: any[]) => number; team: () => Promise<any[]>; mail: (t: string | null, c: string, k: string) => Promise<void>;
  DEST: any; eur: (n: number) => string; fmtD: (s: string) => string; cfg: () => Record<string, string>; apiBase: () => string;
};

const via = new AsyncLocalStorage<string>();
const S = (props: Record<string, any>, required: string[] = []) => ({ type: "object", properties: props, required, additionalProperties: false });
const str = (description: string, extra: any = {}) => ({ type: "string", description, ...extra });
const int = (description: string) => ({ type: "integer", description });
const numb = (description: string) => ({ type: "number", description });
const bool = (description: string) => ({ type: "boolean", description });
const arr = (description: string, items: any) => ({ type: "array", description, items });
const RO = { readOnlyHint: true, openWorldHint: false };
const RW = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const nrm = GC.norm;
const slug = (s: string) => nrm(s).replace(/ /g, "-").slice(0, 28) || "x";
const rid = (p: string) => p + crypto.randomUUID().replace(/-/g, "").slice(0, 8);
const today = () => GC.iso(new Date());
const r2 = (n: number) => Math.round(n * 100) / 100;
const pct = (a: number, b: number) => (a ? `${b >= a ? "+" : ""}${Math.round(((b - a) / a) * 1000) / 10} %` : "nouveau");
function dateArg(x: unknown, what = "la date") {
  const v = String(x ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v))) throw new Error(`${what} doit être au format AAAA-MM-JJ (reçu « ${v} »).`);
  return v;
}
const optDate = (x: unknown, what: string) => (x === undefined || x === null || x === "" ? null : dateArg(x, what));

// ---------- correspondance base <-> forme du Studio (camelCase) ----------
// [colonne, clé, type] ; d = date, n = nombre, t = horodatage
const MAP: Record<string, [string, string, string?][]> = {
  age_suppliers: [["id", "id"], ["kind", "kind"], ["name", "name"], ["dest", "dest"], ["place", "place"], ["country", "country"], ["stars", "stars"], ["contact", "contact"], ["website", "website"], ["currency", "currency"], ["terms", "terms"], ["commission", "commission", "n"], ["notes", "notes"], ["offer_ids", "offerIds"], ["since", "since", "t"]],
  age_contracts: [["id", "id"], ["supplier_id", "supplierId"], ["season", "season"], ["valid_from", "from", "d"], ["valid_to", "to", "d"], ["signed_on", "signedOn", "d"], ["currency", "currency"], ["source", "source"], ["source_ref", "sourceRef"], ["status", "status"], ["release_days", "releaseDays"], ["cancellation", "cancellation"], ["payment", "payment"], ["conditions", "conditions"], ["who", "by"], ["created_at", "createdAt", "t"]],
  age_rates: [["id", "id"], ["contract_id", "contractId"], ["supplier_id", "supplierId"], ["product", "product"], ["unit", "unit"], ["board", "board"], ["period_from", "from", "d"], ["period_to", "to", "d"], ["net", "net", "n"], ["rack", "rack", "n"], ["min_nights", "minNights"], ["notes", "notes"]],
  age_allotments: [["id", "id"], ["contract_id", "contractId"], ["supplier_id", "supplierId"], ["product", "product"], ["period_from", "from", "d"], ["period_to", "to", "d"], ["rooms", "rooms"], ["used", "used"], ["release_days", "releaseDays"], ["notes", "notes"]],
  age_price_history: [["id", "id"], ["supplier_id", "supplierId"], ["contract_id", "contractId"], ["product", "product"], ["period", "period"], ["old_net", "oldNet", "n"], ["new_net", "newNet", "n"], ["currency", "currency"], ["who", "who"], ["at", "at", "t"]],
  age_trip_costs: [["id", "id"], ["trip_id", "tripId"], ["supplier_id", "supplierId"], ["label", "label"], ["amount", "amount", "n"], ["currency", "currency"], ["fx", "fx", "n"], ["due", "due", "d"], ["ref", "ref"], ["estimated", "estimated"], ["notes", "notes"]],
  age_supplier_payments: [["id", "id"], ["cost_id", "costId"], ["amount", "amount", "n"], ["method", "method"], ["ref", "ref"], ["who", "who"], ["at", "at", "t"]],
  age_group_members: [["id", "id"], ["trip_id", "tripId"], ["name", "name"], ["email", "email"], ["phone", "phone"], ["golfer", "golfer"], ["share", "share", "n"], ["room", "room"], ["idx", "idx"], ["notes", "notes"], ["pos", "pos"]],
  age_group_payments: [["id", "id"], ["member_id", "memberId"], ["trip_id", "tripId"], ["amount", "amount", "n"], ["method", "method"], ["at", "at", "t"]],
  age_tasks: [["id", "id"], ["title", "title"], ["notes", "notes"], ["assignee", "assignee"], ["trip_id", "tripId"], ["client_id", "clientId"], ["supplier_id", "supplierId"], ["due", "due", "d"], ["remind_at", "remindAt", "t"], ["priority", "priority"], ["status", "status"], ["kind", "kind"], ["created_by", "createdBy"], ["created_at", "createdAt", "t"], ["done_at", "doneAt", "t"], ["done_by", "doneBy"]],
  age_supplier_contacts: [["id", "id"], ["supplier_id", "supplierId"], ["name", "name"], ["role", "role"], ["email", "email"], ["phone", "phone"], ["mobile", "mobile"], ["lang", "lang"], ["main", "main"], ["notes", "notes"], ["pos", "pos"]],
  age_supplier_events: [["id", "id"], ["supplier_id", "supplierId"], ["contact_id", "contactId"], ["kind", "kind"], ["at", "at", "d"], ["who", "who"], ["title", "title"], ["body", "body"], ["rating", "rating"], ["photos", "photos"], ["next_date", "nextDate", "d"]],
  age_supplier_bookings: [["id", "id"], ["trip_id", "tripId"], ["supplier_id", "supplierId"], ["contact_id", "contactId"], ["status", "status"], ["lang", "lang"], ["email_to", "emailTo"], ["subject", "subject"], ["body", "body"], ["details", "details"], ["option_until", "optionUntil", "d"], ["conf_ref", "confRef"], ["answer", "answer"], ["sent_at", "sentAt", "t"], ["answered_at", "answeredAt", "t"], ["remind_on", "remindOn", "d"], ["who", "who"], ["created_at", "createdAt", "t"]],
};
const KEY: Record<string, string> = { age_suppliers: "suppliers", age_contracts: "contracts", age_rates: "rates", age_allotments: "allotments", age_price_history: "history", age_trip_costs: "costs", age_supplier_payments: "spays", age_group_members: "members", age_group_payments: "gpays", age_tasks: "tasks", age_supplier_contacts: "contacts", age_supplier_events: "events", age_supplier_bookings: "bookings" };
const d10 = (v: any) => (v == null ? null : v instanceof Date ? GC.iso(new Date(v.getTime() + 12 * 3600e3)) : String(v).slice(0, 10));
function out(table: string, r: any) {
  const o: any = {};
  for (const [c, k, t] of MAP[table]) { const v = r[c]; o[k] = v == null ? (t === "n" ? null : v ?? null) : t === "n" ? Number(v) : t === "d" ? d10(v) : t === "t" ? new Date(v).toISOString() : v; }
  return o;
}
function row(table: string, o: any, sql: any) {
  const r: any = {};
  for (const [c, k] of MAP[table]) if (o[k] !== undefined && !(c === "id" && table === "age_price_history")) r[c] = c === "contact" || c === "photos" || c === "details" ? sql.json(o[k] ?? (c === "photos" ? [] : {})) : c === "offer_ids" ? sql.array(o[k] ?? []) : o[k];
  return r;
}

export function makeGestion(X: Ctx) {
  const { sql, me, eur, fmtD } = X;
  const fd = (s: any) => (s ? fmtD(String(s).slice(0, 10)) : "—");
  const who = () => me().who;
  async function glog(text: string, tripId: string | null = null, k = "gestion") {
    const a = me(), v = via.getStore() ?? "claude";
    await sql`insert into age_activity (trip_id, k, text, who, via) values (${tripId}, ${k}, ${a.who === "claude" ? text : text.replace(/\bClaude\b/, a.n)}, ${a.who}, ${v})`;
  }
  const memberName = async (id: string | null) => (id ? (await X.team()).find((m: any) => m.id === id)?.n ?? id : "—");
  async function memberId(q: unknown) {
    if (!q) return null;
    const n = nrm(q), T = await X.team();
    const m = T.find((t: any) => t.id === n || nrm(t.n) === n);
    if (!m) throw new Error(`Membre « ${q} » inconnu. Équipe : ${T.map((t: any) => t.n).join(", ")}.`);
    return m.id;
  }

  // ---------- tables (créées au premier besoin si la migration 006 n'a pas été appliquée) ----------
  let ready = false;
  async function ensure() {
    if (ready) return;
    const r = await sql`select to_regclass('public.age_supplier_events') as t`;
    if (!r[0].t) await sql.unsafe(SCHEMA);
    const b = await sql`select to_regclass('public.age_supplier_bookings') as t`;
    if (!b[0].t) await sql.unsafe(SCHEMA_RESA);
    ready = true;
  }
  // ---------- chargement ----------
  async function loadG() {
    await ensure();
    const tabs = Object.keys(MAP);
    const res = await Promise.all(tabs.map((t) => sql`select * from ${sql(t)}`));
    const G: any = {};
    tabs.forEach((t, i) => (G[KEY[t]] = res[i].map((r: any) => out(t, r))));
    const kc = Object.fromEntries(G.contracts.map((k: any) => [k.id, k]));
    G.rates.forEach((r: any) => { const k = kc[r.contractId]; r.currency = k?.currency || "EUR"; r.signedOn = k?.signedOn; r.kstatus = k?.status; });
    G.history.sort((a: any, b: any) => (a.at < b.at ? -1 : 1));
    G.events.sort((a: any, b: any) => (a.at < b.at ? 1 : -1));
    G.members.sort((a: any, b: any) => a.pos - b.pos);
    return G;
  }
  async function findSupplier(q: unknown, G?: any) {
    const v = String(q ?? "").trim();
    if (!v) throw new Error("Il manque le fournisseur (nom de l'hôtel, du golf…).");
    const L = G ? G.suppliers : (await sql`select * from age_suppliers`).map((r: any) => out("age_suppliers", r));
    const n = nrm(v);
    const hit = L.find((s: any) => s.id === v) || L.filter((s: any) => nrm(s.name) === n)[0];
    if (hit) return hit;
    const part = L.filter((s: any) => nrm(s.name).includes(n) || (n.length > 4 && n.includes(nrm(s.name))));
    if (part.length === 1) return part[0];
    if (part.length > 1) throw new Error(`Plusieurs fournisseurs correspondent à « ${v} » : ${part.map((s: any) => `${s.name} (${s.id})`).join(", ")}. Précisez.`);
    throw new Error(`Fournisseur « ${v} » introuvable. Voir lister_fournisseurs, ou enregistrer_contrat pour créer la fiche.`);
  }
  const supName = (G: any, id: string | null) => (id ? G.suppliers.find((s: any) => s.id === id)?.name ?? id : "—");
  const releaseOf = (a: any) => GC.iso(GC.addDays(GC.parse(a.from), -(a.releaseDays || 0)));
  const unitL = (u: string) => (GC.UNITS as any)[u] ?? u;
  const rateTxt = (r: any) => `${r.product} : ${r.net} ${r.currency || "EUR"} net ${unitL(r.unit)}${r.rack ? ` (public ${r.rack})` : ""}${r.from ? `, du ${fd(r.from)} au ${fd(r.to)}` : ""}${r.board ? `, ${r.board}` : ""}${r.minNights ? `, ${r.minNights} nuits min.` : ""}`;
  const costRest = (G: any, c: any) => r2(Number(c.amount) - GC.costPaid(c, G.spays));

  async function offersAll(): Promise<any[]> { return (await sql`select * from age_offers order by id`).map((o: any) => ({ ...(o.extra || {}), id: o.id, name: o.name, dest: o.dest, price: Number(o.price), nights: o.nights, golf: o.golf, from: d10(o.valid_from), to: d10(o.valid_to), published: o.published })); }
  function linkOffers(sup: any, offers: any[]) {
    const n = nrm(sup.name);
    return offers.filter((o) => (sup.offerIds || []).includes(o.id) || (n.length > 3 && (nrm(o.name) === n || nrm(o.name).includes(n) || n.includes(nrm(o.name))))).map((o) => o.id);
  }
  function suggestions(sup: any, G: any, offers: any[], margeCible = 0.25) {
    return offers.filter((o) => (sup.offerIds || []).includes(o.id)).map((o) => {
      const s: any = GC.suggestOfferPrice(o, G, { margeCible });
      if (!s) return { offre: `${o.name} (${o.id})`, prix_actuel: eur(o.price), suggestion: "pas de tarif applicable" };
      const P = s.periodes ?? [s];
      return { offre: `${o.name} (${o.id})`, periodes: P.map((p: any) => `${p.du ? `${fd(p.du)} → ${fd(p.au)} : ` : ""}${eur(p.prix_actuel)} aujourd'hui, ${eur(p.prix_suggere)} suggéré (${p.ecart >= 0 ? "+" : ""}${p.ecart} %) · coût ${eur(p.cout_par_golfeur)} par golfeur (${p.tarif} à ${p.net} €)`) };
    });
  }

  function supplierCard(G: any, s: any, offers: any[]) {
    const K = G.contracts.filter((k: any) => k.supplierId === s.id).sort((a: any, b: any) => ((a.from || "") < (b.from || "") ? 1 : -1));
    const active = K.filter((k: any) => k.status === "actif").map((k: any) => k.id);
    const R = G.rates.filter((r: any) => r.supplierId === s.id && active.includes(r.contractId));
    const costs = G.costs.filter((c: any) => c.supplierId === s.id);
    return {
      fiche: { id: s.id, nom: s.name, type: (GC.KINDS as any)[s.kind] ?? s.kind, destination: s.dest ? (X.DEST[s.dest]?.n ?? s.dest) : undefined, lieu: s.place, pays: s.country, etoiles: s.stars ?? undefined, site: s.website ?? undefined, devise: s.currency, conditions_paiement: s.terms ?? undefined, notes: s.notes ?? undefined },
      contacts: G.contacts.filter((c: any) => c.supplierId === s.id).sort((a: any, b: any) => a.pos - b.pos).map((c: any) => `${c.main ? "★ " : ""}${c.name}${c.role ? `, ${c.role}` : ""}${c.email ? ` · ${c.email}` : ""}${c.phone ? ` · ${c.phone}` : ""}${c.mobile ? ` · portable ${c.mobile}` : ""}${c.notes ? ` (${c.notes})` : ""} [${c.id}]`),
      contrats: K.map((k: any) => `${k.season} (${k.id}) · ${k.status} · du ${fd(k.from)} au ${fd(k.to)} · source ${k.source}${k.sourceRef ? ` « ${k.sourceRef} »` : ""}${k.cancellation ? ` · annulation : ${k.cancellation}` : ""}${k.payment ? ` · paiement : ${k.payment}` : ""}${k.releaseDays != null ? ` · release ${k.releaseDays} j` : ""}`),
      tarifs_nets_en_vigueur: R.map(rateTxt),
      allotements: G.allotments.filter((a: any) => a.supplierId === s.id).map((a: any) => `${a.product} du ${fd(a.from)} au ${fd(a.to)} : ${a.used}/${a.rooms} chambres utilisées, release le ${fd(releaseOf(a))} [${a.id}]`),
      historique_des_prix: G.history.filter((h: any) => h.supplierId === s.id).map((h: any) => `${fd(h.at)} · ${h.product}${h.period ? ` (${h.period})` : ""} : ${h.oldNet ?? "—"} → ${h.newNet} ${h.currency} (${pct(h.oldNet, h.newNet)})`),
      echanges_et_visites: G.events.filter((e: any) => e.supplierId === s.id).slice(0, 12).map((e: any) => `${fd(e.at)} · ${e.kind}${e.rating ? ` ${"★".repeat(e.rating)}` : ""} · ${e.title}${e.who ? ` (${e.who})` : ""}${e.body ? ` : ${e.body}` : ""}${e.nextDate ? ` · prochaine fois : ${fd(e.nextDate)}` : ""}`),
      offres_du_site: suggestions(s, G, offers),
      dossiers: [...new Set(costs.map((c: any) => c.tripId))],
      a_payer: costs.filter((c: any) => costRest(G, c) > 0.5).map((c: any) => `${c.tripId} · ${c.label} : reste ${costRest(G, c)} ${c.currency}${c.due ? ` avant le ${fd(c.due)}` : ""} [${c.id}]`),
      taches_ouvertes: G.tasks.filter((t: any) => t.supplierId === s.id && t.status !== "fait").map((t: any) => `${t.title} · ${fd(t.due)}`),
    };
  }

  async function tripMarginOut(G: any, t: any) {
    const costs = G.costs.filter((c: any) => c.tripId === t.id);
    const lines = X.linesOf(t), vente = X.totalOf(lines);
    const est = costs.length ? null : GC.estimateCosts(t, lines, G, X.DEST);
    const cout = costs.length ? costs.reduce((s: number, c: any) => s + GC.costEur(c), 0) : est!.reduce((s: number, c: any) => s + c.amount, 0);
    const m = GC.marge(vente, cout, t.dest);
    return { m, costs, est };
  }

  async function addTask(o: any) {
    const t = { id: rid("t"), title: o.title, notes: o.notes ?? null, assignee: o.assignee ?? null, trip_id: o.tripId ?? null, client_id: o.clientId ?? null, supplier_id: o.supplierId ?? null, due: o.due ?? null, remind_at: o.remindAt ?? null, priority: o.priority ?? "normale", status: "a_faire", kind: o.kind ?? "manuel", auto_key: o.autoKey ?? null, created_by: who() };
    const r = await sql`insert into age_tasks ${sql(t)} on conflict (auto_key) do nothing returning id`;
    return r.length ? t.id : null;
  }

  // ---------- outils ----------
  const TR = str("Référence du voyage (AGE-27-0142) ou nom du client");
  const FOURN = str("Nom du fournisseur (hôtel, golf…) ou son identifiant");
  const tools: any[] = [
    {
      name: "tableau_gestion", title: "Tableau de gestion : marges, fournisseurs, échéances", annotations: RO,
      description: "Vue d'ensemble de la gestion : marge des dossiers signés, TVA sur la marge, paiements fournisseurs en retard et à venir, releases d'allotements, contrats qui expirent, visites à prévoir, tâches en retard par membre. À appeler pour « où en est la gestion ? » ou « qu'est-ce qu'on doit payer ? ».",
      inputSchema: S({ jours: int("Horizon des échéances en jours (30 par défaut)") }),
      run: async (a: any) => {
        const G = await loadG(), trips = await X.loadTrips(), signed = trips.filter((t: any) => ["signe", "acompte", "solde", "voyage", "termine"].includes(t.status));
        let V = 0, C = 0, T = 0; const low: string[] = [];
        for (const t of signed) { const { m, costs } = await tripMarginOut(G, t); V += m.vente; C += m.couts; T += m.tva; if (m.taux < 12) low.push(`${t.id} (${t.hotel}) : ${m.taux} %${costs.length ? "" : " estimé"}`); }
        const D = GC.deadlines(G, trips, { days: a.jours ?? 30 });
        const late = G.tasks.filter((t: any) => t.status !== "fait" && t.due && t.due < today());
        const tm = await X.team();
        return {
          dossiers_signes: signed.length, chiffre_affaires: eur(V), couts_fournisseurs: eur(C), marge_brute: `${eur(V - C)} (${V ? Math.round(((V - C) / V) * 1000) / 10 : 0} %)`, tva_sur_marge_a_reverser: eur(T),
          marges_faibles: low,
          echeances: D.map((x: any) => `${fd(x.date)}${x.late ? " (EN RETARD)" : ""} · ${x.title}`),
          taches_en_retard: tm.map((m: any) => ({ membre: m.n, taches: late.filter((t: any) => t.assignee === m.id).map((t: any) => `${t.title} (prévue le ${fd(t.due)})`) })).filter((x: any) => x.taches.length),
          fournisseurs: G.suppliers.length, contrats_actifs: G.contracts.filter((k: any) => k.status === "actif").length,
        };
      },
    },
    {
      name: "lister_fournisseurs", title: "Lister les fournisseurs", annotations: RO,
      description: "Les fiches fournisseurs (hôtels, golfs, réceptifs, transporteurs) avec leur contrat en cours, leur contact principal et leurs alertes (release proche, contrat qui expire, paiement dû).",
      inputSchema: S({ recherche: str("Texte à chercher (nom, lieu)"), type: str("hotel, golf, dmc, transport ou autre", { enum: ["hotel", "golf", "dmc", "transport", "autre"] }), destination: str("Destination (algarve, maurice…)") }),
      run: async (a: any) => {
        const G = await loadG(), n = nrm(a.recherche);
        const L = G.suppliers.filter((s: any) => (!a.type || s.kind === a.type) && (!a.destination || nrm(s.dest) === nrm(a.destination) || nrm(X.DEST[s.dest]?.n).includes(nrm(a.destination))) && (!n || nrm(`${s.name} ${s.place} ${s.country}`).includes(n)));
        const D = GC.deadlines(G, [], { days: 45 });
        return { nombre: L.length, fournisseurs: L.map((s: any) => { const k = G.contracts.filter((x: any) => x.supplierId === s.id && x.status === "actif").sort((x: any, y: any) => ((x.to || "") < (y.to || "") ? 1 : -1))[0]; const c = G.contacts.find((x: any) => x.supplierId === s.id && x.main); return `${s.name} (${s.id}) · ${(GC.KINDS as any)[s.kind]} · ${s.place ?? ""} · contrat ${k ? `${k.season} jusqu'au ${fd(k.to)}` : "aucun"}${c ? ` · contact ${c.name} ${c.phone ?? ""}` : ""}${D.filter((d: any) => d.supplierId === s.id).map((d: any) => ` · ⚠ ${d.title} (${fd(d.date)})`).join("")}`; }) };
      },
    },
    {
      name: "voir_fournisseur", title: "Fiche fournisseur complète", annotations: RO,
      description: "Toute la fiche d'un hôtel, golf ou réceptif : contacts (CRM), contrats, tarifs nets en vigueur, allotements et dates de release, historique des prix, échanges et visites, offres du site liées avec le prix suggéré, dossiers concernés, paiements dus et tâches.",
      inputSchema: S({ fournisseur: FOURN }, ["fournisseur"]),
      run: async (a: any) => { const G = await loadG(); return supplierCard(G, await findSupplier(a.fournisseur, G), await offersAll()); },
    },
    {
      name: "enregistrer_contrat", title: "Enregistrer un contrat fournisseur", annotations: RW,
      description: "Enregistre un contrat ou une grille tarifaire reçue d'un hôtel, d'un golf ou d'un réceptif (PDF, email, page web) : crée la fiche fournisseur si elle n'existe pas (sinon la met à jour), ajoute le contact, le contrat, tous les tarifs nets par période, les allotements et leurs releases, calcule l'historique des prix par rapport au contrat précédent, relie les offres du site et propose leur nouveau prix. Lis d'abord tout le document et reporte chaque tarif tel quel (montants nets agence, devise du contrat). Ensuite, montre les variations et demande avant d'appliquer les prix avec prix_offres.",
      inputSchema: S({
        fournisseur: str("Nom de l'hôtel, du golf ou du réceptif"), type: str("hotel, golf, dmc, transport ou autre", { enum: ["hotel", "golf", "dmc", "transport", "autre"] }),
        destination: str("Destination du site si elle existe (algarve, maurice, irlande, grece…)"), lieu: str("Ville, région"), pays: str(""), etoiles: int(""), site_web: str(""),
        contact_nom: str("Personne qui a envoyé ou signé le contrat"), contact_role: str(""), contact_email: str(""), contact_telephone: str(""),
        saison: str("Nom du contrat, ex. « Saison 2027 »"), valide_du: str("AAAA-MM-JJ"), valide_au: str("AAAA-MM-JJ"), signe_le: str("AAAA-MM-JJ"),
        devise: str("EUR, GBP, USD, MUR…"), source: str("pdf, email, sharepoint (fichier SharePoint ou OneDrive), excel, web ou manuel", { enum: ["pdf", "email", "sharepoint", "excel", "web", "manuel"] }), source_ref: str("Nom du fichier, objet du mail ou adresse de la page"),
        release_jours: int("Délai de release par défaut (jours avant l'arrivée)"), annulation: str("Conditions d'annulation"), paiement: str("Conditions de paiement au fournisseur"), conditions: str("Autres conditions (enfants, suppléments, offres spéciales, gratuités…)"),
        tarifs: arr("Tous les tarifs nets du contrat", S({ prestation: str("Type de chambre, green fee, transfert…"), unite: str("nuit_chambre, nuit_personne, green_fee, forfait ou personne", { enum: ["nuit_chambre", "nuit_personne", "green_fee", "forfait", "personne"] }), pension: str("Petit-déjeuner, Demi-pension…"), du: str("AAAA-MM-JJ"), au: str("AAAA-MM-JJ"), net: numb("Prix net agence"), public: numb("Prix public (rack) si indiqué"), min_nuits: int(""), notes: str("") }, ["prestation", "net"])),
        allotements: arr("Chambres bloquées", S({ prestation: str(""), du: str("AAAA-MM-JJ"), au: str("AAAA-MM-JJ"), chambres: int(""), release_jours: int("") }, ["prestation", "du", "au", "chambres"])),
        offres: arr("Identifiants d'offres du site à relier (sinon reliées par le nom)", { type: "string" }),
        brouillon: bool("true si des informations sont à vérifier avant d'activer le contrat"),
      }, ["fournisseur", "saison", "tarifs"]),
      run: async (a: any) => {
        let G = await loadG();
        const offers = await offersAll();
        let sup = await findSupplier(a.fournisseur, G).catch(() => null);
        const created = !sup;
        const dest = a.destination ? (X.DEST[nrm(a.destination)] ? nrm(a.destination) : Object.keys(X.DEST).find((k) => nrm(X.DEST[k].n) === nrm(a.destination)) ?? null) : sup?.dest ?? null;
        const patch: any = { kind: a.type, dest: dest ?? undefined, place: a.lieu, country: a.pays, stars: a.etoiles, website: a.site_web, currency: a.devise, terms: a.paiement };
        Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k]);
        if (created) {
          sup = { id: "s-" + slug(a.fournisseur), name: a.fournisseur, kind: a.type ?? "hotel", dest, place: a.lieu ?? null, country: a.pays ?? null, stars: a.etoiles ?? null, website: a.site_web ?? null, currency: a.devise ?? "EUR", terms: a.paiement ?? null, contact: { name: a.contact_nom ?? "", role: a.contact_role ?? "", email: a.contact_email ?? "", phone: a.contact_telephone ?? "" }, offerIds: [] };
          if (G.suppliers.some((s: any) => s.id === sup.id)) sup.id += "-" + rid("").slice(0, 4);
          await sql`insert into age_suppliers ${sql(row("age_suppliers", sup, sql))}`;
        } else if (Object.keys(patch).length) await sql`update age_suppliers set ${sql(row("age_suppliers", patch, sql))} where id = ${sup.id}`;
        // contact
        if (a.contact_nom && !G.contacts.some((c: any) => c.supplierId === sup.id && (nrm(c.name) === nrm(a.contact_nom) || (a.contact_email && c.email === a.contact_email)))) {
          const first = !G.contacts.some((c: any) => c.supplierId === sup.id);
          await sql`insert into age_supplier_contacts ${sql(row("age_supplier_contacts", { id: rid("ct-"), supplierId: sup.id, name: a.contact_nom, role: a.contact_role ?? null, email: a.contact_email ?? null, phone: a.contact_telephone ?? null, main: first, pos: G.contacts.filter((c: any) => c.supplierId === sup.id).length }, sql))}`;
        }
        // contrat
        const kid = `k-${slug(sup.name).slice(0, 18)}-${slug(a.saison).slice(0, 14)}`;
        const prevRates = G.rates.filter((r: any) => r.supplierId === sup.id && r.contractId !== kid);
        const reimport = G.contracts.some((k: any) => k.id === kid);
        const oldSame = G.rates.filter((r: any) => r.contractId === kid);
        const K = { id: kid, supplierId: sup.id, season: a.saison, from: optDate(a.valide_du, "valide_du"), to: optDate(a.valide_au, "valide_au"), signedOn: optDate(a.signe_le, "signe_le") ?? today(), currency: a.devise ?? sup.currency ?? "EUR", source: a.source ?? "pdf", sourceRef: a.source_ref ?? null, status: a.brouillon ? "brouillon" : "actif", releaseDays: a.release_jours ?? null, cancellation: a.annulation ?? null, payment: a.paiement ?? null, conditions: a.conditions ?? null, by: who() };
        const changes: string[] = [];
        await sql.begin(async (tx: any) => {
          if (reimport) { await tx`delete from age_rates where contract_id = ${kid}`; await tx`delete from age_allotments where contract_id = ${kid}`; await tx`update age_contracts set ${tx(row("age_contracts", K, tx), Object.keys(row("age_contracts", K, tx)).filter((c) => c !== "id"))} where id = ${kid}`; }
          else await tx`insert into age_contracts ${tx(row("age_contracts", K, tx))}`;
          for (const t of a.tarifs) {
            const r = { contractId: kid, supplierId: sup.id, product: t.prestation, unit: t.unite ?? "nuit_chambre", board: t.pension ?? null, from: optDate(t.du, "du") ?? K.from, to: optDate(t.au, "au") ?? K.to, net: t.net, rack: t.public ?? null, minNights: t.min_nuits ?? null, notes: t.notes ?? null };
            await tx`insert into age_rates ${tx(row("age_rates", r, tx))}`;
            // prix précédent : même prestation, même saison de l'année, contrat antérieur (ou ancienne version de ce contrat)
            const pool = (reimport ? oldSame : prevRates).filter((p: any) => nrm(p.product) === nrm(r.product) && p.unit === r.unit);
            const mo = (s: any) => (s ? +String(s).slice(5, 7) : 1);
            const prev = pool.sort((x: any, y: any) => Math.abs(mo(x.from) - mo(r.from)) - Math.abs(mo(y.from) - mo(r.from)) || ((x.from || "") < (y.from || "") ? 1 : -1))[0];
            if (!prev || Number(prev.net) !== Number(r.net)) {
              const period = r.from ? `${fd(r.from)} → ${fd(r.to)}` : "saison";
              await tx`insert into age_price_history ${tx({ supplier_id: sup.id, contract_id: kid, product: r.product, period, old_net: prev ? prev.net : null, new_net: r.net, currency: K.currency, who: who() })}`;
              changes.push(`${r.product} (${period}) : ${prev ? `${prev.net} → ` : ""}${r.net} ${K.currency} ${prev ? pct(prev.net, r.net) : "(nouveau)"}`);
            }
          }
          for (const al of a.allotements ?? []) await tx`insert into age_allotments ${tx(row("age_allotments", { contractId: kid, supplierId: sup.id, product: al.prestation, from: dateArg(al.du, "du"), to: dateArg(al.au, "au"), rooms: al.chambres, used: 0, releaseDays: al.release_jours ?? a.release_jours ?? 21 }, tx))}`;
          if (!a.brouillon && K.to) await tx`update age_contracts set status = 'remplace' where supplier_id = ${sup.id} and id <> ${kid} and status = 'actif' and valid_to is not null and valid_to <= ${K.to} and (valid_from is null or valid_from < ${K.from ?? K.to})`;
          await tx`insert into age_supplier_events ${tx(row("age_supplier_events", { id: rid("ev"), supplierId: sup.id, kind: a.source === "email" ? "email" : "note", at: today(), who: who(), title: `${reimport ? "Contrat mis à jour" : "Contrat reçu"} : ${a.saison}`, body: `${a.tarifs.length} tarifs nets${(a.allotements ?? []).length ? `, ${a.allotements.length} allotement(s)` : ""}${a.source_ref ? ` · ${a.source_ref}` : ""}`, photos: [] }, tx))}`;
        });
        // offres du site
        const ids = [...new Set([...(sup.offerIds || []), ...(a.offres ?? []), ...linkOffers(sup, offers)])];
        await sql`update age_suppliers set offer_ids = ${sql.array(ids)} where id = ${sup.id}`;
        G = await loadG();
        const s2 = G.suppliers.find((s: any) => s.id === sup.id);
        // rappels de release
        let rap = 0;
        for (const al of G.allotments.filter((x: any) => x.contractId === kid)) if (await addTask({ title: `Release ${s2.name} : confirmer ou rendre les ${al.rooms} ch. ${al.product}`, supplierId: sup.id, due: releaseOf(al), kind: "auto", autoKey: `release:${al.id}`, assignee: me().who !== "claude" ? me().who : null })) rap++;
        await glog(`Claude a ${reimport ? "mis à jour" : "enregistré"} le contrat ${a.saison} de ${s2.name} : ${a.tarifs.length} tarifs nets${changes.length ? `, ${changes.length} prix changés` : ""}`);
        return {
          ok: true, fiche: created ? `Fiche fournisseur créée : ${s2.name} (${s2.id})` : `Fiche ${s2.name} mise à jour`, contrat: `${a.saison} (${kid})${a.brouillon ? " · brouillon à vérifier" : " · actif"}`,
          tarifs_enregistres: G.rates.filter((r: any) => r.contractId === kid).map(rateTxt), variations_de_prix: changes,
          allotements: G.allotments.filter((x: any) => x.contractId === kid).map((x: any) => `${x.product} du ${fd(x.from)} au ${fd(x.to)} : ${x.rooms} ch., release le ${fd(releaseOf(x))}`),
          rappels_crees: rap,
          offres_du_site: suggestions(s2, G, offers),
          suite: ids.length ? "Pour appliquer les prix suggérés aux offres du site : prix_offres avec appliquer=true (montre d'abord la proposition à l'utilisateur)." : "Aucune offre du site n'est reliée à ce fournisseur : modifier_fournisseur avec lier_offres, ou publier_offre pour en créer une.",
        };
      },
    },
    {
      name: "prix_offres", title: "Prix des offres d'après les contrats", annotations: RW,
      description: "Calcule, à partir des tarifs nets des contrats, le prix « à partir de » de chaque offre du site liée à un fournisseur (par période de prix) avec une marge cible, et l'applique sur le site si appliquer=true. Sans appliquer : simple proposition, rien ne change.",
      inputSchema: S({ fournisseur: FOURN, offre: str("Une seule offre (identifiant ou nom)"), marge_cible: numb("Marge visée, en % du prix de vente (25 par défaut)"), appliquer: bool("true pour mettre à jour le site") }),
      run: async (a: any) => {
        const G = await loadG(), offers = await offersAll(), mc = (a.marge_cible ?? 25) / 100;
        let L = offers.filter((o) => G.suppliers.some((s: any) => (s.offerIds || []).includes(o.id)));
        if (a.fournisseur) { const s = await findSupplier(a.fournisseur, G); L = L.filter((o) => (s.offerIds || []).includes(o.id)); }
        if (a.offre) { const n = nrm(a.offre); L = L.filter((o) => o.id === a.offre || nrm(o.name).includes(n)); }
        if (!L.length) throw new Error("Aucune offre liée à un contrat ne correspond.");
        const res: any[] = [];
        for (const o of L) {
          const s: any = GC.suggestOfferPrice(o, G, { margeCible: mc });
          if (!s) { res.push({ offre: o.name, resultat: "pas de tarif en vigueur pour ses dates" }); continue; }
          const P = s.periodes ?? [{ ...s, du: null }];
          const lignes = P.map((p: any) => `${p.du ? `${fd(p.du)} → ${fd(p.au)}` : "prix"} : ${eur(p.prix_actuel)} → ${eur(p.prix_suggere)} (${p.ecart >= 0 ? "+" : ""}${p.ecart} %)`);
          if (a.appliquer) {
            const periods = Array.isArray(o.periods) ? o.periods.map((p: any) => { const m = P.find((x: any) => x.du === p.from); return m ? { ...p, price: m.prix_suggere } : p; }) : null;
            const t = today(), cur = periods ? (periods.find((p: any) => p.from <= t && (!p.to || p.to >= t)) ?? periods.find((p: any) => p.from > t) ?? periods[0]) : null;
            const price = cur ? cur.price : P[0].prix_suggere;
            if (periods) await sql`update age_offers set price = ${price}, extra = coalesce(extra, '{}'::jsonb) || ${sql.json({ periods })} where id = ${o.id}`;
            else await sql`update age_offers set price = ${price} where id = ${o.id}`;
            await glog(`Claude a recalé le prix de ${o.name} sur le contrat : ${eur(o.price)} → ${eur(price)}`, null, "offre");
          }
          res.push({ offre: `${o.name} (${o.id})`, fournisseur: s.supplier, lignes, applique: !!a.appliquer });
        }
        return { marge_cible: `${Math.round(mc * 100)} %`, offres: res, note: a.appliquer ? "Le site est à jour." : "Proposition seulement : rien n'a changé sur le site." };
      },
    },
    {
      name: "modifier_fournisseur", title: "Modifier une fiche fournisseur", annotations: RW,
      description: "Met à jour la fiche d'un fournisseur (coordonnées, type, destination, conditions de paiement, commission, notes internes) et relie ou détache des offres du site.",
      inputSchema: S({ fournisseur: FOURN, nom: str(""), type: str("", { enum: ["hotel", "golf", "dmc", "transport", "autre"] }), destination: str(""), lieu: str(""), pays: str(""), etoiles: int(""), site_web: str(""), devise: str(""), conditions_paiement: str(""), commission: numb("Commission en %"), notes: str("Notes internes"), lier_offres: arr("Offres à relier", { type: "string" }), detacher_offres: arr("Offres à détacher", { type: "string" }) }, ["fournisseur"]),
      run: async (a: any) => {
        const s = await findSupplier(a.fournisseur);
        const p: any = { name: a.nom, kind: a.type, dest: a.destination ? nrm(a.destination) : undefined, place: a.lieu, country: a.pays, stars: a.etoiles, website: a.site_web, currency: a.devise, terms: a.conditions_paiement, commission: a.commission, notes: a.notes };
        Object.keys(p).forEach((k) => p[k] === undefined && delete p[k]);
        if (a.lier_offres || a.detacher_offres) p.offerIds = [...new Set([...(s.offerIds || []), ...(a.lier_offres ?? [])])].filter((x) => !(a.detacher_offres ?? []).includes(x));
        if (!Object.keys(p).length) throw new Error("Rien à modifier.");
        await sql`update age_suppliers set ${sql(row("age_suppliers", p, sql))} where id = ${s.id}`;
        await glog(`Claude a mis à jour la fiche fournisseur ${p.name ?? s.name}`);
        const G = await loadG();
        return { ok: true, ...supplierCard(G, G.suppliers.find((x: any) => x.id === s.id), await offersAll()) };
      },
    },
    {
      name: "modifier_tarif", title: "Modifier un tarif net", annotations: RW,
      description: "Change un tarif net d'un fournisseur (par exemple après un mail de l'hôtel) dans son contrat en vigueur. L'ancien prix est gardé dans l'historique.",
      inputSchema: S({ fournisseur: FOURN, prestation: str("Prestation telle qu'elle figure dans la fiche"), net: numb("Nouveau prix net"), public: numb("Prix public"), date: str("Une date de la période concernée AAAA-MM-JJ (sinon toutes les périodes de cette prestation)") }, ["fournisseur", "prestation", "net"]),
      run: async (a: any) => {
        const G = await loadG(), s = await findSupplier(a.fournisseur, G), n = nrm(a.prestation);
        const act = G.contracts.filter((k: any) => k.supplierId === s.id && k.status !== "remplace").map((k: any) => k.id);
        let R = G.rates.filter((r: any) => r.supplierId === s.id && act.includes(r.contractId) && nrm(r.product).includes(n));
        if (a.date) R = R.filter((r: any) => (!r.from || r.from <= a.date) && (!r.to || r.to >= a.date));
        if (!R.length) throw new Error(`Aucun tarif « ${a.prestation} » en vigueur chez ${s.name}. Tarifs : ${G.rates.filter((r: any) => r.supplierId === s.id && act.includes(r.contractId)).map((r: any) => r.product).join(", ")}.`);
        const out2: string[] = [];
        for (const r of R) {
          await sql`update age_rates set net = ${a.net}${a.public !== undefined ? sql`, rack = ${a.public}` : sql``} where id = ${r.id}`;
          await sql`insert into age_price_history ${sql({ supplier_id: s.id, contract_id: r.contractId, product: r.product, period: r.from ? `${fd(r.from)} → ${fd(r.to)}` : "saison", old_net: r.net, new_net: a.net, currency: r.currency, who: who() })}`;
          out2.push(`${r.product}${r.from ? ` (${fd(r.from)} → ${fd(r.to)})` : ""} : ${r.net} → ${a.net} ${r.currency} (${pct(r.net, a.net)})`);
        }
        await glog(`Claude a changé le tarif net ${a.prestation} de ${s.name} : ${out2.length} période(s)`);
        return { ok: true, changements: out2, suite: "prix_offres pour voir l'effet sur les offres du site." };
      },
    },
    {
      name: "historique_prix", title: "Historique des prix d'un fournisseur", annotations: RO,
      description: "Toutes les évolutions de prix nets d'un fournisseur (ou d'une prestation), contrat après contrat, avec la variation en % et sur la durée.",
      inputSchema: S({ fournisseur: FOURN, prestation: str("Filtrer une prestation") }, ["fournisseur"]),
      run: async (a: any) => {
        const G = await loadG(), s = await findSupplier(a.fournisseur, G), n = nrm(a.prestation);
        const H = G.history.filter((h: any) => h.supplierId === s.id && (!n || nrm(h.product).includes(n)));
        const by: Record<string, any[]> = {};
        H.forEach((h: any) => (by[`${h.product}${h.period && !/→/.test(h.period) ? ` (${h.period})` : ""}`] ??= []).push(h));
        return { fournisseur: s.name, prestations: Object.entries(by).map(([k, L]) => { const first = L.find((x) => x.oldNet != null)?.oldNet ?? L[0].newNet, last = L[L.length - 1].newNet; return { prestation: k, evolution: L.map((h) => `${fd(h.at)} : ${h.oldNet ?? "—"} → ${h.newNet} ${h.currency} (${pct(h.oldNet, h.newNet)})`), sur_la_periode: `${first} → ${last} (${pct(first, last)})` }; }) };
      },
    },
    {
      name: "allotements", title: "Allotements et releases", annotations: RO,
      description: "Les chambres bloquées chez les hôtels : utilisées / bloquées, date de release (au-delà, les chambres non confirmées repartent à l'hôtel) et alertes.",
      inputSchema: S({ fournisseur: FOURN, jours: int("Ne montrer que les releases dans les N prochains jours") }),
      run: async (a: any) => {
        const G = await loadG(); const s = a.fournisseur ? await findSupplier(a.fournisseur, G) : null;
        const lim = a.jours ? GC.iso(GC.addDays(new Date(), a.jours)) : "9999";
        return G.allotments.filter((x: any) => (!s || x.supplierId === s.id) && releaseOf(x) <= lim && x.to >= today()).sort((x: any, y: any) => (releaseOf(x) < releaseOf(y) ? -1 : 1)).map((x: any) => ({ id: x.id, fournisseur: supName(G, x.supplierId), chambres: `${x.product} : ${x.used}/${x.rooms} utilisées`, sejour: `${fd(x.from)} → ${fd(x.to)}`, release: fd(releaseOf(x)), alerte: x.used < x.rooms && releaseOf(x) <= GC.iso(GC.addDays(new Date(), 14)) ? `${x.rooms - x.used} chambre(s) à confirmer ou rendre avant le ${fd(releaseOf(x))}` : undefined }));
      },
    },
    {
      name: "modifier_allotement", title: "Mettre à jour un allotement", annotations: RW,
      description: "Indique combien de chambres d'un allotement sont utilisées, ou change le nombre de chambres ou le délai de release.",
      inputSchema: S({ allotement: str("Identifiant (voir allotements ou voir_fournisseur)"), utilisees: int(""), chambres: int(""), release_jours: int("") }, ["allotement"]),
      run: async (a: any) => {
        const p: any = {}; if (a.utilisees !== undefined) p.used = a.utilisees; if (a.chambres !== undefined) p.rooms = a.chambres; if (a.release_jours !== undefined) p.release_days = a.release_jours;
        if (!Object.keys(p).length) throw new Error("Rien à modifier.");
        const r = await sql`update age_allotments set ${sql(p)} where id::text = ${a.allotement} returning *`;
        if (!r.length) throw new Error(`Allotement « ${a.allotement} » introuvable.`);
        const x = out("age_allotments", r[0]); const G = await loadG();
        await glog(`Claude a mis à jour l'allotement ${supName(G, x.supplierId)} (${x.product}) : ${x.used}/${x.rooms}`);
        return { ok: true, allotement: `${x.product} : ${x.used}/${x.rooms} utilisées, release le ${fd(releaseOf(x))}` };
      },
    },
    {
      name: "contacts_fournisseur", title: "Contacts d'un hôtel ou d'un golf (CRM)", annotations: RW,
      description: "Ajoute, modifie ou retire les personnes à joindre chez un fournisseur (directeur, commercial, réception, responsable golf…), avec téléphone, portable, email, langue et notes. Sans ajout ni modification : liste les contacts.",
      inputSchema: S({
        fournisseur: FOURN,
        ajouter: arr("Nouveaux contacts", S({ nom: str(""), role: str("Directeur, commercial, réception…"), email: str(""), telephone: str(""), portable: str(""), langue: str(""), principal: bool("Contact principal"), notes: str("") }, ["nom"])),
        modifier: arr("Contacts à modifier", S({ contact: str("Identifiant ou nom"), nom: str(""), role: str(""), email: str(""), telephone: str(""), portable: str(""), langue: str(""), principal: bool(""), notes: str("") }, ["contact"])),
        retirer: arr("Contacts à retirer (identifiant ou nom)", { type: "string" }),
      }, ["fournisseur"]),
      run: async (a: any) => {
        const G = await loadG(), s = await findSupplier(a.fournisseur, G);
        const C = G.contacts.filter((c: any) => c.supplierId === s.id);
        const pick = (q: string) => { const c = C.find((x: any) => x.id === q) ?? C.find((x: any) => nrm(x.name).includes(nrm(q))); if (!c) throw new Error(`Contact « ${q} » introuvable chez ${s.name}.`); return c; };
        const M = (o: any) => { const p: any = { name: o.nom, role: o.role, email: o.email, phone: o.telephone, mobile: o.portable, lang: o.langue, main: o.principal, notes: o.notes }; Object.keys(p).forEach((k) => p[k] === undefined && delete p[k]); return p; };
        let n = C.length;
        for (const o of a.ajouter ?? []) { if (o.principal) await sql`update age_supplier_contacts set main = false where supplier_id = ${s.id}`; await sql`insert into age_supplier_contacts ${sql(row("age_supplier_contacts", { id: rid("ct-"), supplierId: s.id, ...M(o), main: !!o.principal || !C.length, pos: n++ }, sql))}`; }
        for (const o of a.modifier ?? []) { const c = pick(o.contact); if (o.principal) await sql`update age_supplier_contacts set main = false where supplier_id = ${s.id}`; await sql`update age_supplier_contacts set ${sql(row("age_supplier_contacts", M(o), sql))} where id = ${c.id}`; }
        for (const q of a.retirer ?? []) await sql`delete from age_supplier_contacts where id = ${pick(q).id}`;
        if (a.ajouter?.length || a.modifier?.length || a.retirer?.length) await glog(`Claude a mis à jour les contacts de ${s.name}`);
        return { fournisseur: s.name, contacts: supplierCard(await loadG(), s, []).contacts };
      },
    },
    {
      name: "noter_echange", title: "Noter un échange, une visite ou un test d'hôtel", annotations: RW,
      description: "Ajoute au fil d'un fournisseur un appel, un email, un rendez-vous, un salon, une visite d'inspection ou un séjour test : compte rendu, note sur 5, photos, contact concerné et date de la prochaine visite ou relance (un rappel est créé).",
      inputSchema: S({ fournisseur: FOURN, type: str("appel, email, rdv, visite, test, salon ou note", { enum: ["appel", "email", "rdv", "visite", "test", "salon", "note"] }), titre: str("En quelques mots"), compte_rendu: str("Ce qui a été vu ou dit"), date: str("AAAA-MM-JJ (aujourd'hui par défaut)"), note: int("Note de 1 à 5 pour une visite ou un test"), photos: arr("Adresses des photos", { type: "string" }), contact: str("Personne rencontrée (nom ou identifiant)"), prochaine_date: str("Prochaine visite ou relance AAAA-MM-JJ"), par: str("Membre de l'équipe (sinon la personne connectée)") }, ["fournisseur", "type", "titre"]),
      run: async (a: any) => {
        const G = await loadG(), s = await findSupplier(a.fournisseur, G);
        const c = a.contact ? G.contacts.find((x: any) => x.supplierId === s.id && (x.id === a.contact || nrm(x.name).includes(nrm(a.contact)))) : null;
        const w = (await memberId(a.par)) ?? who();
        if (a.note !== undefined && (a.note < 1 || a.note > 5)) throw new Error("La note va de 1 à 5.");
        const e = { id: rid("ev"), supplierId: s.id, contactId: c?.id ?? null, kind: a.type, at: optDate(a.date, "date") ?? today(), who: w, title: a.titre, body: a.compte_rendu ?? null, rating: a.note ?? null, photos: a.photos ?? [], nextDate: optDate(a.prochaine_date, "prochaine_date") };
        await sql`insert into age_supplier_events ${sql(row("age_supplier_events", e, sql))}`;
        if (e.nextDate) await addTask({ title: `${["visite", "test"].includes(a.type) ? "Prochaine visite" : "Relancer"} ${s.name}`, notes: a.titre, supplierId: s.id, due: e.nextDate, assignee: w !== "claude" ? w : null, kind: "auto", autoKey: `visite:${e.id}` });
        await glog(`Claude a noté ${a.type === "visite" ? "une visite" : a.type === "test" ? "un séjour test" : "un échange"} avec ${s.name} : ${a.titre}`);
        return { ok: true, fournisseur: s.name, ajoute: `${fd(e.at)} · ${a.type} · ${a.titre}${a.note ? ` · ${"★".repeat(a.note)}` : ""}`, rappel: e.nextDate ? `Rappel créé pour le ${fd(e.nextDate)}` : undefined };
      },
    },
    {
      name: "couts_dossier", title: "Coûts fournisseurs d'un dossier", annotations: RW,
      description: "Les coûts d'achat d'un voyage (hôtel, green fees, transferts…), qui servent à la marge et aux paiements fournisseurs. Ajouter des coûts (facture fournisseur reçue), en supprimer, ou estimer=true pour les calculer depuis les contrats (lignes marquées « à confirmer »). Sans autre argument : liste les coûts et la marge.",
      inputSchema: S({ voyage: TR, ajouter: arr("Coûts à ajouter", S({ fournisseur: str("Nom ou identifiant (facultatif)"), prestation: str(""), montant: numb("Montant dans la devise du fournisseur"), devise: str("EUR par défaut"), taux: numb("Taux de change vers l'euro (1 € = ? : donner le prix d'une unité de devise en €)"), echeance: str("Date limite de paiement AAAA-MM-JJ"), ref: str("N° de facture fournisseur") }, ["prestation", "montant"])), supprimer: arr("Identifiants de coûts à supprimer", { type: "string" }), estimer: bool("Remplacer les coûts estimés par le calcul depuis les contrats"), confirmer: arr("Identifiants de coûts estimés à marquer confirmés", { type: "string" }) }, ["voyage"]),
      run: async (a: any) => {
        const t = await X.findTrip(a.voyage);
        let G = await loadG();
        for (const id of a.supprimer ?? []) await sql`delete from age_trip_costs where id = ${id} and trip_id = ${t.id}`;
        for (const id of a.confirmer ?? []) await sql`update age_trip_costs set estimated = false where id = ${id} and trip_id = ${t.id}`;
        if (a.estimer) {
          await sql`delete from age_trip_costs where trip_id = ${t.id} and estimated`;
          const due = GC.iso(GC.addDays(GC.parse(t.start), -30));
          for (const c of GC.estimateCosts(t, X.linesOf(t), G, X.DEST)) await sql`insert into age_trip_costs ${sql(row("age_trip_costs", { id: rid("f"), tripId: t.id, supplierId: c.supplierId, label: c.label, amount: c.amount, currency: c.currency, fx: 1, due, estimated: true, notes: c.detail }, sql))}`;
        }
        for (const c of a.ajouter ?? []) {
          const s = c.fournisseur ? await findSupplier(c.fournisseur, G) : null;
          await sql`insert into age_trip_costs ${sql(row("age_trip_costs", { id: rid("f"), tripId: t.id, supplierId: s?.id ?? null, label: c.prestation, amount: c.montant, currency: c.devise ?? s?.currency ?? "EUR", fx: c.taux ?? 1, due: optDate(c.echeance, "echeance"), ref: c.ref ?? null, estimated: false }, sql))}`;
        }
        if (a.ajouter?.length || a.supprimer?.length || a.estimer || a.confirmer?.length) await glog(`Claude a mis à jour les coûts fournisseurs du dossier ${t.id}`, t.id);
        G = await loadG();
        const { m, costs, est } = await tripMarginOut(G, t);
        return { voyage: t.id, hotel: t.hotel, couts: costs.map((c: any) => `${c.label}${c.supplierId ? ` · ${supName(G, c.supplierId)}` : ""} : ${c.amount} ${c.currency}${c.fx != 1 ? ` (${eur(GC.costEur(c))})` : ""} · payé ${GC.costPaid(c, G.spays)} · ${c.due ? `échéance ${fd(c.due)}` : "sans échéance"}${c.estimated ? " · à confirmer" : ""} [${c.id}]`), estimation_si_rien_saisi: est ? est.map((c: any) => `${c.label} : ${eur(c.amount)} (${c.detail})`) : undefined, vente: eur(m.vente), cout_total: eur(m.couts), marge: `${eur(m.brute)} (${m.taux} %)`, tva_sur_marge: eur(m.tva), zone: m.zone };
      },
    },
    {
      name: "marge", title: "Marge par dossier", annotations: RO,
      description: "La marge d'un dossier (vente, coûts fournisseurs, marge brute, TVA sur la marge, marge HT) ou, sans voyage, de tous les dossiers signés d'une période, avec les marges faibles en premier. Quand aucun coût n'est saisi, la marge est estimée depuis les contrats.",
      inputSchema: S({ voyage: TR, du: str("Départs à partir du AAAA-MM-JJ"), au: str("Départs jusqu'au AAAA-MM-JJ") }),
      run: async (a: any) => {
        const G = await loadG();
        const trips = a.voyage ? [await X.findTrip(a.voyage)] : (await X.loadTrips()).filter((t: any) => ["signe", "acompte", "solde", "voyage", "termine"].includes(t.status) && (!a.du || t.start >= a.du) && (!a.au || t.start <= a.au));
        const R: any[] = []; let V = 0, C = 0, T = 0;
        for (const t of trips) { const { m, costs } = await tripMarginOut(G, t); V += m.vente; C += m.couts; T += m.tva; R.push({ voyage: t.id, hotel: t.hotel, depart: fd(t.start), vente: eur(m.vente), couts: eur(m.couts), marge: eur(m.brute), taux: m.taux, tva_sur_marge: eur(m.tva), marge_ht: eur(m.ht), zone: m.zone, origine_couts: costs.length ? (costs.some((c: any) => c.estimated) ? "en partie estimés" : "saisis") : "estimés depuis les contrats" }); }
        R.sort((x, y) => x.taux - y.taux);
        return { dossiers: R.map((r) => ({ ...r, taux: `${r.taux} %` })), total: { vente: eur(V), couts: eur(C), marge: `${eur(V - C)} (${V ? Math.round(((V - C) / V) * 1000) / 10 : 0} %)`, tva_sur_marge: eur(T) } };
      },
    },
    {
      name: "payer_fournisseur", title: "Enregistrer un paiement à un fournisseur", annotations: RW,
      description: "Enregistre un paiement fait à un fournisseur pour un coût de dossier (acompte ou solde). Sans montant : tout le reste dû. On peut désigner le coût par son identifiant, ou par voyage + fournisseur.",
      inputSchema: S({ cout: str("Identifiant du coût (voir couts_dossier ou paiements_fournisseurs)"), voyage: TR, fournisseur: FOURN, montant: numb("Montant, dans la devise du coût"), moyen: str("Virement, Carte…"), ref: str("Référence du virement") }),
      run: async (a: any) => {
        const G = await loadG();
        let c = a.cout ? G.costs.find((x: any) => x.id === a.cout) : null;
        if (!c && a.voyage) {
          const t = await X.findTrip(a.voyage), s = a.fournisseur ? await findSupplier(a.fournisseur, G) : null;
          const L = G.costs.filter((x: any) => x.tripId === t.id && (!s || x.supplierId === s.id) && costRest(G, x) > 0.5);
          if (L.length !== 1) throw new Error(L.length ? `Plusieurs coûts à payer sur ${t.id} : ${L.map((x: any) => `${x.label} (${x.id})`).join(", ")}. Précisez le coût.` : `Rien à payer sur ${t.id}${s ? ` chez ${s.name}` : ""}.`);
          c = L[0];
        }
        if (!c) throw new Error("Coût introuvable : donnez son identifiant, ou le voyage et le fournisseur.");
        const rest = costRest(G, c), amt = a.montant ?? rest;
        if (!(amt > 0)) throw new Error("Ce coût est déjà réglé.");
        await sql`insert into age_supplier_payments ${sql(row("age_supplier_payments", { id: rid("sp"), costId: c.id, amount: amt, method: a.moyen ?? "Virement", ref: a.ref ?? null, who: who() }, sql))}`;
        await glog(`Claude a enregistré un paiement de ${amt} ${c.currency} à ${c.supplierId ? supName(G, c.supplierId) : c.label} (${c.tripId})`, c.tripId);
        return { ok: true, cout: c.label, paye: `${amt} ${c.currency}`, reste: `${r2(rest - amt)} ${c.currency}` };
      },
    },
    {
      name: "paiements_fournisseurs", title: "Ce qu'il faut payer aux fournisseurs", annotations: RO,
      description: "Les paiements fournisseurs en retard et à venir, par fournisseur, avec le total à décaisser.",
      inputSchema: S({ jours: int("Horizon en jours (60 par défaut)"), payes: bool("Inclure les derniers paiements faits") }),
      run: async (a: any) => {
        const G = await loadG(), lim = GC.iso(GC.addDays(new Date(), a.jours ?? 60)), t0 = today();
        const L = G.costs.filter((c: any) => costRest(G, c) > 0.5 && (!c.due || c.due <= lim)).sort((x: any, y: any) => ((x.due || "9") < (y.due || "9") ? -1 : 1));
        const by: Record<string, string[]> = {}; let tot = 0;
        for (const c of L) { const r = costRest(G, c); tot += r * Number(c.fx || 1); (by[c.supplierId ? supName(G, c.supplierId) : "Sans fournisseur"] ??= []).push(`${c.due ? fd(c.due) : "sans date"}${c.due && c.due < t0 ? " EN RETARD" : ""} · ${c.tripId} · ${c.label} : ${r} ${c.currency} [${c.id}]`); }
        return { total_a_payer: eur(tot), en_retard: L.filter((c: any) => c.due && c.due < t0).length, par_fournisseur: by, derniers_paiements: a.payes ? G.spays.sort((x: any, y: any) => (x.at < y.at ? 1 : -1)).slice(0, 10).map((p: any) => { const c = G.costs.find((x: any) => x.id === p.costId); return `${fd(p.at)} · ${c ? supName(G, c.supplierId) : ""} · ${p.amount} ${c?.currency ?? ""} (${p.method})`; }) : undefined };
      },
    },
    {
      name: "participants_groupe", title: "Participants d'un voyage de groupe", annotations: RW,
      description: "Gère la liste des participants d'un voyage de groupe (club, séminaire, amis) : ajouter, retirer, chambre, golfeur ou non, et la part que chacun doit payer. repartir=true recalcule les parts sur le total du voyage (non-golfeurs à 70 % par défaut) ; parts permet de fixer une part à la main.",
      inputSchema: S({ voyage: TR, ajouter: arr("Participants à ajouter", S({ nom: str(""), email: str(""), telephone: str(""), golfeur: bool("false pour un accompagnant"), chambre: str("ex. Double 3"), index: str("Index de golf"), notes: str("") }, ["nom"])), retirer: arr("Participants à retirer (nom ou identifiant)", { type: "string" }), repartir: bool("Recalculer les parts"), ratio_non_golfeur: numb("Part d'un non-golfeur par rapport à un golfeur (0,7 par défaut)"), parts: arr("Parts fixées à la main", S({ participant: str(""), montant: numb("") }, ["participant", "montant"])) }, ["voyage"]),
      run: async (a: any) => {
        const t = await X.findTrip(a.voyage);
        let G = await loadG(); let M = G.members.filter((m: any) => m.tripId === t.id);
        const pick = (q: string) => { const m = M.find((x: any) => x.id === q) ?? M.find((x: any) => nrm(x.name).includes(nrm(q))); if (!m) throw new Error(`Participant « ${q} » introuvable.`); return m; };
        for (const q of a.retirer ?? []) await sql`delete from age_group_members where id = ${pick(q).id}`;
        let pos = M.length;
        for (const p of a.ajouter ?? []) await sql`insert into age_group_members ${sql(row("age_group_members", { id: rid("g"), tripId: t.id, name: p.nom, email: p.email ?? null, phone: p.telephone ?? null, golfer: p.golfeur !== false, share: 0, room: p.chambre ?? null, idx: p.index ?? null, notes: p.notes ?? null, pos: pos++ }, sql))}`;
        G = await loadG(); M = G.members.filter((m: any) => m.tripId === t.id);
        if (a.repartir || (a.ajouter?.length && M.every((m: any) => !m.share))) { const sh = GC.splitShares(X.totalOf(X.linesOf(t)), M, a.ratio_non_golfeur ?? 0.7); for (let i = 0; i < M.length; i++) await sql`update age_group_members set share = ${sh[i]} where id = ${M[i].id}`; }
        for (const p of a.parts ?? []) await sql`update age_group_members set share = ${p.montant} where id = ${pick(p.participant).id}`;
        if (a.ajouter?.length || a.retirer?.length || a.repartir || a.parts?.length) await glog(`Claude a mis à jour les participants du groupe ${t.id}`, t.id);
        return await groupOut(t);
      },
    },
    {
      name: "voir_groupe", title: "Où en est un voyage de groupe", annotations: RO,
      description: "Participants d'un voyage de groupe avec leur chambre, leur part, ce qu'ils ont payé et ce qu'il leur reste à payer.",
      inputSchema: S({ voyage: TR }, ["voyage"]),
      run: async (a: any) => groupOut(await X.findTrip(a.voyage)),
    },
    {
      name: "paiement_participant", title: "Paiement d'un participant de groupe", annotations: RW,
      description: "Enregistre ce qu'un participant d'un voyage de groupe a payé (sa part ou un acompte). Le paiement compte aussi dans le dossier du voyage. Sans montant : tout son reste dû.",
      inputSchema: S({ voyage: TR, participant: str("Nom ou identifiant"), montant: numb(""), moyen: str("Virement, Chèque, Carte…") }, ["voyage", "participant"]),
      run: async (a: any) => {
        const t = await X.findTrip(a.voyage), G = await loadG(), M = G.members.filter((m: any) => m.tripId === t.id);
        const m = M.find((x: any) => x.id === a.participant) ?? M.find((x: any) => nrm(x.name).includes(nrm(a.participant)));
        if (!m) throw new Error(`Participant « ${a.participant} » introuvable dans ${t.id}.`);
        const paid = G.gpays.filter((p: any) => p.memberId === m.id).reduce((s: number, p: any) => s + p.amount, 0), amt = a.montant ?? r2(m.share - paid);
        if (!(amt > 0)) throw new Error(`${m.name} a déjà tout réglé.`);
        const id = rid("gp");
        await sql`insert into age_group_payments ${sql(row("age_group_payments", { id, memberId: m.id, tripId: t.id, amount: amt, method: a.moyen ?? "Virement" }, sql))}`;
        await sql`insert into age_payments ${sql({ id, trip_id: t.id, kind: paid ? "autre" : "acompte", amount: amt, method: `${a.moyen ?? "Virement"} · ${m.name}` })}`;
        await glog(`Claude a enregistré ${eur(amt)} réglés par ${m.name} (groupe ${t.id})`, t.id);
        return { ok: true, participant: m.name, paye: eur(amt), reste: eur(Math.max(0, m.share - paid - amt)) };
      },
    },
    {
      name: "relancer_participants", title: "Relancer les participants d'un groupe", annotations: RW,
      description: "Enregistre une relance (email) pour chaque participant d'un groupe qui n'a pas tout réglé, et note la relance dans le dossier. Renvoie la liste des personnes relancées et le montant attendu.",
      inputSchema: S({ voyage: TR }, ["voyage"]),
      run: async (a: any) => {
        const t = await X.findTrip(a.voyage), G = await loadG();
        const L = G.members.filter((m: any) => m.tripId === t.id).map((m: any) => ({ m, rest: r2(m.share - G.gpays.filter((p: any) => p.memberId === m.id).reduce((s: number, p: any) => s + p.amount, 0)) })).filter((x: any) => x.rest > 0.5);
        if (!L.length) return { ok: true, message: "Tout le monde a réglé sa part." };
        for (const x of L) await X.mail(t.id, t.clientId, `relance part · ${x.m.name}`);
        await glog(`Claude a relancé ${L.length} participant(s) du groupe ${t.id}`, t.id);
        return { ok: true, relances: L.map((x: any) => `${x.m.name}${x.m.email ? ` (${x.m.email})` : ""} : ${eur(x.rest)}`), total_attendu: eur(L.reduce((s: number, x: any) => s + x.rest, 0)), note: "Démonstration : les emails sont enregistrés dans le dossier, pas envoyés." };
      },
    },
    {
      name: "creer_tache", title: "Créer une tâche ou un rappel", annotations: RW,
      description: "Crée une tâche pour un membre de l'équipe (ou soi-même), avec échéance, rappel, priorité, et liée si besoin à un dossier, un client ou un fournisseur. Elle apparaît dans le Studio, onglet Tâches.",
      inputSchema: S({ titre: str(""), pour: str("Membre : stephane, sophie, christie, steve (sinon la personne connectée)"), echeance: str("AAAA-MM-JJ"), rappel: str("Date et heure du rappel AAAA-MM-JJTHH:MM"), priorite: str("", { enum: ["basse", "normale", "haute"] }), voyage: TR, client: str("Nom du client"), fournisseur: FOURN, notes: str("") }, ["titre"]),
      run: async (a: any) => {
        const t = a.voyage ? await X.findTrip(a.voyage) : null, c = a.client ? await X.findClient(a.client) : null, s = a.fournisseur ? await findSupplier(a.fournisseur) : null;
        const as = (await memberId(a.pour)) ?? (me().who !== "claude" ? me().who : null);
        const id = await addTask({ title: a.titre, notes: a.notes, assignee: as, tripId: t?.id, clientId: c?.id ?? t?.clientId, supplierId: s?.id, due: optDate(a.echeance, "echeance") ?? today(), remindAt: a.rappel ? new Date(a.rappel).toISOString() : null, priority: a.priorite });
        await glog(`Claude a créé la tâche « ${a.titre} »${as ? ` pour ${await memberName(as)}` : ""}`, t?.id ?? null);
        return { ok: true, tache: id, pour: await memberName(as), echeance: fd(optDate(a.echeance, "echeance") ?? today()) };
      },
    },
    {
      name: "lister_taches", title: "Tâches de l'équipe", annotations: RO,
      description: "Les tâches à faire (en retard, aujourd'hui, à venir), pour un membre ou toute l'équipe, ou d'un dossier ou d'un fournisseur.",
      inputSchema: S({ pour: str("Membre (sinon toute l'équipe ; « moi » pour la personne connectée)"), voyage: TR, fournisseur: FOURN, faites: bool("Inclure les tâches faites") }),
      run: async (a: any) => {
        const G = await loadG(), as = a.pour && nrm(a.pour) === "moi" ? me().who : await memberId(a.pour);
        const t = a.voyage ? await X.findTrip(a.voyage) : null, s = a.fournisseur ? await findSupplier(a.fournisseur, G) : null, t0 = today(), T = await X.team();
        const L = G.tasks.filter((x: any) => (a.faites || x.status !== "fait") && (!as || x.assignee === as) && (!t || x.tripId === t.id) && (!s || x.supplierId === s.id)).sort((x: any, y: any) => ((x.due || "9") < (y.due || "9") ? -1 : 1));
        const f = (x: any) => `${x.status === "fait" ? "✓ " : ""}${x.title} · ${T.find((m: any) => m.id === x.assignee)?.n ?? "non attribuée"} · ${fd(x.due)}${x.priority === "haute" ? " · priorité haute" : ""}${x.tripId ? ` · ${x.tripId}` : ""}${x.supplierId ? ` · ${supName(G, x.supplierId)}` : ""} [${x.id}]`;
        return { en_retard: L.filter((x: any) => x.status !== "fait" && x.due && x.due < t0).map(f), aujourd_hui: L.filter((x: any) => x.status !== "fait" && x.due === t0).map(f), a_venir: L.filter((x: any) => x.status !== "fait" && (!x.due || x.due > t0)).map(f), faites: a.faites ? L.filter((x: any) => x.status === "fait").map(f) : undefined };
      },
    },
    {
      name: "modifier_tache", title: "Terminer ou modifier une tâche", annotations: RW,
      description: "Marque une tâche comme faite (ou à refaire), ou change son titre, son échéance, son responsable ou ses notes.",
      inputSchema: S({ tache: str("Identifiant ou début du titre"), fait: bool(""), titre: str(""), echeance: str("AAAA-MM-JJ"), pour: str("Membre"), priorite: str("", { enum: ["basse", "normale", "haute"] }), notes: str("") }, ["tache"]),
      run: async (a: any) => {
        const G = await loadG(), n = nrm(a.tache);
        const L = G.tasks.filter((x: any) => x.id === a.tache || nrm(x.title).includes(n));
        const t = L.find((x: any) => x.id === a.tache) ?? (L.filter((x: any) => x.status !== "fait").length === 1 ? L.filter((x: any) => x.status !== "fait")[0] : L.length === 1 ? L[0] : null);
        if (!t) throw new Error(L.length ? `Plusieurs tâches correspondent : ${L.map((x: any) => `${x.title} (${x.id})`).join(", ")}.` : `Tâche « ${a.tache} » introuvable.`);
        const p: any = {};
        if (a.fait !== undefined) Object.assign(p, a.fait ? { status: "fait", done_at: new Date().toISOString(), done_by: who() } : { status: "a_faire", done_at: null, done_by: null });
        if (a.titre) p.title = a.titre; if (a.echeance) p.due = dateArg(a.echeance, "echeance"); if (a.pour) p.assignee = await memberId(a.pour); if (a.priorite) p.priority = a.priorite; if (a.notes !== undefined) p.notes = a.notes;
        if (!Object.keys(p).length) throw new Error("Rien à modifier.");
        await sql`update age_tasks set ${sql(p)} where id = ${t.id}`;
        await glog(a.fait ? `Claude a terminé la tâche « ${t.title} »` : `Claude a modifié la tâche « ${t.title} »`, t.tripId);
        return { ok: true, tache: t.title, statut: p.status ?? t.status };
      },
    },
    {
      name: "generer_rappels", title: "Générer les rappels de l'agence", annotations: RW,
      description: "Crée automatiquement les tâches qui découlent des échéances : releases d'allotements, paiements fournisseurs, contrats qui expirent, visites à refaire, parts de groupe non réglées. Chaque rappel n'est créé qu'une fois et va au conseiller du dossier (ou à la personne qui suit le fournisseur).",
      inputSchema: S({ jours: int("Horizon en jours (30 par défaut)") }),
      run: async (a: any) => {
        const G = await loadG(), trips = await X.loadTrips(), D = GC.deadlines(G, trips, { days: a.jours ?? 30 }), made: string[] = [];
        for (const d of D) {
          const tr = d.tripId ? trips.find((t: any) => t.id === d.tripId) : null;
          const k = d.supplierId ? G.contracts.filter((x: any) => x.supplierId === d.supplierId).sort((x: any, y: any) => ((x.signedOn || "") < (y.signedOn || "") ? 1 : -1))[0] : null;
          const as = tr?.advisor ?? k?.by ?? (me().who !== "claude" ? me().who : "sophie");
          if (await addTask({ title: d.title, notes: d.detail, assignee: as, tripId: d.tripId ?? null, supplierId: d.supplierId ?? null, due: d.date, priority: d.late || d.kind === "release" ? "haute" : "normale", kind: "auto", autoKey: d.key })) made.push(`${fd(d.date)} · ${d.title} → ${await memberName(as)}`);
        }
        if (made.length) await glog(`Claude a généré ${made.length} rappel(s) d'échéance`);
        return { crees: made, deja_existants: D.length - made.length };
      },
    },
    {
      name: "export_comptable", title: "Export comptable (TVA sur la marge)", annotations: RO,
      description: "Export comptable des dossiers signés d'une période (par date de départ) : vente TTC, coûts fournisseurs, marge, TVA sur la marge (régime des agences de voyages : marge × 20/120 pour l'UE, exonérée hors UE), encaissements et paiements. Donne les totaux et les liens de téléchargement CSV (tableau de bord, ou écritures 411/706/44571/604/401) pour l'expert-comptable.",
      inputSchema: S({ du: str("AAAA-MM-JJ"), au: str("AAAA-MM-JJ") }, ["du", "au"]),
      run: async (a: any) => {
        dateArg(a.du, "du"); dateArg(a.au, "au");
        const G = await loadG(), trips = await X.loadTrips(), clients = (await sql`select id, first, last from age_clients`).map((c: any) => ({ id: c.id, first: c.first, last: c.last }));
        const rows = GC.exportRows(trips, clients, G, { from: a.du, to: a.au }), sum = (k: string) => r2(rows.reduce((s: number, r: any) => s + r[k], 0));
        const key = X.cfg().site_key, base = X.apiBase(), link = (f: string) => (key ? `${base}/api/export?key=${encodeURIComponent(key)}&du=${a.du}&au=${a.au}&format=${f}` : undefined);
        return { periode: `${fd(a.du)} → ${fd(a.au)}`, dossiers: rows.length, vente_ttc: eur(sum("vente")), couts: eur(sum("couts")), marge_brute: eur(sum("marge")), tva_sur_marge: eur(sum("tva")), marge_ht: eur(sum("marge_ht")), a_verifier: rows.filter((r: any) => r.couts_estimes).map((r: any) => `${r.ref} : coûts à confirmer`), lignes: rows.map((r: any) => `${r.ref} · ${r.client} · ${r.zone} · vente ${eur(r.vente)} · coûts ${eur(r.couts)} · marge ${eur(r.marge)} · TVA ${eur(r.tva)}`), telecharger_csv: link("csv"), telecharger_ecritures: link("ecritures") };
      },
    },
  ];

  async function groupOut(t: any) {
    const G = await loadG(), M = G.members.filter((m: any) => m.tripId === t.id);
    const paid = (m: any) => r2(G.gpays.filter((p: any) => p.memberId === m.id).reduce((s: number, p: any) => s + p.amount, 0));
    const tot = X.totalOf(X.linesOf(t)), parts = r2(M.reduce((s: number, m: any) => s + m.share, 0)), enc = r2(M.reduce((s: number, m: any) => s + paid(m), 0));
    return { voyage: t.id, hotel: t.hotel, participants: M.length, total_voyage: eur(tot), somme_des_parts: eur(parts), ecart: Math.abs(parts - tot) > 1 ? `Les parts (${eur(parts)}) ne couvrent pas le total (${eur(tot)}) : participants_groupe avec repartir=true` : undefined, encaisse: eur(enc), reste: eur(parts - enc), liste: M.map((m: any) => `${m.name}${m.golfer ? "" : " (non-golfeur)"}${m.room ? ` · ${m.room}` : ""}${m.idx ? ` · index ${m.idx}` : ""} · part ${eur(m.share)} · payé ${eur(paid(m))} · reste ${eur(m.share - paid(m))} [${m.id}]`) };
  }

  // ---------- démonstration ----------
  // ---------- demandes de réservation aux fournisseurs ----------
  const BST = ["a_envoyer", "envoyee", "option", "confirmee", "refusee", "annulee"];
  const bTxt = (G: any, b: any) => `${b.id} · ${b.tripId} · ${supName(G, b.supplierId)} · ${(GC.BSTATUS as any)[b.status] ?? b.status}${b.confRef ? ` n° ${b.confRef}` : ""}${b.optionUntil && b.status === "option" ? ` jusqu'au ${fd(b.optionUntil)}` : ""}${b.sentAt ? ` · envoyée le ${fd(b.sentAt)}` : ""}${b.status === "envoyee" && b.remindOn ? ` · relance le ${fd(b.remindOn)}` : ""}`;
  async function findBooking(a: any, G: any) {
    if (a.demande) { const b = G.bookings.find((x: any) => x.id === a.demande); if (!b) throw new Error(`Demande « ${a.demande} » introuvable. Voir reservations_fournisseurs.`); return b; }
    if (!a.voyage) throw new Error("Donnez la demande (identifiant) ou le voyage et le fournisseur.");
    const t = await X.findTrip(a.voyage);
    let L = G.bookings.filter((x: any) => x.tripId === t.id && !["annulee"].includes(x.status));
    if (a.fournisseur) { const s = await findSupplier(a.fournisseur, G); L = L.filter((x: any) => x.supplierId === s.id); }
    if (L.length === 1) return L[0];
    if (!L.length) throw new Error(`Aucune demande de réservation pour ${t.id}${a.fournisseur ? ` chez ${a.fournisseur}` : ""}. Voir demander_reservation.`);
    throw new Error(`Plusieurs demandes pour ${t.id} : ${L.map((b: any) => bTxt(G, b)).join(" ; ")}. Précisez la demande.`);
  }
  const plusDays = (n: number) => GC.iso(GC.addDays(new Date(), n));
  tools.push(
    {
      name: "demander_reservation", title: "Préparer la demande de réservation à l'hôtel, au golf ou au transfériste", annotations: RW,
      description: "Prépare le mail de demande de réservation d'un dossier pour un fournisseur (hôtel par défaut : celui du voyage ; ou un golf pour les départs, ou un transfériste) : dates, chambres, voyageurs, noms (participants s'il s'agit d'un groupe), départs de golf, demandes particulières, dans la langue du contact (français ou anglais). La demande est enregistrée « à envoyer » avec le destinataire, l'objet et le texte. Pour l'envoyer : utilise le connecteur Outlook ou Gmail de l'agence avec exactement ce destinataire, cet objet et ce texte (après accord du membre de l'équipe), puis appelle suivi_reservation avec statut=envoyee. envoyee=true enregistre directement que le mail est parti (envoi fait par ailleurs).",
      inputSchema: S({ voyage: TR, fournisseur: str("Hôtel, golf ou transfériste (par défaut : l'hôtel du voyage)"), contact: str("Nom du contact du fournisseur (par défaut : le contact principal)"), langue: str("fr ou en (par défaut selon le pays et le contact)", { enum: ["fr", "en"] }), chambres: int("Nombre de chambres (calculé sinon)"), demandes: str("Demandes particulières (vue, lits séparés, arrivée tardive, voiturettes, régime…), écrites dans la langue du mail"), envoyee: bool("true si le mail est déjà parti") }, ["voyage"]),
      run: async (a: any) => {
        const t = await X.findTrip(a.voyage), G = await loadG();
        const sup = a.fournisseur ? await findSupplier(a.fournisseur, G) : GC.supplierForHotel(G.suppliers, t.hotel, t.offerId);
        if (!sup) throw new Error(`Aucune fiche fournisseur pour l'hôtel « ${t.hotel} ». Créez-la avec enregistrer_contrat ou modifier_fournisseur, ou précisez le fournisseur.`);
        const C = G.contacts.filter((c: any) => c.supplierId === sup.id);
        const contact = a.contact ? C.find((c: any) => nrm(c.name).includes(nrm(a.contact))) : C.find((c: any) => c.main && c.email) ?? C.find((c: any) => c.email) ?? C[0];
        if (a.contact && !contact) throw new Error(`Contact « ${a.contact} » inconnu chez ${sup.name} : ${C.map((c: any) => c.name).join(", ") || "aucun contact"} (contacts_fournisseur pour en ajouter).`);
        const cl = (await sql`select first, last from age_clients where id = ${t.clientId}`)[0];
        const T = await X.team(), w = who(), m = T.find((x: any) => x.id === w);
        const M = G.members.filter((x: any) => x.tripId === t.id);
        const mail = GC.bookingMail({ trip: t, client: cl, sup, contact, lang: a.langue, rooms: a.chambres, requests: a.demandes, members: M, sender: { name: m?.n ?? "A Golfing Experience", email: m?.email ?? "" } });
        const to = contact?.email || sup.contact?.email || "";
        const sent = !!a.envoyee;
        const b = { id: rid("b"), tripId: t.id, supplierId: sup.id, contactId: contact?.id ?? null, status: sent ? "envoyee" : "a_envoyer", lang: mail.lang, emailTo: to, subject: mail.subject, body: mail.body, details: mail.details, sentAt: sent ? new Date().toISOString() : null, remindOn: sent ? plusDays(2) : null, who: w };
        await sql`insert into age_supplier_bookings ${sql(row("age_supplier_bookings", b, sql))}`;
        await glog(`Claude a ${sent ? "envoyé" : "préparé"} la demande de réservation ${t.id} pour ${sup.name}`, t.id);
        return { demande: b.id, statut: (GC.BSTATUS as any)[b.status], fournisseur: sup.name, a: to || "(pas d'adresse : ajoutez-la avec contacts_fournisseur)", contact: contact ? `${contact.name}${contact.role ? `, ${contact.role}` : ""}` : null, objet: mail.subject, message: mail.body, details: mail.details, a_faire: sent ? "Relance prévue dans 2 jours sans réponse. Quand l'hôtel répond : suivi_reservation (confirmee avec le numéro, option avec la date limite, ou refusee)." : "Montre ce mail au membre de l'équipe ; après son accord, envoie-le avec le connecteur Outlook ou Gmail (même destinataire, objet et texte), puis suivi_reservation avec statut=envoyee." };
      },
    },
    {
      name: "suivi_reservation", title: "Mettre à jour une demande de réservation (envoyée, option, confirmée…)", annotations: RW,
      description: "Enregistre l'étape d'une demande de réservation fournisseur : envoyee (le mail est parti : relance prévue à 2 jours), option (l'hôtel pose une option : donner option_jusqu_au), confirmee (donner le numéro de confirmation de l'hôtel : les coûts estimés de ce fournisseur pour le dossier passent en confirmés), refusee ou annulee. Repérer la demande par son identifiant, ou par voyage + fournisseur. reponse = résumé de la réponse de l'hôtel (mail lu dans Outlook ou Gmail).",
      inputSchema: S({ demande: str("Identifiant de la demande (b…)"), voyage: TR, fournisseur: FOURN, statut: str("Nouvelle étape", { enum: BST.slice(1) }), numero_confirmation: str("Numéro de confirmation de l'hôtel"), option_jusqu_au: str("Date limite de l'option (AAAA-MM-JJ)"), reponse: str("Résumé de la réponse du fournisseur"), relancer_le: str("Date de relance (AAAA-MM-JJ)") }, ["statut"]),
      run: async (a: any) => {
        const G = await loadG(), b = await findBooking(a, G), st = a.statut;
        const now = new Date().toISOString();
        const upd: any = { status: st, updated_at: now };
        if (st === "envoyee") { upd.sent_at = b.sentAt ? new Date(b.sentAt) : now; upd.remind_on = optDate(a.relancer_le, "relancer_le") ?? plusDays(2); }
        if (["option", "confirmee", "refusee"].includes(st)) { upd.answered_at = now; upd.remind_on = null; }
        if (st === "option") { const d = optDate(a.option_jusqu_au, "option_jusqu_au"); if (!d) throw new Error("Pour une option, donnez option_jusqu_au (date limite de l'hôtel)."); upd.option_until = d; }
        if (st === "confirmee") { if (!a.numero_confirmation && !b.confRef) throw new Error("Donnez le numéro de confirmation de l'hôtel (numero_confirmation)."); upd.conf_ref = a.numero_confirmation ?? b.confRef; }
        if (a.reponse) upd.answer = a.reponse;
        await sql`update age_supplier_bookings set ${sql(upd)} where id = ${b.id}`;
        let couts = 0;
        if (st === "confirmee") couts = (await sql`update age_trip_costs set estimated = false, ref = coalesce(ref, ${upd.conf_ref}) where trip_id = ${b.tripId} and supplier_id = ${b.supplierId} and estimated returning id`).length;
        if (st !== "envoyee") await sql`update age_tasks set status = 'fait', done_at = now(), done_by = ${who()} where auto_key like ${"resa:" + b.id + ":%"} and status <> 'fait'`;
        const sn = supName(G, b.supplierId);
        if (st === "option") await addTask({ title: `Option ${sn} (${b.tripId}) : confirmer ou libérer`, notes: a.reponse ?? null, assignee: b.who, tripId: b.tripId, supplierId: b.supplierId, due: GC.iso(GC.addDays(GC.parse(upd.option_until), -2)), priority: "haute", kind: "auto", autoKey: `option:${b.id}:${upd.option_until}` });
        await sql`insert into age_supplier_events ${sql(row("age_supplier_events", { id: rid("ev"), supplierId: b.supplierId, contactId: b.contactId, kind: "email", at: today(), who: who(), title: `Réservation ${b.tripId} : ${(GC.BSTATUS as any)[st].toLowerCase()}${upd.conf_ref ? ` (n° ${upd.conf_ref})` : ""}`, body: a.reponse ?? null, photos: [] }, sql))}`;
        await glog(`Claude a noté la réservation ${b.tripId} chez ${sn} : ${(GC.BSTATUS as any)[st].toLowerCase()}${upd.conf_ref ? ` n° ${upd.conf_ref}` : ""}`, b.tripId);
        const G2 = await loadG();
        return { demande: bTxt(G2, G2.bookings.find((x: any) => x.id === b.id)), couts_confirmes: couts || undefined };
      },
    },
    {
      name: "reservations_fournisseurs", title: "Suivi des demandes de réservation aux hôtels et golfs", annotations: RO,
      description: "Liste les demandes de réservation envoyées aux fournisseurs, par dossier ou par statut, avec celles à relancer (envoyées sans réponse) et les options qui expirent. Pour une relance, donne le texte prêt à envoyer (à envoyer avec Outlook ou Gmail, puis suivi_reservation avec statut=envoyee et relancer_le). texte=true renvoie le mail complet de chaque demande.",
      inputSchema: S({ voyage: TR, fournisseur: FOURN, statut: str("Filtrer par statut", { enum: BST }), texte: bool("Renvoyer le texte complet des mails") }),
      run: async (a: any) => {
        const G = await loadG();
        let L = G.bookings.slice().sort((x: any, y: any) => (x.createdAt < y.createdAt ? 1 : -1));
        if (a.voyage) { const t = await X.findTrip(a.voyage); L = L.filter((b: any) => b.tripId === t.id); }
        if (a.fournisseur) { const s = await findSupplier(a.fournisseur, G); L = L.filter((b: any) => b.supplierId === s.id); }
        if (a.statut) L = L.filter((b: any) => b.status === a.statut);
        const A = GC.bookingAlerts(G).filter((x: any) => L.includes(x.b));
        const reminder = (b: any) => b.lang === "fr" ? `Bonjour,\n\nNous revenons vers vous au sujet de notre demande de réservation ${b.tripId} envoyée le ${fd(b.sentAt)} (objet : « ${b.subject} »). Pourriez-vous nous confirmer la disponibilité et votre numéro de confirmation ?\n\nMerci d'avance,\nA Golfing Experience` : `Dear colleague,\n\nFollowing up on our booking request ${b.tripId} sent on ${new Date(b.sentAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} (subject: "${b.subject}"). Could you please confirm availability and your confirmation number?\n\nMany thanks,\nA Golfing Experience`;
        return {
          demandes: L.map((b: any) => (a.texte ? { resume: bTxt(G, b), a: b.emailTo, objet: b.subject, message: b.body, reponse: b.answer ?? undefined } : bTxt(G, b))),
          a_envoyer: L.filter((b: any) => b.status === "a_envoyer").map((b: any) => ({ demande: b.id, a: b.emailTo, objet: b.subject })),
          a_relancer: A.filter((x: any) => x.kind === "relance").map((x: any) => ({ demande: x.b.id, a: x.b.emailTo, objet: `${x.b.lang === "fr" ? "Relance" : "Follow-up"} : ${x.b.subject}`, message: reminder(x.b) })),
          options_qui_expirent: A.filter((x: any) => x.kind === "option").map((x: any) => `${bTxt(G, x.b)} : confirmer (suivi_reservation statut=confirmee) ou libérer (annulee)`),
        };
      },
    },
    {
      name: "tarifs_a_mettre_a_jour", title: "Fournisseurs dont il faut récupérer les nouveaux tarifs", annotations: RO,
      description: "Liste les fournisseurs dont le contrat expire bientôt, est expiré ou absent, avec l'adresse des contacts et les mots-clés à chercher dans la messagerie (Outlook, Gmail) ou dans SharePoint / OneDrive pour retrouver la nouvelle grille tarifaire. Ensuite : lis le mail ou le fichier (PDF, Excel, Word), puis enregistrer_contrat (source email ou sharepoint, source_ref = objet du mail ou chemin du fichier).",
      inputSchema: S({ jours: int("Horizon en jours (90 par défaut)") }),
      run: async (a: any) => {
        const G = await loadG(), lim = plusDays(a.jours ?? 90), now = today();
        return G.suppliers.map((s: any) => {
          const K = G.contracts.filter((k: any) => k.supplierId === s.id && k.status === "actif").sort((x: any, y: any) => ((x.to || "") < (y.to || "") ? 1 : -1))[0];
          const why = !K ? "aucun contrat actif" : K.to && K.to < now ? `contrat expiré le ${fd(K.to)}` : K.to && K.to <= lim ? `contrat ${K.season} valable jusqu'au ${fd(K.to)}` : null;
          if (!why) return null;
          const C = G.contacts.filter((c: any) => c.supplierId === s.id && c.email);
          return { fournisseur: s.name, raison: why, contacts: C.map((c: any) => `${c.name} <${c.email}>`), chercher: [s.name, ...C.map((c: any) => c.email), "tarifs", "rates", "contrat", "contract", String(new Date().getFullYear() + 1)].filter(Boolean) };
        }).filter(Boolean);
      },
    },
  );

  async function reseed(trips: any[]) {
    await ensure();
    const G: any = GC.gestionSeed(trips);
    await sql.begin(async (tx: any) => {
      for (const t of ["age_supplier_bookings", "age_supplier_events", "age_supplier_contacts", "age_tasks", "age_group_payments", "age_group_members", "age_supplier_payments", "age_trip_costs", "age_price_history", "age_allotments", "age_rates", "age_contracts", "age_suppliers"]) await tx`delete from ${tx(t)}`;
      const ins = async (t: string, L: any[], f: (o: any) => any = (o) => o) => { for (const o of L) await tx`insert into ${tx(t)} ${tx(row(t, f(o), tx))}`; };
      await ins("age_suppliers", G.suppliers);
      await ins("age_contracts", G.contracts);
      await ins("age_rates", G.rates, (o) => ({ ...o, id: undefined }));
      await ins("age_allotments", G.allotments, (o) => ({ ...o, id: crypto.randomUUID() }));
      for (const h of G.history) await tx`insert into age_price_history ${tx({ supplier_id: h.supplierId, contract_id: h.contractId, product: h.product, period: h.period, old_net: h.oldNet, new_net: h.newNet, currency: h.currency, who: h.who, at: h.at })}`;
      await ins("age_trip_costs", G.costs);
      await ins("age_supplier_payments", G.spays);
      await ins("age_group_members", G.members);
      await ins("age_group_payments", G.gpays);
      await ins("age_tasks", G.tasks);
      await ins("age_supplier_contacts", G.contacts);
      await ins("age_supplier_events", G.events);
      await ins("age_supplier_bookings", G.bookings || []);
    });
  }

  // ---------- API du Studio ----------
  async function exportFile(u: URL) {
    const du = dateArg(u.searchParams.get("du"), "du"), au = dateArg(u.searchParams.get("au"), "au"), f = u.searchParams.get("format") ?? "csv";
    const G = await loadG(), trips = await X.loadTrips(), clients = (await sql`select id, first, last from age_clients`).map((c: any) => ({ id: c.id, first: c.first, last: c.last }));
    const rows = GC.exportRows(trips, clients, G, { from: du, to: au });
    return { name: `agolfing-${f === "ecritures" ? "ecritures" : "export"}-${du}-${au}.csv`, body: f === "ecritures" ? GC.toJournal(rows) : GC.toCSV(rows) };
  }
  async function runTool(name: string, args: any, ctx: { who: string | null; n: string }, v = "studio") {
    const t = tools.find((x) => x.name === name);
    if (!t) throw new Error(`Outil inconnu : ${name}`);
    return await X.actor.run(ctx, () => via.run(v, () => t.run(args ?? {})));
  }

  return { tools, loadG, reseed, exportFile, runTool };
}

export const GESTION_INSTRUCTIONS = `
Gestion (fournisseurs, marges, groupes, tâches, comptabilité) :
- Contrat ou grille tarifaire reçu (PDF, mail, page web) : lis tout le document, puis enregistrer_contrat avec chaque tarif net par période, les allotements et les conditions. Montre les variations de prix et la proposition de prix des offres, puis prix_offres avec appliquer=true seulement après accord.
- CRM fournisseurs : voir_fournisseur (fiche complète), contacts_fournisseur (personnes à joindre), noter_echange (appel, visite, séjour test, avec note et prochaine visite).
- Marge : marge et couts_dossier (estimer=true calcule les coûts depuis les contrats) ; paiements dus aux fournisseurs : paiements_fournisseurs puis payer_fournisseur.
- Groupes : participants_groupe, voir_groupe, paiement_participant, relancer_participants.
- Tâches : creer_tache, lister_taches, modifier_tache ; generer_rappels crée les rappels d'échéances. tableau_gestion résume tout.
- Réservations fournisseurs : demander_reservation prépare le mail à l'hôtel, au golf ou au transfériste (dates, chambres, noms, départs) ; montre-le, envoie-le avec le connecteur Outlook ou Gmail de l'agence après accord, puis suivi_reservation (envoyee, puis option, confirmee avec le numéro de l'hôtel, ou refusee). reservations_fournisseurs liste ce qui est à envoyer, à relancer (texte de relance prêt) et les options qui expirent. Quand une réponse d'hôtel arrive dans la messagerie, lis-la et enregistre-la avec suivi_reservation.
- Prix et offres reçus par mail ou sur SharePoint : tarifs_a_mettre_a_jour dit quels fournisseurs relancer et quoi chercher ; cherche le mail (Outlook, Gmail) ou le fichier (SharePoint, OneDrive : PDF, Excel, Word), lis-le en entier, puis enregistrer_contrat avec source=email ou sharepoint et source_ref (objet du mail ou chemin du fichier). Une offre spéciale d'un hôtel (« 7 = 6 », early booking) va dans conditions du contrat et peut devenir une offre du site avec publier_offre, après accord.
- Comptabilité : export_comptable (TVA sur la marge) et donne les liens de téléchargement.`;

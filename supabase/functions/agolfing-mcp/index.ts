// A Golfing Experience — serveur MCP (pour Claude) + API du site, sur une seule fonction edge Supabase.
//   POST /agolfing-mcp/mcp?key=…        protocole MCP (Streamable HTTP, réponses JSON)
//   GET  /agolfing-mcp/api/state?key=…  état complet, dans la forme de assets/store.js
//   POST /agolfing-mcp/api/sync?key=…   écritures du site et de l'admin
//   POST /agolfing-mcp/api/login?key=…  connexion d'un client
import postgres from "npm:postgres@3.4.5";
import { AsyncLocalStorage } from "node:async_hooks";
import * as core from "./core.js";
import { makeGestion, GESTION_INSTRUCTIONS } from "./gestion.ts";
import { makeSite } from "./site.ts";
import { makeBlog, BLOG_INSTRUCTIONS } from "./blog.ts";
import { makeMars, MARS_INSTRUCTIONS } from "./mars.ts";
const { DEST, TEAM, STATUS, SL, OPTS, quote, buildDays, seed, iso, parse, addDays, today, eur, fmtD } = core as any;

const sql: any = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 3, idle_timeout: 20 });
// Clés d'accès et réglages : table age_config (pas de secret dans le code)
let MCP_KEY = "", SITE_KEY = "", SITE_URL = "", RT: any = null, CFG: Record<string, string> = {}, cfgAt = 0;
async function loadConfig() {
  if (Date.now() - cfgAt < 60_000) return;
  const rows = await sql`select key, value from age_config`;
  const c = Object.fromEntries(rows.map((r: any) => [r.key, r.value]));
  CFG = c; MCP_KEY = c.mcp_key ?? ""; SITE_KEY = c.site_key ?? ""; SITE_URL = c.site_url ?? "";
  RT = c.rt_ws && c.rt_anon ? { ws: c.rt_ws, anon: c.rt_anon } : null; cfgAt = Date.now();
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-session-id, mcp-protocol-version, x-age-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "mcp-session-id",
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...CORS, ...extra } });

const num = (v: unknown) => (v === null || v === undefined ? v : Number(v));
const ADV = (id: string) => TEAM.find((t: any) => t.id === id)?.n ?? id;
const DN = (d: string) => DEST[d]?.n ?? d;
if (SL && !SL.annule) SL.annule = "Annulé";
const nrm = (x: unknown) => String(x ?? "").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[’']/g, " ").replace(/\s+/g, " ").trim();
const need = (v: unknown, what: string) => { if (v === undefined || v === null || String(v).trim() === "") throw new Error(`Il manque ${what}.`); return String(v); };
// destination : code (algarve), nom (« Île Maurice ») ou lieu approchant
function destOf(x: unknown) {
  const q = nrm(x);
  if (!q) return undefined;
  if (DEST[q]) return q;
  const k = Object.keys(DEST).find((k) => nrm(k) === q || nrm(DEST[k].n) === q) ?? Object.keys(DEST).find((k) => nrm(DEST[k].n).includes(q) || q.includes(nrm(DEST[k].n)));
  if (!k) throw new Error(`Destination « ${x} » inconnue. Destinations : ${Object.keys(DEST).map((k) => `${k} (${DEST[k].n})`).join(", ")}.`);
  return k;
}
// date AAAA-MM-JJ stricte
function dateArg(x: unknown, what = "la date") {
  const v = String(x ?? "").trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (!m || !d || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) throw new Error(`${what} doit être au format AAAA-MM-JJ (reçu « ${v} »).`);
  return v;
}
async function findOffer(q: unknown) {
  const v = need(q, "l'offre (identifiant ou nom de l'hôtel)");
  const all = await sql`select * from age_offers order by id`;
  const byId = all.find((o: any) => o.id === v || nrm(o.id) === nrm(v));
  if (byId) return byId;
  const n = nrm(v);
  const exact = all.filter((o: any) => nrm(o.name) === n);
  if (exact.length === 1) return exact[0];
  const part = all.filter((o: any) => nrm(o.name).includes(n) || n.includes(nrm(o.name)));
  if (part.length === 1) return part[0];
  if (part.length > 1) throw new Error(`Plusieurs offres correspondent à « ${v} » : ${part.map((o: any) => `${o.name} (${o.id})`).join(", ")}. Précisez.`);
  throw new Error(`Offre « ${v} » introuvable. Voir lister_offres.`);
}
const DEST_HELP = () => Object.keys(DEST).join(", ");

async function hash(clientId: string, pw: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`age:${clientId}:${pw}`));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// ---------- qui agit ----------
// Chaque membre de l'équipe a sa propre adresse de connecteur (age_team.mcp_key) : ses actions
// via Claude sont signées à son nom dans le journal. L'adresse générale signe « Équipe ».
const actor = new AsyncLocalStorage<{ who: string | null; n: string }>();
const me = () => actor.getStore() ?? { who: "claude", n: "Claude" };
let TEAMS: any[] = [], teamAt = 0;
async function team() {
  if (Date.now() - teamAt > 60_000) { TEAMS = await sql`select * from age_team order by pos`; teamAt = Date.now(); }
  return TEAMS;
}

// ---------- lecture ----------
function tripFromRow(r: any, lines: any[], pays: any[], msgs: any[]) {
  const t: any = {
    ...(r.extra || {}),
    id: r.id, clientId: r.client_id, dest: r.dest, hotel: r.hotel, img: r.img, offerId: r.offer_id,
    start: iso(new Date(r.start)), nights: r.nights, tours: r.tours, std: r.std, pax: r.pax, room: r.room, board: r.board,
    basePP: num(r.base_pp), opts: r.opts, days: r.days, total: num(r.total), status: r.status, advisor: r.advisor,
    created: new Date(r.created).toISOString(), signed: r.signed, callback: r.callback, notes: r.notes ?? undefined,
    payments: pays.map((p) => ({ id: p.id, kind: p.kind, amount: num(p.amount), at: new Date(p.at).toISOString(), method: p.method })),
    messages: msgs.map((m) => ({ from: m.from, who: m.who ?? undefined, text: m.text, at: new Date(m.at).toISOString() })),
  };
  if (lines.length) t.invoiceLines = lines.map((l) => [l.label, l.detail, num(l.qty), num(l.unit)]);
  return t;
}

async function loadTrips(where = sql`true`) {
  const rows = await sql`select * from age_trips where ${where} order by start`;
  if (!rows.length) return [];
  const ids = rows.map((r: any) => r.id);
  const [lines, pays, msgs] = await Promise.all([
    sql`select * from age_trip_lines where trip_id in ${sql(ids)} order by pos`,
    sql`select * from age_payments where trip_id in ${sql(ids)} order by at`,
    sql`select * from age_messages where trip_id in ${sql(ids)} order by at`,
  ]);
  return rows.map((r: any) => tripFromRow(r, lines.filter((l: any) => l.trip_id === r.id), pays.filter((p: any) => p.trip_id === r.id), msgs.filter((m: any) => m.trip_id === r.id)));
}
const loadTrip = async (id: string) => (await loadTrips(sql`id = ${id}`))[0];

const clientOut = (c: any) => ({ ...(c.extra || {}), id: c.id, first: c.first, last: c.last, email: c.email, phone: c.phone, city: c.city, idx: c.idx, since: new Date(c.since).toISOString(), ...(c.is_group ? { group: 1 } : {}), confirmed: c.extra?.confirmedAt ?? c.confirmed });

const d10 = (d: any) => (d ? iso(new Date(d)) : null);
const offerOut = (o: any) => ({ ...(o.extra || {}), id: o.id, name: o.name, place: o.place, dest: o.dest, price: num(o.price), nights: o.nights, golf: o.golf, board: o.board, img: o.img, cat: o.cat, tag: o.tag, until: d10(o.until), published: o.published, url: o.url ?? undefined, description: o.description ?? undefined, from: d10(o.valid_from) ?? undefined, to: d10(o.valid_to) ?? undefined, inclus: o.inclus ?? undefined });
const OFFER_KNOWN = ["id", "name", "place", "dest", "price", "nights", "golf", "board", "img", "cat", "tag", "until", "published", "url", "description", "from", "to", "inclus"];
const offerRow = (o: any) => ({ id: o.id, name: o.name, place: o.place ?? null, dest: o.dest, price: o.price, nights: o.nights ?? 7, golf: o.golf ?? null, board: o.board ?? null, img: o.img ?? null, cat: o.cat ?? null, tag: o.tag ?? null, until: o.until || null, published: o.published !== false, url: o.url || null, description: o.description || null, valid_from: o.from || null, valid_to: o.to || null, inclus: o.inclus || null, extra: sql.json(Object.fromEntries(Object.entries(o).filter(([k]) => !OFFER_KNOWN.includes(k)))) });

// table des textes du site (migration 007), créée au besoin par la fonction elle-même
let contentReady: Promise<unknown> | null = null;
const ensureContent = () => (contentReady ??= sql.unsafe(`
  create table if not exists age_content (key text primary key, value jsonb not null, who text, updated_at timestamptz not null default now());
  alter table age_content enable row level security;
  revoke all on age_content from anon, authenticated;
  do $$ begin
    if not exists (select 1 from pg_trigger where tgname = 'age_t_notify' and tgrelid = 'age_content'::regclass) then
      create trigger age_t_notify after insert or update or delete on age_content for each statement execute function age_notify();
    end if;
  end $$;`).catch((e: any) => { contentReady = null; throw e; }));
async function loadState() {
  await ensureContent().catch(() => {});
  const [offers, clients, trips, emails, activity, seqr, content] = await Promise.all([
    sql`select * from age_offers order by id`,
    sql`select * from age_clients order by since`,
    loadTrips(),
    sql`select * from age_emails order by at desc limit 200`,
    sql`select * from age_activity order by at desc limit 80`,
    sql`select coalesce(max((regexp_match(id, '(\\d+)$'))[1]::int), 157) as n from age_trips`,
    sql`select key, value from age_content`.catch(() => []),
  ]);
  return {
    v: 2, live: true,
    offers: offers.map(offerOut),
    team: (await team()).map((t: any) => ({ id: t.id, n: t.n, r: t.r, c: t.c })),
    clients: clients.map(clientOut),
    trips,
    emails: emails.map((e: any) => ({ id: e.id, tripId: e.trip_id ?? undefined, clientId: e.client_id, kind: e.kind, at: new Date(e.at).toISOString() })),
    activity: activity.map((a: any) => ({ at: new Date(a.at).toISOString(), text: a.text, k: a.k, tripId: a.trip_id ?? undefined, who: a.who ?? undefined, via: a.via ?? undefined })),
    seq: seqr[0].n, claude: true, realtime: RT,
    content: Object.fromEntries(content.map((r: any) => [r.key, r.value])),
    ...(await SITE.loadSite()),
  };
}

// ---------- calculs ----------
const linesOf = (t: any) => t.invoiceLines ?? quote(t).lines;
const totalOf = (lines: any[]) => Math.round(lines.reduce((s, l) => s + Number(l[2]) * Number(l[3]), 0));
const paidOf = (t: any) => t.payments.reduce((s: number, p: any) => s + p.amount, 0);
const PAY_DEF = { depositPct: 30, depositAmt: null as number | null, depositDue: null as string | null, balanceDays: 30, methods: ["virement", "lien"], link: null as any, note: "" };
const dueOf = (t: any) => iso(addDays(parse(t.start), -(t.pay && t.pay.balanceDays != null ? +t.pay.balanceDays || 0 : 30)));
// Échéancier identique à AGE.payPlan du site (trip.pay facultatif : sinon 30 % et solde 30 jours avant)
function payPlan(t: any) {
  const p = { ...PAY_DEF, ...(t.pay || {}) }, tot = totalOf(linesOf(t)), dep = t.payments.find((x: any) => x.kind === "acompte");
  const fixed = p.depositAmt != null && +p.depositAmt > 0;
  const deposit = dep ? dep.amount : fixed ? Math.min(tot, Math.round(+p.depositAmt)) : Math.round(tot * (+p.depositPct || 0) / 100);
  const pct = tot ? Math.round(deposit / tot * 100) : +p.depositPct || 0;
  const paid = paidOf(t);
  return { custom: !!t.pay, pct, deposit, balance: Math.max(0, tot - deposit), depositDue: p.depositDue || null, balanceDue: dueOf(t), balanceDays: +p.balanceDays || 0, methods: p.methods || [], link: p.link || null, note: p.note || "", paid, rest: Math.max(0, tot - paid), total: tot };
}
// un voyage soldé dont le total augmente redevient « acompte réglé » (il réapparaît dans les soldes à relancer)
// Statut après un changement de total : soldé dès que tout est réglé (trop-perçu compris, jamais de retour en arrière
// quand le total baisse) ; un voyage soldé dont le total augmente redevient « acompte » (ou « signé » sans paiement).
function statusAfter(t: any) {
  if (!["signe", "acompte", "solde"].includes(t.status)) return t.status;
  const tot = totalOf(linesOf(t)), paid = paidOf(t);
  if (paid > 0 && paid >= tot) return "solde";
  if (t.status === "solde") return paid > 0 ? "acompte" : "signe";
  return t.status;
}
// Reste à régler jamais négatif : un trop-perçu est affiché à part (à rembourser ou en avoir).
const resteOut = (total: number, paid: number) => ({
  reste_a_regler: eur(Math.max(0, total - paid)),
  trop_percu: paid > total ? `${eur(paid - total)} à rembourser au client (ou avoir sur un prochain voyage)` : undefined,
});
const METHODS: Record<string, string> = { virement: "Virement", lien: "Lien de paiement", cb: "Carte bancaire" };
const payOut = (t: any) => {
  const P = payPlan(t);
  return {
    conditions: P.custom ? "personnalisées" : "standard (30 %, solde 30 jours avant le départ)",
    acompte: `${eur(P.deposit)} (${P.pct} %) ${P.depositDue ? `au plus tard le ${fmtD(P.depositDue)}` : "à la signature"}`,
    solde: `${eur(P.balance)} au plus tard le ${fmtD(P.balanceDue)} (${P.balanceDays} jours avant le départ)`,
    moyens: P.methods.map((m: string) => METHODS[m] ?? m), note_client: P.note || undefined,
    dernier_lien: P.link ? `${P.link.kind} de ${eur(P.link.amount)} envoyé le ${fmtD(String(P.link.sentAt).slice(0, 10))} : ${P.link.url} (démonstration, aucun paiement réel)` : undefined,
  };
};
async function patchExtra(table: "age_trips" | "age_clients", id: string, patch: Record<string, unknown>, drop: string[] = []) {
  if (table === "age_trips") await sql`update age_trips set extra = (coalesce(extra, '{}'::jsonb) - ${drop}::text[]) || ${sql.json(patch)} where id = ${id}`;
  else await sql`update age_clients set extra = (coalesce(extra, '{}'::jsonb) - ${drop}::text[]) || ${sql.json(patch)} where id = ${id}`;
}

// ---------- profil de jeu (client.pf), mêmes codes que AGE.PFX du site ----------
const PF0: any = { idx: null, hist: [], club: "", freq: "", style: [], tee: "", cart: null, rent: 0, hand: "droitier", bed: "", floor: "", view: "", diet: [], allergy: "", nong: 0, kids: 0, occ: "", occDate: "", air: "", cls: "", notes: "" };
const PFX: Record<string, [string, string][]> = {
  freq: [["occ", "Quelques fois par an"], ["mois", "Deux à trois fois par mois"], ["semaine", "Chaque semaine"], ["plus", "Plusieurs fois par semaine"]],
  style: [["links", "Links"], ["parc", "Parkland"], ["mer", "Bord de mer"], ["montagne", "Montagne"], ["champ", "Parcours de championnat"], ["court", "Compacts et 9 trous"]],
  tee: [["tot", "Tôt le matin"], ["matin", "En matinée"], ["aprem", "L'après-midi"], ["egal", "Peu importe"]],
  bed: [["double", "Grand lit"], ["twin", "Lits séparés"]],
  floor: [["haut", "Étage élevé"], ["bas", "Plain-pied ou bas"], ["egal", "Indifférent"]],
  view: [["mer", "Vue mer"], ["golf", "Vue golf"], ["jardin", "Vue jardin"], ["egal", "Indifférent"]],
  diet: [["vege", "Végétarien"], ["gluten", "Sans gluten"], ["lactose", "Sans lactose"], ["halal", "Halal"], ["poisson", "Sans poisson ni fruits de mer"]],
  occ: [["anniv", "Anniversaire"], ["mariage", "Anniversaire de mariage"], ["noces", "Voyage de noces"], ["retraite", "Départ à la retraite"], ["amis", "Entre amis"]],
  air: [["LYS", "Lyon"], ["CDG", "Paris-CDG"], ["ORY", "Paris-Orly"], ["GVA", "Genève"], ["MRS", "Marseille"], ["NCE", "Nice"], ["BOD", "Bordeaux"], ["TLS", "Toulouse"], ["NTE", "Nantes"]],
  cls: [["eco", "Économique"], ["premium", "Premium"], ["affaires", "Affaires"]],
  hand: [["droitier", "Droitier"], ["gaucher", "Gaucher"]],
};
const PL = (k: string, v: string) => (PFX[k].find((x) => x[0] === v) || [])[1] || "";
const pfOf = (c: any) => ({ ...PF0, ...(c.extra?.pf || {}) });
function pfOut(p: any) {
  const yn = (v: any) => (v == null ? undefined : v ? "oui" : "non");
  return {
    index: p.idx ?? undefined, evolution_index: p.hist?.length ? p.hist.map((h: any) => `${fmtD(h.d)} : ${h.v}`) : undefined,
    club: p.club || undefined, frequence: PL("freq", p.freq) || undefined, parcours_preferes: p.style.map((x: string) => PL("style", x)),
    departs: PL("tee", p.tee) || undefined, voiturette: yn(p.cart), location_clubs: yn(p.rent), main: PL("hand", p.hand),
    lit: PL("bed", p.bed) || undefined, etage: PL("floor", p.floor) || undefined, vue: PL("view", p.view) || undefined,
    regime: p.dietNone ? "aucun" : p.diet.map((x: string) => PL("diet", x)), allergies: p.allergy || undefined,
    accompagnants_non_golfeurs: p.nong, enfants: p.kids, occasion: p.occ ? `${PL("occ", p.occ)}${p.occDate ? ` le ${fmtD(p.occDate)}` : ""}` : undefined,
    aeroport_depart: p.air ? `${PL("air", p.air)} (${p.air})` : undefined, classe: PL("cls", p.cls) || undefined, notes: p.notes || undefined,
  };
}

function summary(t: any, c?: any) {
  const lines = linesOf(t), total = totalOf(lines), paid = paidOf(t);
  return {
    voyage: t.id, statut: SL[t.status] ?? t.status, client: c ? `${c.first} ${c.last}` : t.clientId,
    destination: DN(t.dest), hotel: t.hotel, depart: fmtD(t.start), retour: fmtD(iso(addDays(parse(t.start), t.nights))),
    nuits: t.nights, parcours: t.tours, golfeurs: t.pax.g, accompagnants: t.pax.n || 0, conseiller: ADV(t.advisor),
    total: eur(total), regle: eur(paid), ...resteOut(total, paid),
    acompte: `${eur(payPlan(t).deposit)} (${payPlan(t).pct} %)`, solde_avant_le: fmtD(dueOf(t)),
    demande_du_client: reqOut(t.req),
  };
}
// Demande de devis envoyée depuis le site (trip.req, cf. A.request dans assets/store.js).
const REQ_OPTS: Record<string, string> = { transfer: "transferts", cart: "voiturettes", flights: "vols", insurance: "assurance annulation", clubs: "location de clubs", dinner: "dîner" };
function reqOut(r: any) {
  if (!r || typeof r !== "object") return undefined;
  const o = r.opts || {};
  return {
    envoyee_le: r.at ? fmtD(String(r.at).slice(0, 10)) : undefined, via: r.via || undefined,
    options_souhaitees: Object.keys(o).filter((k) => o[k]).map((k) => REQ_OPTS[k] ?? k),
    aeroport: r.air || undefined, parcours: r.courses || undefined, heure_de_depart: r.tee || undefined, occasion: r.occ || undefined,
    budget: r.budget || undefined, dates_flexibles: r.flexible ? "oui" : undefined, enfants: r.kids || undefined,
    estimation_affichee: r.est?.total ? `${eur(+r.est.total)} (${eur(+r.est.pp || 0)} par personne)` : undefined,
    message: r.message || undefined,
  };
}

function detail(t: any, c: any, emails: any[] = []) {
  const lines = linesOf(t), total = totalOf(lines);
  return {
    ...summary(t, c),
    client_detail: c && { id: c.id, nom: `${c.first} ${c.last}`, email: c.email, telephone: c.phone, ville: c.city, index: c.idx },
    options: Object.fromEntries(OPTS.map((o: any) => [o[1], !!(t.opts || {})[o[0]]])),
    chambre: t.room === "single" ? "individuelle" : "double ou twin", formule: t.board, standing: t.std === "4" ? "4 étoiles" : "5 étoiles",
    facture: {
      origine: t.invoiceLines ? "lignes modifiées à la main" : "calcul automatique du site",
      lignes: lines.map((l: any, i: number) => ({ n: i + 1, prestation: l[0], detail: l[1], quantite: l[2], prix_unitaire: eur(l[3]), montant: eur(l[2] * l[3]) })),
      total_ttc: eur(total),
    },
    conditions_paiement: payOut(t),
    paiements: t.payments.map((p: any) => ({ type: p.kind, montant: eur(p.amount), le: fmtD(p.at.slice(0, 10)), moyen: p.method })),
    signature: t.signed ? `Signé en ligne le ${fmtD(t.signed.at.slice(0, 10))} par ${t.signed.name}` : "Non signé",
    rappel_demande: t.callback ? `Oui (${t.callback.slot})` : "Non",
    programme: t.days.map((d: any) => `${fmtD(d.d)} : ${d.t}${d.tee ? ` (départ ${d.tee})` : ""}`),
    messages: t.messages.map((m: any) => `${m.from === "client" ? (c ? c.first : "Client") : ADV(m.who || t.advisor)} (${fmtD(m.at.slice(0, 10))}) : ${m.text}`),
    emails_envoyes: emails.filter((e) => e.trip_id === t.id).map((e) => `${e.kind} (${fmtD(iso(new Date(e.at)))})`),
    notes_internes: t.notes || undefined,
    liens: { facture: docUrl(t.id, "facture"), devis: docUrl(t.id, "devis"), carnet: docUrl(t.id, "carnet"), espace_client: SITE_URL ? `${SITE_URL}#espace` : undefined },
  };
}

// Lien vers le document imprimable (devis, facture, carnet) sur le site : modèle dans age_config.doc_url
const docUrl = (id: string, kind: string) => CFG.doc_url ? CFG.doc_url.replace("{id}", encodeURIComponent(id)).replace("{kind}", kind) : undefined;
const whoName = (id: string | null) => (!id ? null : id === "claude" ? "Claude" : id.startsWith("client:") ? "Client" : TEAMS.find((t: any) => t.id === id)?.n ?? id);
const actLine = (r: any) => {
  const n = whoName(r.who);
  const by = n && !String(r.text).startsWith(n) ? `[${n}] ` : "";
  return `${new Date(r.at).toISOString().slice(0, 16).replace("T", " ")} · ${by}${r.text}${r.via === "claude" && r.who !== "claude" ? " (via Claude)" : ""}`;
};

// ---------- écritures ----------
async function log(text: string, tripId: string | null, k = "claude") {
  const a = me();
  await sql`insert into age_activity (trip_id, k, text, who, via, at) values (${tripId}, ${k}, ${a.who === "claude" ? text : text.replace(/\bClaude\b/, a.n)}, ${a.who}, 'claude', date_trunc('milliseconds', now()))`;
}
// qui signe un message à un client : la personne connectée si c'est un membre de l'équipe, sinon le conseiller du voyage
const signer = (t: any, de?: string) => {
  if (de) {
    const id = nrm(de);
    const m = TEAMS.find((x: any) => x.id === id || nrm(x.n) === id) ?? TEAM.find((x: any) => x.id === id || nrm(x.n) === id);
    if (!m) throw new Error(`« ${de} » ne fait pas partie de l'équipe (${TEAMS.map((x: any) => x.n).join(", ")}).`);
    return m.id;
  }
  const w = me().who;
  return w && w !== "claude" && !w.startsWith("client:") ? w : t.advisor;
};
async function mail(tripId: string | null, clientId: string, kind: string) {
  await sql`insert into age_emails (id, trip_id, client_id, kind) values (${"e" + crypto.randomUUID().slice(0, 8)}, ${tripId}, ${clientId}, ${kind})`;
}
// comme AGE.fixIns du site : une ligne « Assurance … N % » suit le total des autres lignes
function fixIns(L: any[]) {
  const isPct = (x: any) => /^Assurance/i.test(String(x[0] || "")) && /\d\s*%/.test(String(x[1] || ""));
  const sum = (a: any[]) => a.reduce((s, l) => s + (+l[2] || 0) * (+l[3] || 0), 0);
  L.forEach((l, i) => {
    if (!isPct(l)) return;
    const m = String(l[1]).match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (!m) return;
    const base = sum(L.filter((x, j) => j !== i && !isPct(x)));
    l[2] = 1; l[3] = Math.max(0, Math.round(base * parseFloat(m[1].replace(",", ".")) / 100));
  });
  return L;
}
async function setLines(tripId: string, lines: any[]) {
  fixIns(lines);
  await sql.begin(async (tx: any) => {
    await tx`delete from age_trip_lines where trip_id = ${tripId}`;
    if (lines.length) await tx`insert into age_trip_lines ${tx(lines.map((l, i) => ({ trip_id: tripId, pos: i + 1, label: String(l[0]), detail: String(l[1] ?? ""), qty: Number(l[2]), unit: Number(l[3]) })))}`;
    await tx`update age_trips set total = ${totalOf(lines)} where id = ${tripId}`;
  });
}
async function saveTrip(t: any) {
  await sql`update age_trips set ${sql({
    client_id: t.clientId, dest: t.dest, hotel: t.hotel, img: t.img, offer_id: t.offerId ?? null, start: t.start, nights: t.nights,
    tours: t.tours, std: t.std, pax: sql.json(t.pax), room: t.room, board: t.board, base_pp: t.basePP, opts: sql.json(t.opts || {}),
    days: sql.json(t.days || []), total: t.total, status: t.status, advisor: t.advisor, signed: t.signed ? sql.json(t.signed) : null,
    callback: t.callback ? sql.json(t.callback) : null, notes: t.notes ?? null,
  })} where id = ${t.id}`;
}
async function newTripId() {
  const r = await sql`select coalesce(max((regexp_match(id, '(\\d+)$'))[1]::int), 157) + 1 as n from age_trips`;
  return `AGE-27-0${r[0].n}`;
}

// ---------- recherche souple ----------
async function findClient(q: string) {
  const v = need(q, "le client (nom, email ou identifiant)");
  const all = await sql`select * from age_clients order by since`;
  const n = nrm(v);
  const byId = all.find((c: any) => c.id === v || nrm(c.email) === n);
  if (byId) return byId;
  const full = (c: any) => nrm(`${c.first} ${c.last}`), rev = (c: any) => nrm(`${c.last} ${c.first}`);
  const exact = all.filter((c: any) => full(c) === n || rev(c) === n);
  if (exact.length === 1) return exact[0];
  const r = all.filter((c: any) => full(c).includes(n) || rev(c).includes(n) || nrm(c.email).includes(n) || nrm(c.last) === n);
  if (!r.length) throw new Error(`Aucun client ne correspond à « ${v} ».`);
  if (r.length > 1) throw new Error(`Plusieurs clients correspondent à « ${v} » : ${r.slice(0, 6).map((c: any) => `${c.first} ${c.last} (${c.id})`).join(", ")}. Précisez.`);
  return r[0];
}
async function findTrip(q: string) {
  const v = need(q, "le voyage (référence ou nom du client)");
  const id = v.trim().toUpperCase();
  let t = await loadTrip(id);
  if (!t) {
    const m = await sql`select id from age_trips where id ilike ${"%" + v.trim()}`;
    if (m.length === 1) t = await loadTrip(m[0].id);
  }
  if (t) return t;
  // par nom de client, éventuellement précisé par l'hôtel ou la destination (« Claire Martin Irlande »)
  const all = await sql`select * from age_clients`;
  const n = nrm(v);
  const cs = all.filter((c: any) => n.includes(nrm(`${c.first} ${c.last}`)) || n.includes(nrm(`${c.last} ${c.first}`)) || nrm(`${c.first} ${c.last}`).includes(n));
  const c = cs.length === 1 ? cs[0] : cs.length ? null : await findClient(v).catch(() => null);
  if (cs.length > 1) throw new Error(`Plusieurs clients correspondent à « ${v} » : ${cs.map((x: any) => `${x.first} ${x.last}`).join(", ")}. Précisez.`);
  if (!c) throw new Error(`Voyage « ${v} » introuvable. Donnez la référence (ex. AGE-27-0142) ou le nom du client.`);
  const ts = await loadTrips(sql`client_id = ${c.id}`);
  const rest = nrm(v).replace(nrm(`${c.first} ${c.last}`), "").replace(nrm(`${c.last} ${c.first}`), "").trim();
  const words = rest.split(" ").filter((w) => w.length > 2);
  let pool = ts.filter((x: any) => !["termine", "annule"].includes(x.status));
  if (words.length) {
    const hit = ts.filter((x: any) => words.every((w) => nrm(`${x.hotel} ${x.dest} ${DN(x.dest)} ${x.id}`).includes(w)));
    if (hit.length) pool = hit;
  }
  if (!pool.length) pool = ts;
  if (pool.length === 1) return pool[0];
  if (!pool.length) throw new Error(`${c.first} ${c.last} n'a aucun voyage.`);
  throw new Error(`${c.first} ${c.last} a plusieurs voyages : ${pool.map((x: any) => `${x.id} (${x.hotel}, ${DN(x.dest)}, ${fmtD(x.start)}, ${SL[x.status] ?? x.status})`).join(" ; ")}. Lequel ? Donnez la référence.`);
}
const clientById = async (id: string) => (await sql`select * from age_clients where id = ${id}`)[0];

// ---------- outils MCP ----------
const norm = (s: string) => String(s ?? "").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
type Tool = { name: string; title: string; description: string; inputSchema: any; annotations?: any; run: (a: any) => Promise<any> };
const S = (props: Record<string, any>, required: string[] = []) => ({ type: "object", properties: props, required, additionalProperties: false });
const str = (description: string, extra: any = {}) => ({ type: "string", description, ...extra });
const int = (description: string) => ({ type: "integer", description });
const STATUTS = ["demande", "devis", "signe", "acompte", "solde", "voyage", "termine", "annule"];
const RO = { readOnlyHint: true, openWorldHint: false };
const RW = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

const OFFER_PROPS: Record<string, any> = {
  id: str("Identifiant (o1…) ; un nouvel identifiant crée l'offre"), nom: str("Nom de l'hôtel ou de l'offre"), lieu: str("ex. Algarve, Portugal"),
  destination: str("algarve, maurice, irlande, grece, normandie, maroc ou garde"), prix: { type: "number", description: "Prix à partir de, par golfeur, en €" },
  nuits: int("Nombre de nuits"), golf: str("ex. 5 green fees, golf illimité"), formule: str("ex. Demi-pension, vols inclus"), inclus: str("Ce qui est inclus, en une phrase"),
  description: str("Texte de présentation de l'offre"), lien_hotel: str("Adresse web de l'hôtel ou du partenaire"), image: str("Image (penina, anahita, kclub…) ou adresse d'une photo"),
  etiquette: str("Badge affiché, ex. Nouveauté"), categorie: str("soleil, monde, links, douceur ou weekend"),
  sejours_du: str("Début de validité des séjours AAAA-MM-JJ"), sejours_au: str("Fin de validité des séjours AAAA-MM-JJ"), jusqu_au: str("Offre en vente jusqu'au AAAA-MM-JJ"), publiee: { type: "boolean", description: "false pour retirer du site" },
  etoiles: int("Nombre d'étoiles de l'hôtel"), exclus: str("Ce qui n'est pas inclus, en une phrase (éléments séparés par « · »)"),
  services: { type: "array", items: { type: "string" }, description: "Services de l'hôtel, ex. « 188 chambres », « Spa », « Piscine » (remplace la liste)" },
  photos: { type: "array", items: { type: "string" }, description: "Adresses des photos de la galerie, dans l'ordre (remplace la liste ; la première sert aussi d'image si image est vide)" },
  parcours: { type: "array", description: "Parcours de golf proches (remplace la liste), le plus proche d'abord", items: S({ nom: str("Nom du parcours"), distance_km: { type: "number", description: "0 = sur place" }, par: int(""), longueur_m: int("Longueur en mètres"), trous: int("Nombre de trous si différent de 18") }, ["nom"]) },
  periodes: { type: "array", description: "Tarifs par période (remplace la liste) ; le plus bas sert de prix « à partir de » si prix est absent", items: S({ du: str("AAAA-MM-JJ"), au: str("AAAA-MM-JJ"), prix: { type: "number", description: "€ par golfeur" } }, ["du", "au", "prix"]) },
  chambres: { type: "array", description: "Types de chambres (remplace la liste)", items: S({ nom: str("ex. Chambre double vue golf"), surface_m2: { type: "number" }, vue: str(""), lits: str("ex. Grand lit ou lits jumeaux"), capacite: int("Personnes max"), description: str(""), photo: str("Adresse d'une photo"), supplement: { type: "number", description: "Supplément par nuit et par personne en €, 0 si chambre de base" } }, ["nom"]) },
  gps: S({ lat: { type: "number" }, lng: { type: "number" } }, ["lat", "lng"]),
  page: str("Adresse de la fiche sur l'ancien site agolfingexperience.com"),
  rubriques: { type: "array", description: "Codes de rubrique (voir l'outil rubriques : luxe, plage, spa, weekend ou rubriques créées)", items: { type: "string" } }, offre_speciale: { type: "boolean", description: "Mettre en avant parmi les offres spéciales" },
};
const fmtCourse = (c: any) => `${c.nom} — ${!c.distance_km ? "sur place" : `${String(Math.round(c.distance_km * 10) / 10).replace(".", ",")} km`}${c.trous && c.trous !== 18 ? ` · ${c.trous} trous` : ""}${c.par ? ` · par ${c.par}` : ""}${c.longueur_m ? ` · ${String(c.longueur_m).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} m` : ""}`;
const parseCourse = (x: string) => {
  const [nom, rest = ""] = String(x).split(/\s+—\s+/);
  const parts = rest.split(" · ");
  const o: any = { nom };
  for (const p of parts) {
    if (/sur place/.test(p)) o.distance_km = 0;
    else if (/km$/.test(p)) o.distance_km = parseFloat(p.replace(",", "."));
    else if (/^par /.test(p)) o.par = parseInt(p.slice(4));
    else if (/trous$/.test(p)) o.trous = parseInt(p);
    else if (/ m$/.test(p)) o.longueur_m = parseInt(p.replace(/\s/g, ""));
  }
  return o;
};
// champs d'une offre rangés dans extra (mêmes noms que assets/store.js)
function offerExtra(a: any) {
  const e: any = {};
  if (a.etoiles !== undefined) e.stars = a.etoiles;
  if (a.exclus !== undefined) e.excl = a.exclus;
  if (a.services !== undefined) e.services = a.services;
  if (a.photos !== undefined) e.photos = a.photos;
  if (a.parcours !== undefined) e.courses = a.parcours.map(fmtCourse);
  if (a.periodes !== undefined) e.periods = a.periodes.map((p: any) => { if (!(p.prix > 0)) throw new Error("Chaque période doit avoir un prix positif."); return { from: dateArg(p.du, "du"), to: dateArg(p.au, "au"), price: p.prix }; });
  if (a.chambres !== undefined) e.rooms = a.chambres.map((r: any) => ({ name: r.nom, size: r.surface_m2 ?? null, view: r.vue ?? "", beds: r.lits ?? "", pax: r.capacite ?? null, desc: r.description ?? "", photo: r.photo ?? "", supp: r.supplement ?? 0 }));
  if (a.gps !== undefined) e.geo = { lat: a.gps.lat, lng: a.gps.lng };
  if (a.page !== undefined) e.page = a.page;
  if (a.rubriques !== undefined) e.rub = a.rubriques;
  if (a.offre_speciale !== undefined) e.special = a.offre_speciale ? 1 : 0;
  return e;
}
// fiche complète d'une offre, lisible par Claude
function offerFull(o: any) {
  const x = o.extra || {};
  return {
    id: o.id, nom: o.name, etoiles: x.stars, lieu: o.place, destination: `${DN(o.dest)} (${o.dest})`, prix_a_partir_de: eur(num(o.price) as number), nuits: o.nights, golf: o.golf, formule: o.board,
    en_ligne: o.published, en_vente_jusqu_au: o.until ? d10(o.until) : undefined, sejours_du: d10(o.valid_from) ?? undefined, sejours_au: d10(o.valid_to) ?? undefined,
    etiquette: o.tag || undefined, categorie: o.cat, rubriques: x.rub, offre_speciale: !!x.special,
    description: o.description, inclus: o.inclus, exclus: x.excl, services: x.services ?? [], photos: x.photos ?? [], image: o.img,
    parcours: (x.courses ?? []).map(parseCourse), periodes: (x.periods ?? []).map((p: any) => ({ du: p.from, au: p.to, prix: p.price })),
    chambres: (x.rooms ?? []).map((r: any) => ({ nom: r.name, surface_m2: r.size, vue: r.view, lits: r.beds, capacite: r.pax, description: r.desc, photo: r.photo, supplement: r.supp })),
    carte_parcours: x.card ? { parcours: x.card.course, architecte: x.card.architect, ouverture: x.card.opened, par: x.card.par, longueur_m: x.card.length, depart: x.card.tee || undefined, trous: (x.card.holes ?? []).map((h: any) => ({ n: h.n, par: h.par, longueur_m: h.m, handicap: h.hcp ?? undefined, description: h.desc || undefined })), source: x.card.source, sources: x.card.sources, releve_le: x.card.updated } : "non renseignée (le site affiche un plan indicatif)",
    gps: x.geo, lien_hotel: o.url, page_ancien_site: x.page,
  };
}
const offerPatch = (a: any) => {
  const patch: any = {};
  if (a.destination !== undefined) a = { ...a, destination: destOf(a.destination) };
  if (a.prix !== undefined && !(a.prix > 0)) throw new Error("Le prix doit être positif.");
  for (const k of ["sejours_du", "sejours_au", "jusqu_au"]) if (a[k]) dateArg(a[k], k);
  if (a.prix === undefined && a.periodes?.length) a = { ...a, prix: Math.min(...a.periodes.map((p: any) => p.prix)) };
  if (!a.image && a.photos?.length) a = { ...a, image: a.photos[0] };
  for (const [k, col] of [["nom", "name"], ["lieu", "place"], ["destination", "dest"], ["prix", "price"], ["nuits", "nights"], ["golf", "golf"], ["formule", "board"], ["inclus", "inclus"], ["description", "description"], ["lien_hotel", "url"], ["image", "img"], ["etiquette", "tag"], ["categorie", "cat"], ["sejours_du", "valid_from"], ["sejours_au", "valid_to"], ["jusqu_au", "until"], ["publiee", "published"]]) if (a[k] !== undefined) patch[col] = a[k];
  return patch;
};

const TOOLS: Tool[] = [
  {
    name: "tableau_de_bord", title: "Tableau de bord de l'agence", annotations: RO,
    description: "Vue d'ensemble d'A Golfing Experience : voyages par statut, chiffre d'affaires signé et encaissé, demandes à traiter, rappels demandés, soldes à relancer, prochains départs et dernières activités. À appeler en premier pour « qu'est-ce que j'ai à faire aujourd'hui ? ».",
    inputSchema: S({}),
    run: async () => {
      const st = await loadState();
      const cl = Object.fromEntries(st.clients.map((c: any) => [c.id, c]));
      const nm = (t: any) => `${cl[t.clientId]?.first} ${cl[t.clientId]?.last}`;
      const live = st.trips.filter((t: any) => t.status !== "annule");
      const signed = live.filter((t: any) => ["signe", "acompte", "solde", "voyage", "termine"].includes(t.status));
      const todayS = iso(new Date());
      const in60 = iso(addDays(new Date(), 60));
      return {
        voyages_par_statut: Object.fromEntries(STATUS.map(([k, l]: any) => [l, live.filter((t: any) => t.status === k).length])),
        chiffre_affaires_signe: eur(signed.reduce((s: number, t: any) => s + totalOf(linesOf(t)), 0)),
        encaisse: eur(live.reduce((s: number, t: any) => s + paidOf(t), 0)),
        devis_en_attente_de_signature: live.filter((t: any) => t.status === "devis").map((t: any) => `${t.id} · ${nm(t)} · ${t.hotel} · ${eur(totalOf(linesOf(t)))}`),
        demandes_a_traiter: live.filter((t: any) => t.status === "demande").map((t: any) => `${t.id} · ${nm(t)} · ${DN(t.dest)}, ${t.pax.g} golfeurs${t.req?.message ? ` · « ${String(t.req.message).slice(0, 120)} »` : ""}`),
        rappels_demandes: live.filter((t: any) => t.callback).map((t: any) => `${nm(t)} (${cl[t.clientId]?.phone}) · ${t.callback.slot} · ${t.id}`),
        acomptes_attendus: live.filter((t: any) => t.status === "signe" && !t.payments.some((p: any) => p.kind === "acompte")).map((t: any) => `${t.id} · ${nm(t)} · acompte de ${eur(payPlan(t).deposit)} ${payPlan(t).depositDue ? `avant le ${fmtD(payPlan(t).depositDue)}` : "dû à la signature"}`),
        soldes_a_relancer: live.filter((t: any) => t.status === "acompte" && dueOf(t) <= iso(addDays(new Date(), 15))).map((t: any) => `${t.id} · ${nm(t)} · reste ${eur(Math.max(0, totalOf(linesOf(t)) - paidOf(t)))} avant le ${fmtD(dueOf(t))}`),
        prochains_departs: live.filter((t: any) => t.start >= todayS && t.start <= in60).map((t: any) => `${fmtD(t.start)} · ${nm(t)} · ${t.hotel} (${SL[t.status]})`),
        offres_qui_expirent_sous_30_jours: st.offers.filter((o: any) => o.published && o.until && o.until <= iso(addDays(new Date(), 30))).map((o: any) => `${o.name} (${o.id}) · jusqu'au ${fmtD(o.until)}`),
        dernieres_activites: st.activity.slice(0, 8).map(actLine),
        connecte_en_tant_que: me().n,
      };
    },
  },
  {
    name: "rechercher", title: "Rechercher un client ou un voyage", annotations: RO,
    description: "Cherche dans les clients (nom, email, ville), les voyages (référence, hôtel, destination) et les offres du site. Accents et majuscules indifférents.",
    inputSchema: S({ texte: str("Ce qu'il faut chercher, ex. « Martin », « Maurice », « AGE-27-0142 »") }, ["texte"]),
    run: async ({ texte }) => {
      const n = nrm(need(texte, "le texte à chercher"));
      const all = await sql`select * from age_clients`;
      const cl = Object.fromEntries(all.map((c: any) => [c.id, c]));
      const clients = all.filter((c: any) => nrm(`${c.first} ${c.last} ${c.last} ${c.first} ${c.email} ${c.city}`).includes(n)).slice(0, 10);
      const trips = (await loadTrips()).filter((t: any) => nrm(`${t.id} ${t.hotel} ${t.dest} ${DN(t.dest)} ${cl[t.clientId]?.first} ${cl[t.clientId]?.last}`).includes(n));
      const offers = (await sql`select * from age_offers`).filter((o: any) => nrm(`${o.id} ${o.name} ${o.place} ${o.dest} ${DN(o.dest)}`).includes(n)).slice(0, 10);
      return { clients: clients.map((c: any) => `${c.first} ${c.last} · ${c.email} · ${c.city} (${c.id})`), voyages: trips.map((t: any) => summary(t, cl[t.clientId])), offres: offers.map((o: any) => `${o.name} · ${o.place} · dès ${eur(num(o.price) as number)} (${o.id})`) };
    },
  },
  {
    name: "lister_reservations", title: "Lister les voyages", annotations: RO,
    description: "Liste les dossiers de voyage, avec filtres facultatifs par statut, conseiller ou période de départ.",
    inputSchema: S({
      statut: str("Filtrer par statut", { enum: STATUTS }),
      conseiller: str("stephane, sophie, christie ou steve"),
      depart_apres: str("AAAA-MM-JJ"), depart_avant: str("AAAA-MM-JJ"),
    }),
    run: async (a) => {
      let ts = await loadTrips();
      if (a.statut) ts = ts.filter((t: any) => t.status === a.statut);
      if (a.conseiller) ts = ts.filter((t: any) => t.advisor === a.conseiller.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, ""));
      if (a.depart_apres) ts = ts.filter((t: any) => t.start >= a.depart_apres);
      if (a.depart_avant) ts = ts.filter((t: any) => t.start <= a.depart_avant);
      const cl = Object.fromEntries((await sql`select * from age_clients`).map((c: any) => [c.id, c]));
      return { nombre: ts.length, voyages: ts.map((t: any) => summary(t, cl[t.clientId])) };
    },
  },
  {
    name: "voir_voyage", title: "Fiche complète d'un voyage", annotations: RO,
    description: "Tout le dossier d'un voyage : client, dates, facture ligne par ligne, paiements, reste à régler, programme jour par jour, messages, emails envoyés. Accepte la référence (AGE-27-0142) ou le nom du client.",
    inputSchema: S({ voyage: str("Référence du voyage ou nom du client") }, ["voyage"]),
    run: async ({ voyage }) => {
      const t = await findTrip(voyage);
      return detail(t, await clientById(t.clientId), await sql`select * from age_emails where trip_id = ${t.id} order by at`);
    },
  },
  {
    name: "voir_client", title: "Fiche client", annotations: RO,
    description: "Coordonnées d'un client et l'historique de ses voyages.",
    inputSchema: S({ client: str("Nom, email ou identifiant du client") }, ["client"]),
    run: async ({ client }) => {
      const c = await findClient(client);
      const ts = await loadTrips(sql`client_id = ${c.id}`);
      return { ...clientOut(c), notes: c.notes, profil_de_jeu: c.extra?.pf ? pfOut(pfOf(c)) : "non renseigné", voyages: ts.map((t: any) => summary(t, c)), total_depense: eur(ts.reduce((s: number, t: any) => s + paidOf(t), 0)) };
    },
  },
  {
    name: "creer_client", title: "Créer un client", annotations: RW,
    description: "Crée une fiche client (il pourra ensuite activer son espace en ligne avec son email).",
    inputSchema: S({ prenom: str("Prénom (ou nom du club pour un groupe)"), nom: str("Nom"), email: str("Email"), telephone: str("Téléphone"), ville: str("Ville"), index: str("Index de golf"), groupe: { type: "boolean", description: "Club ou groupe" } }, ["prenom", "nom", "email"]),
    run: async (a) => {
      const dup = (await sql`select first, last from age_clients where lower(email) = ${need(a.email, "l'email").trim().toLowerCase()}`)[0];
      if (dup) throw new Error(`Un client existe déjà avec cet email : ${dup.first} ${dup.last}.`);
      const id = "c" + crypto.randomUUID().slice(0, 6);
      await sql`insert into age_clients ${sql({ id, first: a.prenom, last: a.nom, email: a.email.trim().toLowerCase(), phone: a.telephone ?? "", city: a.ville ?? "", idx: a.index ?? "", is_group: !!a.groupe })}`;
      await mail(null, id, "bienvenue");
      await log(`Claude a créé la fiche client ${a.prenom} ${a.nom}`, null);
      return { ok: true, client: id, message: `Fiche créée. Email de bienvenue enregistré pour ${a.email}.` };
    },
  },
  {
    name: "modifier_client", title: "Modifier un client", annotations: RW,
    description: "Met à jour les coordonnées ou les notes internes d'un client.",
    inputSchema: S({ client: str("Nom, email ou identifiant"), prenom: str(""), nom: str(""), email: str(""), telephone: str(""), ville: str(""), index: str("Index de golf"), notes: str("Notes internes (préférences, habitudes…)") }, ["client"]),
    run: async (a) => {
      const c = await findClient(a.client);
      const patch: any = {};
      for (const [k, col] of [["prenom", "first"], ["nom", "last"], ["email", "email"], ["telephone", "phone"], ["ville", "city"], ["index", "idx"], ["notes", "notes"]]) if (a[k] !== undefined) patch[col] = a[k];
      if (!Object.keys(patch).length) throw new Error("Rien à modifier.");
      await sql`update age_clients set ${sql(patch)} where id = ${c.id}`;
      const ix = parseFloat(String(a.index ?? "").replace(",", "."));
      if (a.index !== undefined && c.extra?.pf && !isNaN(ix)) { const p = pfOf(c); p.idx = ix; p.hist = [...(p.hist || []).filter((h: any) => h.d !== iso(today())), { d: iso(today()), v: ix }]; await patchExtra("age_clients", c.id, { pf: p }); }
      await log(`Claude a mis à jour la fiche de ${c.first} ${c.last}`, null);
      return { ok: true, client: clientOut({ ...c, ...patch }) };
    },
  },
  {
    name: "estimer_prix", title: "Estimer le prix d'un voyage", annotations: RO,
    description: `Calcule un prix avec exactement la même grille que le site (sans rien enregistrer). Donner une offre (identifiant ou nom de l'hôtel, voir lister_offres) ou une destination + hôtel + prix de base par golfeur. Destinations : ${DEST_HELP()}.`,
    inputSchema: S({
      offre: str("Offre : identifiant ou nom de l'hôtel ; sinon destination + hotel + prix_base"), destination: str("Code ou nom de destination (voir la description)"),
      hotel: str("Nom de l'hôtel"), prix_base: { type: "number", description: "Prix 7 nuits par golfeur, en €" }, depart: str("Date de départ AAAA-MM-JJ (applique le tarif de la période)"),
      nuits: int("Nombre de nuits"), parcours: int("Nombre de parcours"), golfeurs: int("Golfeurs"), accompagnants: int("Non-golfeurs"),
      standing: str("4 ou 5 étoiles", { enum: ["4", "5"] }), chambre: str("double ou single", { enum: ["double", "single"] }), type_chambre: str("Type de chambre de l'hôtel (voir voir_offre, rubrique chambres) ; son supplément éventuel est ajouté au devis"), 
      transferts: { type: "boolean" }, voiturettes: { type: "boolean" }, vols: { type: "boolean" }, assurance: { type: "boolean" },
    }),
    run: async (a) => {
      const cfg = await cfgFrom(a);
      const q = quote(cfg);
      return { destination: DN(cfg.dest), hotel: cfg.hotel, chambre: (cfg as any).roomType, nuits: cfg.nights, parcours: cfg.tours, lignes: q.lines.map((l: any) => `${l[0]}${l[1] ? ` (${l[1]})` : ""} : ${l[2]} × ${eur(l[3])} = ${eur(l[2] * l[3])}`), total: eur(q.total), par_personne: eur(q.pp), acompte_30: eur(q.deposit) };
    },
  },
  {
    name: "creer_devis", title: "Créer un voyage / un devis", annotations: RW,
    description: "Crée un dossier de voyage pour un client, calcule le devis avec la grille du site (ou avec des lignes entièrement sur mesure et une remise) et génère le programme jour par jour. Statut « devis » : le devis apparaît aussitôt dans l'espace client, prêt à signer.",
    inputSchema: S({
      client: str("Nom, email ou identifiant du client"), depart: str("Date de départ AAAA-MM-JJ"),
      offre: str("Offre : identifiant ou nom de l'hôtel"), destination: str(`Sinon, destination : ${DEST_HELP()}`), hotel: str(""), prix_base: { type: "number" },
      nuits: int(""), parcours: int(""), golfeurs: int(""), accompagnants: int(""), standing: str("", { enum: ["4", "5"] }), chambre: str("", { enum: ["double", "single"] }), type_chambre: str("Type de chambre de l'hôtel (voir voir_offre, rubrique chambres) ; son supplément éventuel est ajouté au devis"), 
      transferts: { type: "boolean" }, voiturettes: { type: "boolean" }, vols: { type: "boolean" }, assurance: { type: "boolean" },
      statut: str("demande ou devis (par défaut devis)", { enum: ["demande", "devis"] }), conseiller: str("stephane, sophie, christie ou steve"), notes: str("Notes internes"),
      lignes: { type: "array", description: "Devis entièrement sur mesure : ces lignes remplacent le calcul automatique (prestations libres, remises en prix négatif)", items: S({ prestation: str("Libellé"), detail: str(""), quantite: { type: "number" }, prix_unitaire: { type: "number", description: "€ TTC, négatif pour une remise" } }, ["prestation", "prix_unitaire"]) },
      remise: { type: "object", description: "Remise commerciale : montant en € ou pourcentage", properties: { montant: { type: "number" }, pourcentage: { type: "number" }, libelle: { type: "string" } }, additionalProperties: false },
    }, ["client", "depart"]),
    run: async (a) => {
      const c = await findClient(a.client);
      dateArg(a.depart, "depart");
      const cfg = await cfgFrom(a);
      const id = await newTripId();
      const status = a.statut ?? "devis";
      const t = { id, clientId: c.id, ...cfg, start: a.depart, days: buildDays(cfg, a.depart), total: quote(cfg).total, status, advisor: a.conseiller ?? (["maurice", "garde"].includes(cfg.dest) ? "sophie" : "stephane"), created: new Date().toISOString(), signed: null, callback: null, notes: a.notes };
      let custom: any[] | null = null;
      if (a.lignes?.length || a.remise) {
        const lines: any[] = a.lignes?.length ? a.lignes.map((l: any) => [l.prestation, l.detail ?? "", l.quantite ?? 1, l.prix_unitaire]) : quote(t).lines.map((l: any) => [...l]);
        if (a.remise) { const sub = totalOf(lines); const m = a.remise.montant ?? Math.round(sub * (a.remise.pourcentage ?? 0) / 100); if (m) lines.push([a.remise.libelle ?? `Remise commerciale${a.remise.pourcentage ? ` (${a.remise.pourcentage} %)` : ""}`, "", 1, -Math.abs(m)]); }
        if (totalOf(lines) <= 0) throw new Error("Le total du devis serait nul ou négatif : vérifiez les lignes et la remise.");
        custom = lines; t.total = totalOf(lines);
      }
      await sql`insert into age_trips ${sql({ id, client_id: c.id, dest: t.dest, hotel: t.hotel, img: t.img, offer_id: t.offerId ?? null, start: t.start, nights: t.nights, tours: t.tours, std: t.std, pax: sql.json(t.pax), room: t.room, board: t.board, base_pp: t.basePP, opts: sql.json(t.opts), days: sql.json(t.days), total: t.total, status, advisor: t.advisor, notes: t.notes ?? null })}`;
      const ext: any = Object.fromEntries(PRICING.filter((k) => (t as any)[k] !== undefined).map((k) => [k, (t as any)[k]]));
      if (t.roomType) Object.assign(ext, { roomType: t.roomType, roomSupp: t.roomSupp });
      if (Object.keys(ext).length) await patchExtra("age_trips", id, ext);
      if (custom) await setLines(id, custom);
      if (status === "devis") await mail(id, c.id, "devis");
      await log(`Claude a créé le ${status === "devis" ? "devis" : "dossier"} ${id} pour ${c.first} ${c.last} : ${t.hotel}, ${eur(t.total)}`, id);
      return { ok: true, ...detail(await loadTrip(id), c) };
    },
  },
  {
    name: "modifier_voyage", title: "Modifier un voyage", annotations: RW,
    description: "Change les paramètres d'un voyage (dates, nuits, parcours, voyageurs, chambre, options, hôtel, conseiller, notes). Le prix et le programme sont recalculés, sauf si la facture a des lignes modifiées à la main (elles sont alors conservées).",
    inputSchema: S({
      voyage: str("Référence ou nom du client"), depart: str("AAAA-MM-JJ"), nuits: int(""), parcours: int(""), golfeurs: int(""), accompagnants: int(""),
      standing: str("", { enum: ["4", "5"] }), chambre: str("", { enum: ["double", "single"] }), type_chambre: str("Type de chambre de l'hôtel (voir voir_offre, rubrique chambres) ; son supplément éventuel est ajouté au devis"),  hotel: str(""), prix_base: { type: "number" },
      transferts: { type: "boolean" }, voiturettes: { type: "boolean" }, vols: { type: "boolean" }, assurance: { type: "boolean" },
      conseiller: str("stephane, sophie, christie ou steve"), notes: str("Notes internes"),
    }, ["voyage"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      const before = totalOf(linesOf(t));
      for (const k of ["golfeurs", "nuits", "parcours"]) if (a[k] !== undefined && !(a[k] >= 1)) throw new Error(`${k} doit être au moins 1.`);
      if (a.depart) t.start = dateArg(a.depart, "depart");
      if (a.nuits && !a.parcours && t.tours > a.nuits) t.tours = a.nuits;
      if (a.nuits) t.nights = a.nuits;
      if (a.parcours) t.tours = a.parcours;
      if (a.golfeurs) t.pax = { ...t.pax, g: a.golfeurs };
      if (a.accompagnants !== undefined) t.pax = { ...t.pax, n: a.accompagnants };
      if (a.standing) t.std = a.standing;
      if (a.chambre) t.room = a.chambre;
      if (a.hotel) t.hotel = a.hotel;
      if (a.prix_base) t.basePP = a.prix_base;
      for (const [k, o] of [["transferts", "transfer"], ["voiturettes", "cart"], ["vols", "flights"], ["assurance", "insurance"]]) if (a[k] !== undefined) t.opts = { ...t.opts, [o]: a[k] ? 1 : 0 };
      if (a.conseiller) t.advisor = a.conseiller.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
      if (a.notes !== undefined) t.notes = a.notes;
      if (a.type_chambre !== undefined) {
        const o = t.offerId ? (await sql`select * from age_offers where id = ${t.offerId}`)[0] : null;
        Object.assign(t, a.type_chambre ? roomOf(o ?? { name: t.hotel }, a.type_chambre) : { roomType: null, roomSupp: 0 });
        await patchExtra("age_trips", t.id, { roomType: t.roomType, roomSupp: t.roomSupp });
      }
      if (a.depart || a.nuits || a.parcours) t.days = buildDays(t, t.start);
      if (!t.invoiceLines) t.total = quote(t).total;
      t.status = statusAfter(t);
      await saveTrip(t);
      const c = await clientById(t.clientId);
      const after = totalOf(linesOf(t));
      await log(`Claude a modifié le voyage ${t.id} (${c.first} ${c.last})${after !== before ? ` : ${eur(before)} → ${eur(after)}` : ""}`, t.id);
      return { ok: true, avertissement: t.invoiceLines ? "La facture a des lignes personnalisées : elles n'ont pas été recalculées. Utilisez modifier_facture (action recalculer) pour revenir au calcul automatique." : undefined, ...detail(await loadTrip(t.id), c) };
    },
  },
  {
    name: "modifier_facture", title: "Modifier la facture (ou le devis) d'un voyage", annotations: RW,
    description: "Modifie les lignes de la facture / du devis d'un voyage : ajouter une prestation, changer un prix ou une quantité, supprimer une ligne, accorder une remise, ou revenir au calcul automatique. Le total, l'acompte et le reste à régler suivent, et l'espace client du voyageur se met à jour immédiatement. Les numéros de ligne sont ceux de voir_voyage.",
    inputSchema: S({
      voyage: str("Référence ou nom du client"),
      ajouter: { type: "array", description: "Lignes à ajouter", items: S({ prestation: str("Libellé"), detail: str("Précision affichée sous le libellé"), quantite: { type: "number" }, prix_unitaire: { type: "number", description: "€ TTC" } }, ["prestation", "prix_unitaire"]) },
      modifier: { type: "array", description: "Lignes à modifier", items: S({ ligne: int("Numéro de ligne (1 = première)"), prestation: str(""), detail: str(""), quantite: { type: "number" }, prix_unitaire: { type: "number" } }, ["ligne"]) },
      supprimer: { type: "array", items: { type: "integer" }, description: "Numéros des lignes à supprimer" },
      remise: { type: "object", description: "Remise commerciale : montant en € ou pourcentage", properties: { montant: { type: "number" }, pourcentage: { type: "number" }, libelle: { type: "string" } }, additionalProperties: false },
      recalculer: { type: "boolean", description: "Abandonner les modifications et revenir au calcul automatique du site" },
      prevenir_client: { type: "boolean", description: "Ajouter un message dans l'espace client pour signaler la mise à jour (par défaut oui)" },
    }, ["voyage"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      const c = await clientById(t.clientId);
      const before = totalOf(linesOf(t));
      let lines: any[];
      if (a.recalculer) {
        await sql`delete from age_trip_lines where trip_id = ${t.id}`;
        delete t.invoiceLines;
        lines = quote(t).lines;
        await sql`update age_trips set total = ${quote(t).total} where id = ${t.id}`;
      } else {
        if (!a.ajouter?.length && !a.modifier?.length && !a.supprimer?.length && !a.remise) throw new Error("Rien à modifier : indiquez ajouter, modifier, supprimer, remise ou recalculer.");
        lines = linesOf(t).map((l: any) => [...l]);
        for (const n of a.supprimer ?? []) if (!lines[n - 1]) throw new Error(`Ligne ${n} inexistante (la facture a ${lines.length} lignes).`);
        for (const m of a.modifier ?? []) {
          const l = lines[m.ligne - 1];
          if (!l) throw new Error(`Ligne ${m.ligne} inexistante (la facture a ${lines.length} lignes).`);
          if (m.prestation !== undefined) l[0] = m.prestation;
          if (m.detail !== undefined) l[1] = m.detail;
          if (m.quantite !== undefined) l[2] = m.quantite;
          if (m.prix_unitaire !== undefined) l[3] = m.prix_unitaire;
        }
        const del = new Set((a.supprimer ?? []).map((n: number) => n - 1));
        lines = lines.filter((_: any, i: number) => !del.has(i));
        for (const n of a.ajouter ?? []) lines.push([n.prestation, n.detail ?? "", n.quantite ?? 1, n.prix_unitaire]);
        if (a.remise) {
          const sub = totalOf(lines);
          const m = a.remise.montant ?? Math.round(sub * (a.remise.pourcentage ?? 0) / 100);
          if (m) lines.push([a.remise.libelle ?? `Remise commerciale${a.remise.pourcentage ? ` (${a.remise.pourcentage} %)` : ""}`, "", 1, -Math.abs(m)]);
        }
        if (!lines.length) throw new Error("La facture ne peut pas être vide.");
        if (totalOf(lines) <= 0) throw new Error("Le total serait nul ou négatif : vérifiez la remise.");
        await setLines(t.id, lines);
      }
      const after = totalOf(lines);
      t.invoiceLines = lines;
      const ns = statusAfter(t);
      if (ns !== t.status) await sql`update age_trips set status = ${ns} where id = ${t.id}`;
      await log(`Claude a mis à jour la facture ${t.id} de ${c.first} ${c.last} : ${eur(before)} → ${eur(after)}`, t.id);
      if (a.prevenir_client !== false && after !== before) {
        await sql`insert into age_messages (trip_id, "from", who, text) values (${t.id}, 'agence', ${signer(t)}, ${`Bonjour ${c.first}, votre facture a été mise à jour : nouveau total ${eur(after)}. Vous la retrouvez dans votre espace, rubrique Documents.`})`;
      }
      const t2 = await loadTrip(t.id);
      return { ok: true, avant: eur(before), apres: eur(after), ...detail(t2, c) };
    },
  },
  {
    name: "changer_statut", title: "Changer le statut d'un voyage", annotations: RW,
    description: "Fait avancer un dossier : demande → devis → signe → acompte → solde → voyage → termine (ou annule). L'email correspondant est enregistré.",
    inputSchema: S({ voyage: str("Référence ou nom du client"), statut: str("Nouveau statut", { enum: STATUTS }), signe_par: str("Nom du signataire, si passage à « signe »") }, ["voyage", "statut"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      const c = await clientById(t.clientId);
      const old = t.status;
      t.status = a.statut;
      if (a.statut === "signe" && !t.signed) t.signed = { at: new Date().toISOString(), name: a.signe_par ?? `${c.first} ${c.last}` };
      await saveTrip(t);
      const mk: any = { devis: "devis", signe: "signe", termine: "avis" };
      if (mk[a.statut]) await mail(t.id, c.id, mk[a.statut]);
      await log(`Claude : ${t.id} passe de « ${SL[old] ?? old} » à « ${SL[a.statut] ?? a.statut} »`, t.id);
      return { ok: true, ...summary(t, c) };
    },
  },
  {
    name: "enregistrer_paiement", title: "Enregistrer un paiement", annotations: RW,
    description: "Enregistre un acompte, le solde ou un autre règlement (virement, chèque, carte). Sans montant : l'acompte prévu par les conditions de paiement du voyage (30 % par défaut), le reste dû pour le solde. Le statut du voyage et l'espace client suivent.",
    inputSchema: S({ voyage: str("Référence ou nom du client"), type: str("acompte, solde ou autre", { enum: ["acompte", "solde", "autre"] }), montant: { type: "number" }, moyen: str("Carte bancaire, Virement, Chèque…") }, ["voyage", "type"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      const c = await clientById(t.clientId);
      const total = totalOf(linesOf(t)), deja = paidOf(t), reste = total - deja;
      if (a.montant !== undefined && !(a.montant > 0)) throw new Error("Le montant doit être positif.");
      if (reste <= 0) throw new Error(`Rien à encaisser : le voyage ${t.id} est déjà soldé (${eur(total)} réglés).`);
      if (a.type === "acompte" && a.montant === undefined && t.payments.some((p: any) => p.kind === "acompte")) throw new Error(`L'acompte de ${t.id} est déjà réglé (${eur(t.payments.find((p: any) => p.kind === "acompte").amount)}). Reste à régler : ${eur(reste)}. Pour le solde, utilisez type « solde ».`);
      const amount = a.montant ?? (a.type === "acompte" ? Math.min(reste, payPlan(t).deposit) : reste);
      if (amount > reste) throw new Error(`Le montant (${eur(amount)}) dépasse le reste à régler (${eur(reste)}).`);
      // comme AGE.pay du site : un « solde » partiel sans acompte existant compte comme acompte
      const firstDep = !t.payments.some((p: any) => p.kind === "acompte");
      const kind = a.type === "solde" && amount < reste && firstDep ? "acompte" : a.type;
      await sql`insert into age_payments ${sql({ id: "p" + crypto.randomUUID().slice(0, 6), trip_id: t.id, kind, amount, method: a.moyen ?? "Virement" })}`;
      const paid = paidOf(t) + amount;
      const status = paid >= total ? "solde" : ["demande", "devis", "signe", "solde"].includes(t.status) ? "acompte" : t.status;
      if (status !== t.status) await sql`update age_trips set status = ${status} where id = ${t.id}`;
      if (kind === "acompte" && firstDep) await mail(t.id, c.id, "acompte");
      if (paid >= total) { await mail(t.id, c.id, "solde"); await mail(t.id, c.id, "carnet"); }
      await log(`Claude a enregistré un paiement : ${kind} de ${eur(amount)}, ${c.first} ${c.last}`, t.id, "paiement");
      return { ok: true, encaisse: eur(amount), total: eur(total), deja_regle: eur(paid), reste: eur(Math.max(0, total - paid)), trop_percu: resteOut(total, paid).trop_percu, statut: SL[status] };
    },
  },
  {
    name: "envoyer_message", title: "Écrire au client dans son espace", annotations: RW,
    description: "Publie un message de l'agence dans le fil de discussion du voyage, visible tout de suite dans l'espace client.",
    inputSchema: S({ voyage: str("Référence ou nom du client"), texte: str("Le message, tel qu'il sera lu par le client"), de: str("Membre de l'équipe qui signe (par défaut la personne connectée)") }, ["voyage", "texte"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      await team();
      const who = signer(t, a.de);
      await sql`insert into age_messages (trip_id, "from", who, text) values (${t.id}, 'agence', ${who}, ${a.texte})`;
      if (t.callback) await sql`update age_trips set callback = null where id = ${t.id}`;
      await log(`Claude a écrit au client du voyage ${t.id}`, t.id, "message");
      return { ok: true, voyage: t.id, message: a.texte };
    },
  },
  {
    name: "relancer_solde", title: "Relancer le solde", annotations: RW,
    description: "Envoie au client l'email de rappel du solde (avec lien de paiement en un clic) et le note dans le dossier. Si le devis est signé mais l'acompte pas encore réglé, c'est l'acompte qui est relancé.",
    inputSchema: S({ voyage: str("Référence ou nom du client") }, ["voyage"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      const c = await clientById(t.clientId);
      const reste = totalOf(linesOf(t)) - paidOf(t);
      if (reste <= 0) throw new Error("Ce voyage est déjà soldé.");
      if (t.status === "signe" && !t.payments.some((p: any) => p.kind === "acompte")) {
        await mail(t.id, c.id, "relance_acompte");
        await log(`Claude a relancé l'acompte de ${t.id} (${eur(payPlan(t).deposit)})`, t.id, "email");
        return { ok: true, relance: "acompte", client: `${c.first} ${c.last}`, email: c.email, acompte: eur(payPlan(t).deposit), note: "L'acompte n'étant pas réglé, c'est lui qui a été relancé." };
      }
      if (["demande", "devis", "annule", "termine"].includes(t.status)) throw new Error(`Le voyage ${t.id} est au statut « ${SL[t.status]} » : pas de solde à relancer.${t.status === "devis" ? " Le devis n'est pas encore signé." : ""}`);
      await mail(t.id, c.id, "relance");
      await log(`Claude a relancé le solde de ${t.id} (${eur(reste)})`, t.id, "email");
      return { ok: true, client: `${c.first} ${c.last}`, email: c.email, reste: eur(reste), echeance: fmtD(dueOf(t)) };
    },
  },
  {
    name: "profil_joueur", title: "Profil de jeu d'un client", annotations: RW,
    description: "Lit ou met à jour le profil de jeu d'un client, celui que le voyageur remplit dans son espace et que l'équipe voit dans le Studio : index (avec son évolution), club, fréquence, parcours préférés, horaires de départ, voiturette, chambre (lit, étage, vue), régime et allergies, accompagnants, occasion à fêter, aéroport et classe de vol, notes. Sans champ à modifier, renvoie simplement le profil. Les listes (parcours_preferes, regime) remplacent la valeur existante.",
    inputSchema: S({
      client: str("Nom, email ou identifiant"),
      index: { type: "number", description: "Nouvel index (ajouté à l'historique daté du jour)" }, club: str("Club du joueur"),
      frequence: str("", { enum: ["occ", "mois", "semaine", "plus"] }),
      parcours_preferes: { type: "array", items: { type: "string", enum: ["links", "parc", "mer", "montagne", "champ", "court"] } },
      departs: str("Horaires de départ préférés", { enum: ["tot", "matin", "aprem", "egal"] }),
      voiturette: { type: "boolean" }, location_clubs: { type: "boolean" }, main: str("", { enum: ["droitier", "gaucher"] }),
      lit: str("", { enum: ["double", "twin"] }), etage: str("", { enum: ["haut", "bas", "egal"] }), vue: str("", { enum: ["mer", "golf", "jardin", "egal"] }),
      regime: { type: "array", description: "Vide = aucun régime particulier", items: { type: "string", enum: ["vege", "gluten", "lactose", "halal", "poisson"] } },
      allergies: str(""), accompagnants_non_golfeurs: { type: "integer" }, enfants: { type: "integer" },
      occasion: str("Occasion à fêter ('' pour retirer)", { enum: ["anniv", "mariage", "noces", "retraite", "amis", ""] }), date_occasion: str("AAAA-MM-JJ"),
      aeroport: str("Aéroport de départ", { enum: ["LYS", "CDG", "ORY", "GVA", "MRS", "NCE", "BOD", "TLS", "NTE"] }), classe: str("", { enum: ["eco", "premium", "affaires"] }),
      notes: str("Notes sur le joueur"),
    }, ["client"]),
    run: async (a) => {
      const c = await findClient(a.client);
      const p = pfOf(c), ch: string[] = [];
      const set = (k: string, v: any, label: string) => { if (v !== undefined) { p[k] = v; ch.push(label); } };
      if (a.index !== undefined) { p.idx = a.index; p.hist = [...(p.hist || []).filter((h: any) => h.d !== iso(today())), { d: iso(today()), v: a.index }]; ch.push(`index ${a.index}`); }
      set("club", a.club, "club"); set("freq", a.frequence, "fréquence"); set("style", a.parcours_preferes, "parcours préférés"); set("tee", a.departs, "départs");
      set("cart", a.voiturette === undefined ? undefined : a.voiturette ? 1 : 0, "voiturette"); set("rent", a.location_clubs === undefined ? undefined : a.location_clubs ? 1 : 0, "location de clubs");
      set("hand", a.main, "main"); set("bed", a.lit, "lit"); set("floor", a.etage, "étage"); set("view", a.vue, "vue");
      if (a.regime !== undefined) { p.diet = a.regime; p.dietNone = a.regime.length ? 0 : 1; ch.push("régime"); }
      set("allergy", a.allergies, "allergies"); set("nong", a.accompagnants_non_golfeurs, "accompagnants"); set("kids", a.enfants, "enfants");
      set("occ", a.occasion, "occasion"); set("occDate", a.date_occasion, "date de l'occasion"); set("air", a.aeroport, "aéroport"); set("cls", a.classe, "classe"); set("notes", a.notes, "notes");
      if (!ch.length) return { client: `${c.first} ${c.last}`, profil_de_jeu: c.extra?.pf ? pfOut(p) : "non renseigné" };
      await patchExtra("age_clients", c.id, { pf: p });
      if (a.index !== undefined) await sql`update age_clients set idx = ${String(a.index)} where id = ${c.id}`;
      await log(`Claude a mis à jour le profil de jeu de ${c.first} ${c.last} (${ch.join(", ")})`, null);
      return { ok: true, client: `${c.first} ${c.last}`, modifie: ch, profil_de_jeu: pfOut(p) };
    },
  },
  {
    name: "conditions_paiement", title: "Conditions de paiement d'un voyage", annotations: RW,
    description: "Fixe l'échéancier d'un voyage : acompte en pourcentage ou en montant, date limite de l'acompte, nombre de jours avant le départ pour le solde, moyens de paiement proposés, note au client. Le devis, la facture et l'espace client suivent. standard: true revient aux conditions habituelles (30 %, solde 30 jours avant). Sans autre champ, renvoie l'échéancier actuel.",
    inputSchema: S({
      voyage: str("Référence ou nom du client"),
      acompte_pourcentage: { type: "number" }, acompte_montant: { type: "number", description: "€ TTC, prioritaire sur le pourcentage (0 pour revenir au pourcentage)" },
      acompte_avant_le: str("Date limite de l'acompte AAAA-MM-JJ ('' = à la signature)"), solde_jours_avant_depart: { type: "integer" },
      moyens: { type: "array", items: { type: "string", enum: ["virement", "lien", "cb"] } }, note: str("Note affichée au client avec l'échéancier"),
      standard: { type: "boolean", description: "Revenir aux conditions standard" },
    }, ["voyage"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      if (a.standard) {
        await patchExtra("age_trips", t.id, {}, ["pay"]); delete t.pay;
        await log(`Conditions de paiement de ${t.id} : retour aux conditions standard (30 %)`, t.id, "paiement");
        return { ok: true, voyage: t.id, ...payOut(t) };
      }
      const patch: any = {};
      if (a.acompte_pourcentage !== undefined) { patch.depositPct = a.acompte_pourcentage; if (a.acompte_montant === undefined) patch.depositAmt = null; }
      if (a.acompte_montant !== undefined) patch.depositAmt = a.acompte_montant > 0 ? a.acompte_montant : null;
      if (a.acompte_avant_le !== undefined) patch.depositDue = a.acompte_avant_le || null;
      if (a.solde_jours_avant_depart !== undefined) patch.balanceDays = a.solde_jours_avant_depart;
      if (a.moyens !== undefined) patch.methods = a.moyens;
      if (a.note !== undefined) patch.note = a.note;
      if (!Object.keys(patch).length) return { voyage: t.id, total: eur(payPlan(t).total), ...payOut(t) };
      t.pay = { ...PAY_DEF, ...(t.pay || {}), ...patch };
      await patchExtra("age_trips", t.id, { pay: t.pay });
      const P = payPlan(t);
      await log(`Conditions de paiement de ${t.id} : acompte ${P.pct} %, solde ${P.balanceDays} jours avant le départ`, t.id, "paiement");
      return { ok: true, voyage: t.id, total: eur(P.total), ...payOut(t) };
    },
  },
  {
    name: "envoyer_lien_paiement", title: "Envoyer un lien de paiement", annotations: RW,
    description: "Envoie au client un lien de paiement pour l'acompte ou le solde (montant calculé selon l'échéancier et ce qui est déjà réglé). Le lien apparaît dans son espace et l'email est enregistré. DÉMONSTRATION : l'URL est factice et aucun paiement réel n'est encaissé ; dis-le clairement à l'utilisateur.",
    inputSchema: S({ voyage: str("Référence ou nom du client"), type: str("acompte ou solde (déduit si absent)", { enum: ["acompte", "solde"] }) }, ["voyage"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      const c = await clientById(t.clientId);
      const P = payPlan(t), kind = a.type ?? (P.paid >= P.deposit ? "solde" : "acompte");
      const amount = kind === "acompte" ? Math.max(0, P.deposit - P.paid) : P.rest;
      if (amount <= 0) throw new Error(kind === "acompte" ? "L'acompte est déjà réglé." : "Ce voyage est déjà soldé.");
      const link = { url: `https://paiement.agolfingexperience.com/demo/${t.id}-${crypto.randomUUID().slice(0, 6)}`, sentAt: new Date().toISOString(), amount, kind };
      t.pay = { ...PAY_DEF, ...(t.pay || {}), link };
      await patchExtra("age_trips", t.id, { pay: t.pay });
      await mail(t.id, c.id, "lien");
      await log(`Lien de paiement envoyé à ${c.first} ${c.last} : ${kind} de ${eur(amount)} (démonstration)`, t.id, "paiement");
      return { ok: true, client: `${c.first} ${c.last}`, email: c.email, type: kind, montant: eur(amount), lien: link.url, avertissement: "Lien de démonstration : aucun paiement réel." };
    },
  },
  {
    name: "voir_offre", title: "Fiche complète d'un hôtel / d'une offre", annotations: RO,
    description: "Toute la fiche d'un hôtel telle que le site l'affiche : description, inclus et exclus, services, photos, parcours proches, tarifs par période, chambres, carte du parcours trou par trou, GPS. À lire avant de la modifier avec publier_offre ou carte_parcours.",
    inputSchema: S({ offre: str("Identifiant ou nom de l'hôtel") }, ["offre"]),
    run: async (a) => offerFull(await findOffer(a.offre)),
  },
  {
    name: "carte_parcours", title: "Carte du parcours trou par trou", annotations: RW,
    description: "Enregistre la vraie carte de score du parcours principal d'un hôtel (le premier des « parcours à proximité ») : par, longueur en mètres, handicap et description de chaque trou. Le site remplace alors son plan indicatif par ces données dans la section « Le parcours trou par trou » de la fiche hôtel (pastilles des trous, fiche du trou avec schéma, carte de score repliable), sans toucher au design. Méthode : 1) voir_offre pour connaître le parcours et la carte actuelle ; 2) chercher la carte de score officielle (site du golf : « scorecard », « hole by hole », « course guide »), à défaut une source fiable (GolfPass, 1golf.eu) ; 3) convertir les yards en mètres (× 0,9144, arrondi) ; prendre les départs dont la longueur totale correspond à celle affichée dans les parcours à proximité (sinon blancs ou jaunes messieurs) et l'indiquer dans depart ; 4) description : une ou deux phrases en français par trou, tirées du guide officiel, sans rien inventer (laisser vide si le guide n'existe pas : le site affiche alors « Par 4 de 365 m, handicap 5… »). Le schéma du trou se dessine d'après la description : écrire « dog-leg vers la gauche / vers la droite », le nombre de bunkers en chiffres (« 3 bunkers »), et les mots eau, lac, ruisseau, mer quand l'eau est en jeu. Ne jamais inventer un chiffre : si un trou manque, ne pas enregistrer la carte. supprimer: true revient au plan indicatif.",
    inputSchema: S({
      offre: str("Identifiant ou nom de l'hôtel"), parcours: str("Nom du parcours décrit"), architecte: str(""), ouverture: int("Année d'ouverture"),
      trous: { type: "array", description: "Les trous dans l'ordre (9 ou 18)", items: S({ n: int("Numéro"), par: int("3, 4 ou 5"), longueur_m: int("Depuis les départs habituels (jaunes / blancs), en mètres"), handicap: int("Difficulté 1 à 18"), description: str("Une ou deux phrases sur la stratégie du trou") }, ["n", "par", "longueur_m"]) },
      source: str("Adresse où les données ont été trouvées (la plus officielle)"), sources: { type: "array", items: { type: "string" }, description: "Toutes les adresses utilisées (carte de score, guide trou par trou…), affichées en lien sur le site" }, depart: str("Départs utilisés pour les distances, ex. « départs blancs »"), supprimer: { type: "boolean" },
    }, ["offre"]),
    run: async (a) => {
      const o = await findOffer(a.offre);
      if (a.supprimer) {
        await sql`update age_offers set extra = coalesce(extra, '{}'::jsonb) - 'card' where id = ${o.id}`;
        await log(`Claude a retiré la carte du parcours de ${o.name} (retour au plan indicatif)`, null, "offre");
        return { ok: true, offre: o.name, carte: "supprimée" };
      }
      const H = a.trous ?? [];
      if (![9, 18].includes(H.length)) throw new Error(`Il faut 9 ou 18 trous (reçu ${H.length}).`);
      H.forEach((h: any, i: number) => { if (h.n !== i + 1) throw new Error(`Les trous doivent être numérotés de 1 à ${H.length} dans l'ordre (trou ${i + 1} reçu comme ${h.n}).`); if (![3, 4, 5, 6].includes(h.par)) throw new Error(`Trou ${h.n} : par ${h.par} invalide.`); if (!(h.longueur_m > 50 && h.longueur_m < 700)) throw new Error(`Trou ${h.n} : longueur ${h.longueur_m} m invraisemblable.`); });
      const hc = H.map((h: any) => h.handicap).filter((x: any) => x != null);
      if (hc.length && H.length === 18 && (hc.length !== 18 || new Set(hc).size !== 18 || hc.some((x: number) => x < 1 || x > 18))) throw new Error("Les handicaps doivent aller de 1 à 18, chacun une seule fois (ou être tous omis).");
      const card = { course: a.parcours ?? (o.extra?.courses?.[0] ? parseCourse(o.extra.courses[0]).nom : o.name), architect: a.architecte ?? "", opened: a.ouverture ?? null, par: H.reduce((s: number, h: any) => s + h.par, 0), length: H.reduce((s: number, h: any) => s + h.longueur_m, 0), holes: H.map((h: any) => ({ n: h.n, par: h.par, m: h.longueur_m, hcp: h.handicap ?? null, desc: h.description ?? "" })), source: a.source ?? a.sources?.[0] ?? "", sources: [...new Set([a.source, ...(a.sources ?? [])].filter(Boolean))], tee: a.depart ?? "", updated: new Date().toISOString().slice(0, 10) };
      await sql`update age_offers set extra = coalesce(extra, '{}'::jsonb) || ${sql.json({ card })} where id = ${o.id}`;
      await log(`Claude a enregistré la carte du parcours ${card.course} (${o.name}) : par ${card.par}, ${card.length} m`, null, "offre");
      return { ok: true, offre: o.name, parcours: card.course, par: card.par, longueur: `${card.length} m`, trous: H.length };
    },
  },
  {
    name: "textes_site", title: "Textes du site", annotations: RW,
    description: "Lit ou modifie les textes du site public (titres, accroches, bandeaux, sections de la page d'accueil, FAQ, coordonnées…) sans toucher au code ni au design. Sans cle : liste les textes modifiables avec leur valeur actuelle. Avec cle et valeur : remplace ce texte (valeur null ou retablir: true pour revenir au texte d'origine). Le site change aussitôt.",
    inputSchema: S({ cle: str("Clé du texte, ex. accueil.titre (voir la liste sans cle)"), valeur: { description: "Nouveau texte (ou liste / objet pour les blocs structurés)" }, retablir: { type: "boolean", description: "Revenir au texte d'origine" }, chercher: str("Filtrer la liste par mot") }),
    run: async (a) => {
      await ensureContent();
      const rows = await sql`select key, value, who, updated_at from age_content`;
      const cur = Object.fromEntries(rows.map((r: any) => [r.key, r]));
      const DEF: Record<string, any> = (core as any).TEXTS ?? {};
      if (!a.cle) {
        const keys = [...new Set([...Object.keys(DEF), ...Object.keys(cur)])].sort();
        const q = a.chercher ? nrm(a.chercher) : "";
        return keys.filter((k) => !q || nrm(`${k} ${JSON.stringify(cur[k]?.value ?? DEF[k])}`).includes(q)).map((k) => ({ cle: k, valeur: cur[k]?.value ?? DEF[k], modifie: !!cur[k], par: cur[k]?.who ?? undefined }));
      }
      if (Object.keys(DEF).length && !(a.cle in DEF) && !(a.cle in cur)) throw new Error(`Clé « ${a.cle} » inconnue. Appelez textes_site sans cle pour voir la liste.`);
      if (a.retablir || a.valeur === null) {
        await sql`delete from age_content where key = ${a.cle}`;
        await log(`Claude a rétabli le texte d'origine « ${a.cle} »`, null, "site");
        return { ok: true, cle: a.cle, valeur: DEF[a.cle] ?? null };
      }
      if (a.valeur === undefined) return { cle: a.cle, valeur: cur[a.cle]?.value ?? DEF[a.cle], modifie: !!cur[a.cle] };
      await sql`insert into age_content (key, value, who) values (${a.cle}, ${sql.json(a.valeur)}, ${me().who}) on conflict (key) do update set value = excluded.value, who = excluded.who, updated_at = now()`;
      await log(`Claude a modifié le texte du site « ${a.cle} »`, null, "site");
      return { ok: true, cle: a.cle, avant: cur[a.cle]?.value ?? DEF[a.cle], apres: a.valeur };
    },
  },
  {
    name: "lister_offres", title: "Lister les offres", annotations: RO,
    description: "Les offres spéciales publiées sur le site, avec leur prix et leur date d'expiration (y compris les expirées).",
    inputSchema: S({ expirees_seulement: { type: "boolean" } }),
    run: async (a) => {
      const os = await sql`select * from age_offers order by until`;
      const today = iso(new Date());
      return os.filter((o: any) => !a.expirees_seulement || (o.until && iso(new Date(o.until)) < today)).map((o: any) => ({ id: o.id, offre: o.name, lieu: o.place, destination: o.dest, prix: `${eur(num(o.price) as number)} / golfeur`, nuits: o.nights, golf: o.golf, formule: o.board, inclus: o.inclus ?? undefined, etiquette: o.tag, sejours_du: o.valid_from ? fmtD(d10(o.valid_from)) : undefined, sejours_au: o.valid_to ? fmtD(d10(o.valid_to)) : undefined, en_vente_jusqu_au: o.until ? fmtD(d10(o.until)) : "—", lien_hotel: o.url ?? undefined, description: o.description ?? undefined, en_ligne: o.published && (!o.until || d10(o.until)! >= today) }));
    },
  },
  {
    name: "publier_offre", title: "Modifier ou créer une offre", annotations: RW,
    description: "Met à jour la fiche complète d'un hôtel / d'une offre du site, ou la crée si l'id n'existe pas : prix, nuits, dates, description, inclus et exclus, étoiles, services, photos, parcours proches, tarifs par période, types de chambres, coordonnées GPS, étiquette, publication. id accepte aussi le nom de l'hôtel pour une offre existante. Les listes remplacent la liste existante : lire d'abord voir_offre. Le site public et le Studio changent aussitôt. publiee=false retire l'offre du site.",
    inputSchema: S(OFFER_PROPS, ["id"]),
    run: async (a) => {
      const patch = offerPatch(a), extra = offerExtra(a);
      let ex = await sql`select * from age_offers where id = ${a.id}`;
      if (!ex.length && !a.destination) ex = [await findOffer(a.id)];
      if (ex.length) {
        a = { ...a, id: ex[0].id };
        if (!Object.keys(patch).length && !Object.keys(extra).length) throw new Error("Rien à modifier.");
        if (Object.keys(patch).length) await sql`update age_offers set ${sql(patch)} where id = ${a.id}`;
        if (Object.keys(extra).length) await sql`update age_offers set extra = coalesce(extra, '{}'::jsonb) || ${sql.json(extra)} where id = ${a.id}`;
        await log(`Claude a mis à jour l'offre ${ex[0].name}`, null, "offre");
      } else {
        if (!patch.name || !patch.dest || !patch.price) throw new Error("Pour créer une offre : nom, destination et prix sont nécessaires.");
        await sql`insert into age_offers ${sql({ id: a.id, place: DN(patch.dest), nights: 7, img: DEST[patch.dest]?.img ?? "hero", published: true, ...patch, extra: sql.json(extra) })}`;
        await log(`Claude a publié une nouvelle offre : ${patch.name}`, null, "offre");
      }
      return { ok: true, offre: offerFull((await sql`select * from age_offers where id = ${a.id}`)[0]) };
    },
  },
  {
    name: "modifier_prix", title: "Modifier le prix d'une offre", annotations: RW,
    description: "Change le prix « à partir de » (et si besoin la date de fin) d'une offre du site ; le tableau des périodes et tarifs suit. Le site public change aussitôt.",
    inputSchema: S({ offre: str("Identifiant ou nom de l'hôtel"), prix: { type: "number", description: "Nouveau prix à partir de, par golfeur" }, jusqu_au: str("Nouvelle date de fin AAAA-MM-JJ") }, ["offre", "prix"]),
    run: async (a) => {
      const o = [await findOffer(a.offre)];
      if (!(a.prix > 0)) throw new Error("Le prix doit être positif.");
      const before = num(o[0].price) as number;
      const periods = (o[0].extra?.periods ?? []).map((p: any) => (Number(p.price) === before ? { ...p, price: a.prix } : p));
      await sql`update age_offers set ${sql(a.jusqu_au ? { price: a.prix, until: dateArg(a.jusqu_au, "jusqu_au") } : { price: a.prix })}, extra = coalesce(extra, '{}'::jsonb) || ${sql.json({ periods })} where id = ${o[0].id}`;
      await log(`Claude a changé le prix de ${o[0].name} : ${eur(before)} → ${eur(a.prix)}`, null, "offre");
      return { ok: true, offre: o[0].name, avant: eur(before), apres: eur(a.prix), jusqu_au: a.jusqu_au ? fmtD(a.jusqu_au) : undefined };
    },
  },
  {
    name: "importer_offres", title: "Importer des offres en lot", annotations: RW,
    description: "Crée ou met à jour plusieurs offres d'un coup, par exemple après avoir lu le site d'un partenaire ou un tableau d'offres. Une offre est reconnue par son id, sinon par son nom ; les nouvelles reçoivent un id. Indiquer aussi retirer_absentes pour dépublier les offres qui ne sont plus dans la liste.",
    inputSchema: S({
      offres: { type: "array", description: "Les offres, mêmes champs que publier_offre", items: { type: "object", properties: OFFER_PROPS, additionalProperties: false } },
      retirer_absentes: { type: "boolean", description: "Dépublier les offres actuelles qui ne figurent pas dans la liste" },
    }, ["offres"]),
    run: async (a) => {
      const done: string[] = [], created: string[] = [], seen = new Set<string>();
      for (const o of a.offres) {
        const patch = offerPatch(o), extra = offerExtra(o);
        let ex = o.id ? (await sql`select * from age_offers where id = ${o.id}`)[0] : null;
        if (!ex && o.nom) ex = (await sql`select * from age_offers`).find((x: any) => nrm(x.name) === nrm(o.nom));
        if (ex) {
          if (Object.keys(patch).length) await sql`update age_offers set ${sql(patch)} where id = ${ex.id}`;
          if (Object.keys(extra).length) await sql`update age_offers set extra = coalesce(extra, '{}'::jsonb) || ${sql.json(extra)} where id = ${ex.id}`;
          done.push(ex.name); seen.add(ex.id);
        } else {
          if (!patch.name || !patch.dest || !patch.price) throw new Error(`Offre « ${o.nom ?? o.id} » : nom, destination et prix sont nécessaires pour la créer.`);
          const n = await sql`select coalesce(max((regexp_match(id, '^o(\\d+)$'))[1]::int), 0) + 1 as n from age_offers`;
          const id = o.id ?? `o${n[0].n}`;
          await sql`insert into age_offers ${sql({ id, place: DN(patch.dest), nights: 7, img: DEST[patch.dest]?.img ?? "hero", published: true, ...patch, extra: sql.json(extra) })}`;
          created.push(patch.name); seen.add(id);
        }
      }
      let retirees: string[] = [];
      if (a.retirer_absentes) {
        const gone = await sql`update age_offers set published = false where published and not (id in ${sql([...seen, "__"])}) returning name`;
        retirees = gone.map((g: any) => g.name);
      }
      await log(`Claude a importé ${a.offres.length} offre${a.offres.length > 1 ? "s" : ""} (${created.length} nouvelle${created.length > 1 ? "s" : ""}${retirees.length ? `, ${retirees.length} retirée${retirees.length > 1 ? "s" : ""}` : ""})`, null, "offre");
      return { ok: true, mises_a_jour: done, creees: created, retirees };
    },
  },
  {
    name: "voir_facture", title: "Voir ou télécharger une facture", annotations: RO,
    description: "La facture (ou le devis, ou le carnet de voyage) d'un voyage telle que le client la voit : numéro, lignes, total, acomptes réglés, reste à payer, mentions légales, et le lien pour l'ouvrir ou la télécharger en PDF.",
    inputSchema: S({ voyage: str("Référence ou nom du client"), document: str("facture (par défaut), devis ou carnet", { enum: ["facture", "devis", "carnet"] }) }, ["voyage"]),
    run: async (a) => {
      const t = await findTrip(a.voyage);
      const c = await clientById(t.clientId);
      const kind = a.document ?? "facture";
      const lines = linesOf(t), total = totalOf(lines), paid = paidOf(t);
      const num = kind === "facture" ? t.id.replace("AGE", "FA") : kind === "devis" ? t.id.replace("AGE", "DV") : t.id;
      return {
        document: kind, numero: num, date: fmtD(t.created.slice(0, 10)), client: `${c.first} ${c.last}`, email: c.email,
        voyage: `${t.hotel}, ${DN(t.dest)} · ${fmtD(t.start)} → ${fmtD(iso(addDays(parse(t.start), t.nights)))} · ${t.pax.g} golfeur${t.pax.g > 1 ? "s" : ""}${t.pax.n ? ` + ${t.pax.n}` : ""}`,
        lignes: kind === "carnet" ? undefined : lines.map((l: any, i: number) => `${i + 1}. ${l[0]}${l[1] ? ` (${l[1]})` : ""} : ${l[2]} × ${eur(l[3])} = ${eur(l[2] * l[3])}`),
        programme: kind === "carnet" ? t.days.map((d: any) => `${fmtD(d.d)} : ${d.t}${d.tee ? ` (départ ${d.tee})` : ""}`) : undefined,
        total_ttc: eur(total),
        reglements: kind === "facture" ? t.payments.map((p: any) => `${p.kind} du ${fmtD(p.at.slice(0, 10))} : − ${eur(p.amount)} (${p.method})`) : undefined,
        acompte: kind === "devis" ? payOut(t).acompte : undefined, solde: kind === "devis" ? payOut(t).solde : undefined,
        ...(kind === "carnet" ? {} : resteOut(total, paid)),
        echeance_solde: fmtD(dueOf(t)),
        signature: kind === "devis" ? (t.signed ? `Signé en ligne le ${fmtD(t.signed.at.slice(0, 10))} par ${t.signed.name}` : "En attente de signature") : undefined,
        mentions: "TVA sur la marge, régime particulier des agences de voyages. Garantie financière et assurance RCP.",
        lien: docUrl(t.id, kind) ?? "Le lien de téléchargement sera disponible quand le site publiera ses documents.",
        pour_modifier: kind === "carnet" ? "modifier_voyage" : "modifier_facture",
      };
    },
  },
  {
    name: "equipe", title: "L'équipe et qui a fait quoi", annotations: RO,
    description: "Les membres de l'équipe (Stéphane, Sophie, Christie, Steve), leurs dossiers en cours et ce que chacun a fait récemment, dans le Studio ou via Claude.",
    inputSchema: S({ personne: str("stephane, sophie, christie ou steve (sinon toute l'équipe)"), jours: int("Période en jours (7 par défaut)") }),
    run: async (a) => {
      const ts = await team();
      const pick = a.personne ? ts.filter((t: any) => t.id === norm(a.personne) || norm(t.n) === norm(a.personne)) : ts;
      if (!pick.length) throw new Error(`Personne inconnue : ${a.personne}. Équipe : ${ts.map((t: any) => t.n).join(", ")}.`);
      const since = new Date(Date.now() - (a.jours ?? 7) * 86400_000).toISOString();
      const trips = await loadTrips(sql`status not in ('termine','annule')`);
      const out = [];
      for (const t of pick) {
        const acts = await sql`select * from age_activity where who = ${t.id} and at >= ${since} order by at desc limit 15`;
        const cnt = (await sql`select count(*)::int as n from age_activity where who = ${t.id} and at >= ${since}`)[0].n;
        const mine = trips.filter((x: any) => x.advisor === t.id);
        out.push({ nom: t.n, role: t.r, dossiers_en_cours: mine.map((x: any) => `${x.id} · ${x.hotel} · ${SL[x.status]}`), actions: cnt, dernieres_actions: acts.map(actLine) });
      }
      const me_ = me();
      return { connecte_en_tant_que: me_.n, equipe: out };
    },
  },
  {
    name: "inviter_membre", title: "Ajouter un membre de l'équipe", annotations: RW,
    description: "Ajoute une personne à l'équipe d'A Golfing Experience (ou lui donne une nouvelle adresse si elle existe déjà) et renvoie son adresse personnelle de connecteur Claude, avec la marche à suivre pour la connecter. Ses actions via Claude seront signées à son nom.",
    inputSchema: S({ prenom: str("Prénom affiché"), role: str("Rôle, ex. Réservations"), identifiant: str("Identifiant court (par défaut le prénom sans accents)"), nouvelle_adresse: { type: "boolean", description: "Pour un membre existant : remplacer son adresse (l'ancienne cesse de fonctionner)" }, confirmer: { type: "boolean", description: "Obligatoire pour renouveler l'adresse d'une autre personne" } }, ["prenom"]),
    run: async (a) => {
      const id = norm(a.identifiant ?? a.prenom).replace(/[^a-z0-9]+/g, "-");
      const ex = (await sql`select * from age_team where id = ${id}`)[0];
      if (ex && !a.nouvelle_adresse) throw new Error(`${ex.n} fait déjà partie de l'équipe. Pour lui donner une nouvelle adresse, mettre nouvelle_adresse à true.`);
      if (ex && me().who !== id && a.confirmer !== true) throw new Error(`Attention : renouveler l'adresse de ${ex.n} coupe immédiatement son connecteur Claude actuel. Demandez confirmation, puis rappelez avec confirmer: true.`);
      const bytes = crypto.getRandomValues(new Uint8Array(18));
      const key = `age_mcp_${id.slice(0, 3)}_${btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" } as any)[c])}`;
      if (ex) await sql`update age_team set mcp_key = ${key} where id = ${id}`;
      else await sql`insert into age_team ${sql({ id, n: a.prenom, r: a.role ?? null, c: "#1652a8", mcp_key: key, pos: 10 })}`;
      teamAt = 0;
      await log(`Claude a ${ex ? "renouvelé l'accès de" : "ajouté à l'équipe"} ${a.prenom}`, null, "equipe");
      const urlMcp = `${CFG.mcp_base || `${Deno.env.get("SUPABASE_URL") ?? ""}/functions/v1/agolfing-mcp/mcp`}?key=${key}`;
      return {
        ok: true, membre: a.prenom, adresse_connecteur: urlMcp,
        marche_a_suivre: [
          "Dans Claude : Paramètres → Connecteurs → Ajouter un connecteur personnalisé.",
          "Nom : A Golfing Experience. Adresse : coller l'adresse ci-dessus. Laisser l'authentification vide.",
          "Dans une conversation, activer le connecteur A Golfing Experience (menu des outils).",
          "Conseillé : connecter aussi Microsoft 365 (agenda Outlook, OneDrive, SharePoint) dans les connecteurs de Claude.",
          "Cette adresse est personnelle : ne pas la partager. En cas de perte, redemander une nouvelle adresse.",
        ],
      };
    },
  },
  {
    name: "activite_recente", title: "Journal : qui a fait quoi", annotations: RO,
    description: "Le journal de l'agence : demandes, signatures, paiements, messages, modifications, avec qui les a faites (client, membre de l'équipe dans le Studio, ou membre de l'équipe via Claude).",
    inputSchema: S({ nombre: int("Combien d'évènements (20 par défaut)"), voyage: str("Limiter à un voyage"), personne: str("Limiter à un membre de l'équipe") }),
    run: async (a) => {
      await team();
      const n = a.nombre ?? 20;
      const rows = a.voyage ? await sql`select * from age_activity where trip_id = ${(await findTrip(a.voyage)).id} order by at desc limit ${n}`
        : a.personne ? await sql`select * from age_activity where who = ${norm(a.personne)} order by at desc limit ${n}`
        : await sql`select * from age_activity order by at desc limit ${n}`;
      return rows.map(actLine);
    },
  },
  {
    name: "reinitialiser_demo", title: "Réinitialiser les données de démonstration", annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    description: "Efface toutes les données et recharge les clients, voyages et offres de démonstration (dates recalées sur aujourd'hui). À n'utiliser que si on le demande explicitement.",
    inputSchema: S({ confirmer: { type: "boolean", description: "Doit valoir true" } }, ["confirmer"]),
    run: async (a) => {
      if (a.confirmer !== true) throw new Error("Confirmation requise.");
      await reseed();
      return { ok: true, message: "Données de démonstration rechargées." };
    },
  },
];

// ---------- gestion : fournisseurs et contrats, CRM fournisseurs, marges, groupes, tâches, comptabilité (gestion.ts) ----------
const GEST = makeGestion({
  sql, me, actor, loadTrips, findTrip, findClient, linesOf, totalOf, team, mail, DEST, eur, fmtD,
  cfg: () => CFG, apiBase: () => (CFG.mcp_base ? CFG.mcp_base.replace(/\/mcp\/?$/, "") : "https://sdeaihcpcqbqxrrbrxmx.supabase.co/functions/v1/agolfing-mcp"),
});
TOOLS.push(...GEST.tools);

// ---------- structure du site : destinations, rubriques, pages, menus, suppressions (site.ts) ----------
const SITE = makeSite({ sql, log, me, nrm, need, findOffer, findClient, team, resetTeam: () => { teamAt = 0; }, DEST, S, str, int });
TOOLS.push(...SITE.tools);

// ---------- le journal (blog SEO) : rédiger, publier, auditer les articles (blog.ts) ----------
const BLOG = makeBlog({ sql, log, me, need, DEST, S, str, int,
  siteUrl: () => String(CFG.site_url || "https://u8tscared.github.io/agolfingexperience/").replace(/[?#].*$/, "").replace(/index\.html$/, "") });
TOOLS.push(...BLOG.tools);

// ---------- Mars, le logiciel de réservation actuel de l'agence : lecture seule (mars.ts) ----------
const MARS = makeMars();
TOOLS.push(...MARS.tools);

async function cfgFrom(a: any) {
  let o: any = null;
  if (a.offre) o = await findOffer(a.offre);
  const dest = o?.dest ?? destOf(a.destination);
  if (!dest || !DEST[dest]) throw new Error("Indiquez une offre (identifiant ou nom de l'hôtel) ou une destination parmi : " + DEST_HELP());
  for (const k of ["golfeurs", "nuits", "parcours"]) if (a[k] !== undefined && !(a[k] >= 1)) throw new Error(`${k} doit être au moins 1.`);
  if (a.accompagnants !== undefined && a.accompagnants < 0) throw new Error("accompagnants ne peut pas être négatif.");
  const price = o ? num(o.price) as number : a.prix_base ?? (a.lignes?.length ? 0 : undefined);
  if (price === undefined) throw new Error("Prix de base par golfeur manquant (prix_base).");
  const nights = a.nuits ?? o?.nights ?? 7;
  return {
    dest, hotel: a.hotel ?? o?.name ?? "Hôtel à confirmer", img: o?.img ?? DEST[dest].img, offerId: o?.id ?? null,
    nights, tours: a.parcours ?? Math.min(nights, parseInt(o?.golf) || 5), std: a.standing ?? "5", pax: { g: a.golfeurs ?? 2, n: a.accompagnants ?? 0 },
    room: a.chambre ?? "double", board: o?.board ?? "Logement et petit-déjeuner",
    basePP: o && o.nights === 3 ? price * 7 / 3 * 0.62 : price,
    opts: { transfer: a.transferts === false ? 0 : 1, cart: a.voiturettes ? 1 : 0, flights: a.vols ? 1 : 0, insurance: a.assurance ? 1 : 0 },
    ...roomOf(o, a.type_chambre),
    ...(o ? offerPricing(o) : {}), start: a.depart,
  };
}
// comme cfgOf_ du site : green fees compris, prix et périodes de l'offre pour que quote() applique le tarif de la date de départ
const PRICING = ["incl", "price", "validFrom", "validTo", "periods"];
function offerPricing(o: any) {
  const N = +o.nights || 7;
  return {
    incl: Math.min(N, /illimit/i.test(o.golf || "") ? N : parseInt(o.golf) || 5), price: num(o.price),
    validFrom: d10(o.valid_from) ?? "", validTo: d10(o.valid_to) ?? d10(o.until) ?? "",
    periods: (o.extra?.periods ?? []).filter((p: any) => p && p.from && p.to && +p.price > 0),
  };
}
// type de chambre d'une offre (offer.rooms) : nom et supplément, pour quote()
function roomOf(o: any, q: unknown) {
  if (!q) return {};
  const rooms = o?.extra?.rooms ?? [];
  if (!rooms.length) return { roomType: String(q), roomSupp: 0 };
  const n = nrm(q), r = rooms.find((x: any) => nrm(x.name) === n) ?? rooms.find((x: any) => nrm(x.name).includes(n) || n.includes(nrm(x.name)));
  if (!r) throw new Error(`Chambre « ${q} » inconnue pour ${o.name}. Chambres : ${rooms.map((x: any) => x.name).join(", ")}.`);
  return { roomType: r.name, roomSupp: Number(r.supp) || 0 };
}

// ---------- données de démonstration ----------
async function reseed() {
  const s = seed();
  await sql.begin(async (tx: any) => {
    await tx`delete from age_activity`; await tx`delete from age_emails`; await tx`delete from age_messages`; await tx`delete from age_payments`;
    await tx`delete from age_trip_lines`; await tx`delete from age_trips`; await tx`delete from age_offers`; await tx`delete from age_clients`;
    const ck = ["id", "first", "last", "email", "phone", "city", "idx", "group", "confirmed", "since", "pw"];
    for (const c of s.clients) await tx`insert into age_clients ${tx({ extra: tx.json(Object.fromEntries(Object.entries(c).filter(([k]) => !ck.includes(k)))), id: c.id, first: c.first, last: c.last, email: c.email, phone: c.phone, city: c.city, idx: c.idx || "", is_group: !!c.group, confirmed: true, since: c.since, pw_hash: await hash(c.id, c.pw) })}`;
    for (const o of s.offers) await tx`insert into age_offers ${tx(offerRow({ ...o, published: true }))}`;
    for (const t of s.trips) {
      await tx`insert into age_trips ${tx({ id: t.id, client_id: t.clientId, dest: t.dest, hotel: t.hotel, img: t.img, offer_id: t.offerId, start: t.start, nights: t.nights, tours: t.tours, std: t.std, pax: tx.json(t.pax), room: t.room, board: t.board, base_pp: t.basePP, opts: tx.json(t.opts), days: tx.json(t.days), total: t.total, status: t.status, advisor: t.advisor, signed: t.signed ? tx.json(t.signed) : null, callback: t.callback ? tx.json(t.callback) : null, created: t.created })}`;
      for (const p of t.payments) await tx`insert into age_payments ${tx({ id: p.id, trip_id: t.id, kind: p.kind, amount: p.amount, method: p.method, at: p.at })}`;
      for (const m of t.messages) await tx`insert into age_messages ${tx({ trip_id: t.id, from: m.from, who: m.who ?? null, text: m.text, at: m.at })}`;
    }
    for (const e of s.emails) await tx`insert into age_emails ${tx({ id: e.id, trip_id: e.tripId ?? null, client_id: e.clientId, kind: e.kind, at: e.at })}`;
    for (const a of [...s.activity].reverse()) await tx`insert into age_activity ${tx({ trip_id: a.tripId ?? null, k: a.k, text: a.text, at: a.at })}`;
    // données plus riches pour Claire, comme le mode démo du site (assets/store.js)
    const tr = s.trips.find((x: any) => x.id === "AGE-27-0142"), d = (n: number) => iso(addDays(today(), n));
    const pf = { ...PF0, idx: 18.4, hist: [[-340, 21.6], [-270, 20.9], [-200, 20.2], [-130, 19.5], [-60, 18.9], [-12, 18.4]].map(([n, v]) => ({ d: d(n), v })), club: "Golf Club de Lyon", freq: "semaine", style: ["links", "mer"], tee: "matin", cart: 1, rent: 0, hand: "droitier", bed: "double", floor: "haut", view: "golf", diet: [], dietNone: 1, allergy: "", nong: 0, kids: 0, occ: "anniv", occDate: tr ? iso(addDays(parse(tr.start), 3)) : "", air: "LYS", cls: "eco" };
    await tx`update age_clients set extra = coalesce(extra, '{}'::jsonb) || ${tx.json({ pf, level: "Index 20 à 10", when: "matin" })} where id = 'c1'`;
    if (tr) {
      const tue = tr.days.find((x: any, i: number) => i > 0 && i < tr.days.length - 1 && parse(x.d).getDay() === 2) || tr.days[2];
      await tx`update age_trips set extra = coalesce(extra, '{}'::jsonb) || ${tx.json({
        travellers: ["", "Philippe Martin"],
        fl: { by: "client", out: { from: "LYS", to: "FAO", dep: "10:05", arr: "11:15", no: "" }, back: { from: "FAO", to: "LYS", dep: "13:20", arr: "16:30", no: "" } },
        events: [{ d: tue.d, h: "20:30", k: "diner", t: "Dîner à la Casa Velha", p: "Table en terrasse pour deux", s: "ok" }],
      })} where id = ${tr.id}`;
    }
  });
  await GEST.reseed(seed().trips);
}

// ---------- API du site ----------
async function siteSync(body: any) {
  const up = body ?? {};
  for (const c of up.clients ?? []) {
    const known = ["id", "first", "last", "email", "phone", "city", "idx", "group", "confirmed", "since", "pw"];
    const extra = Object.fromEntries(Object.entries(c).filter(([k]) => !known.includes(k)));
    const row: any = { id: c.id, first: c.first, last: c.last, email: c.email, phone: c.phone ?? "", city: c.city ?? "", idx: c.idx ?? "", is_group: !!c.group, confirmed: !!c.confirmed, since: c.since ?? new Date().toISOString(), extra: sql.json({ ...extra, ...(typeof c.confirmed === "string" ? { confirmedAt: c.confirmed } : {}) }) };
    if (c.pw) row.pw_hash = await hash(c.id, c.pw);
    await sql`insert into age_clients ${sql(row)} on conflict (id) do update set ${sql(row, Object.keys(row).filter((k) => k !== "id" && k !== "since"))}`;
  }
  for (const o of up.offers ?? []) {
    const row = offerRow(o);
    await sql`insert into age_offers ${sql(row)} on conflict (id) do update set ${sql(row, Object.keys(row).filter((k) => k !== "id"))}`;
  }
  for (const id of up.deleteOffers ?? []) await sql`delete from age_offers where id = ${id}`;
  for (const t of up.trips ?? []) {
    const knownT = ["id", "clientId", "dest", "hotel", "img", "offerId", "start", "nights", "tours", "std", "pax", "room", "board", "basePP", "opts", "days", "total", "status", "advisor", "signed", "callback", "created", "payments", "messages", "invoiceLines", "notes"];
    const extraT = Object.fromEntries(Object.entries(t).filter(([k]) => !knownT.includes(k)));
    const row: any = { extra: sql.json(extraT), id: t.id, client_id: t.clientId, dest: t.dest, hotel: t.hotel, img: t.img, offer_id: t.offerId ?? null, start: t.start, nights: t.nights, tours: t.tours, std: t.std, pax: sql.json(t.pax), room: t.room, board: t.board ?? null, base_pp: t.basePP, opts: sql.json(t.opts || {}), days: sql.json(t.days || []), total: t.total, status: t.status, advisor: t.advisor, signed: t.signed ? sql.json(t.signed) : null, callback: t.callback ? sql.json(t.callback) : null, created: t.created };
    await sql.begin(async (tx: any) => {
      await tx`insert into age_trips ${tx(row)} on conflict (id) do update set ${tx(row, Object.keys(row).filter((k) => k !== "id" && k !== "created"))}`;
      const pays = t.payments ?? [];
      await tx`delete from age_payments where trip_id = ${t.id}`;
      for (const p of pays) await tx`insert into age_payments ${tx({ id: p.id, trip_id: t.id, kind: p.kind, amount: p.amount, method: p.method ?? "Carte bancaire", at: p.at })}`;
      const have = await tx`select at from age_messages where trip_id = ${t.id}`;
      const seen = new Set(have.map((m: any) => new Date(m.at).toISOString()));
      for (const m of t.messages ?? []) if (!seen.has(new Date(m.at).toISOString())) await tx`insert into age_messages ${tx({ trip_id: t.id, from: m.from, who: m.who ?? null, text: m.text, at: m.at })}`;
      if (Array.isArray(t.invoiceLines)) {
        await tx`delete from age_trip_lines where trip_id = ${t.id}`;
        if (t.invoiceLines.length) await tx`insert into age_trip_lines ${tx(t.invoiceLines.map((l: any, i: number) => ({ trip_id: t.id, pos: i + 1, label: String(l[0]), detail: String(l[1] ?? ""), qty: Number(l[2]), unit: Number(l[3]) })))}`;
      } else if (t.invoiceLines === null) await tx`delete from age_trip_lines where trip_id = ${t.id}`;
    });
  }
  for (const e of up.emails ?? []) await sql`insert into age_emails ${sql({ id: e.id, trip_id: e.tripId ?? null, client_id: e.clientId ?? null, kind: e.kind, at: e.at })} on conflict (id) do nothing`;
  for (const a of up.activity ?? []) {
    // plusieurs onglets ouverts peuvent renvoyer la même entrée : une seule par instant et texte
    const dup = await sql`select 1 from age_activity where date_trunc('milliseconds', at) = date_trunc('milliseconds', ${a.at}::timestamptz) and text = ${a.text} limit 1`;
    if (!dup.length) await sql`insert into age_activity ${sql({ trip_id: a.tripId ?? null, k: a.k ?? "info", text: a.text, at: a.at, who: a.who ?? null, via: a.via ?? (a.who ? "studio" : "site") })}`;
  }
  if (up.entities) await SITE.syncSite(up.entities);
  if (up.content) await ensureContent();
  for (const [k, v] of Object.entries(up.content ?? {})) {
    if (v === null) await sql`delete from age_content where key = ${k}`;
    else await sql`insert into age_content (key, value, who) values (${k}, ${sql.json(v)}, ${up.who ?? null}) on conflict (key) do update set value = excluded.value, who = excluded.who, updated_at = now()`;
  }
  if (up.reset) await reseed();
  return { ok: true };
}

// ---------- MCP ----------
const INSTRUCTIONS = `Serveur de l'agence A Golfing Experience (voyages de golf sur mesure, Lyon et Angleterre).
Tu travailles pour l'équipe (Stéphane, Sophie, Christie, Steve) ; chaque personne a sa propre adresse de connecteur et ses actions sont signées à son nom dans le journal. Les données sont réelles et partagées en direct avec le site, l'espace client et l'admin : toute modification est visible aussitôt par le client.
- Commence par tableau_de_bord quand on te demande où en est l'agence.
- On peut désigner un voyage par sa référence (AGE-27-0142) ou par le nom du client.
- Avant de modifier une facture, regarde voir_voyage pour connaître les numéros de ligne, puis utilise modifier_facture.
- Les montants sont en euros TTC (TVA sur la marge). Par défaut acompte 30 % à la signature, solde 30 jours avant le départ ; conditions_paiement les adapte voyage par voyage, envoyer_lien_paiement envoie un lien (démonstration, aucun paiement réel).
- Le profil de jeu d'un client (index, préférences de parcours, chambre, régime, vols…) se lit et se modifie avec profil_joueur : sers-t'en pour personnaliser un devis.
- Pour les offres d'un site partenaire : lis la page, puis importer_offres (ou publier_offre pour une seule).
- Tout le contenu du site se modifie ici, sans code : fiches hôtel complètes (voir_offre puis publier_offre : photos, services, chambres, parcours proches, tarifs par période, GPS), carte du parcours trou par trou (carte_parcours : carte de score officielle, ou à défaut GolfPass / 1golf.eu, en mètres, avec handicaps, descriptions en français tirées du guide officiel, sources citées ; ne jamais inventer un chiffre) et textes du site (textes_site). Les listes envoyées remplacent les listes existantes : lis toujours la fiche avant.
- Structure du site aussi : destinations (créer un pays ou une région, la masquer), rubriques (thèmes d'offres), pages_site (vraies pages avec sections, brouillon puis publier) et menus_site (méga-menu principal et pied de page). Suppressions (supprimer_offre, supprimer_client, retirer_membre, pages) : uniquement avec confirmer: true après accord explicite de la personne ; préférer masquer quand c'est possible.
- Si un nom de client correspond à plusieurs voyages, l'outil liste les références : choisis la bonne ou demande, et n'agis jamais sur un voyage au hasard.
- Pour montrer une facture : voir_facture, et donne le lien de téléchargement.
- Réponds en français, de façon concise, et récapitule ce qui a changé (avant → après).${GESTION_INSTRUCTIONS}${BLOG_INSTRUCTIONS}${MARS_INSTRUCTIONS}`;

async function handleRpc(m: any) {
  const { id, method, params } = m;
  const ok = (result: any) => ({ jsonrpc: "2.0", id, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (id === undefined || id === null) return null; // notification
  switch (method) {
    case "initialize":
      return ok({
        protocolVersion: ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"].includes(params?.protocolVersion) ? params.protocolVersion : "2025-06-18",
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: "agolfing-experience", title: "A Golfing Experience", version: "1.0.0",
          // logo affiché par les clients MCP qui gèrent les icônes (spécification MCP 2025-11-25)
          websiteUrl: "https://u8tscared.github.io/agolfingexperience/",
          icons: [
            { src: "https://u8tscared.github.io/agolfingexperience/img/app-192.png", mimeType: "image/png", sizes: ["192x192"] },
            { src: "https://u8tscared.github.io/agolfingexperience/img/app-512.png", mimeType: "image/png", sizes: ["512x512"] },
          ],
        },
        instructions: INSTRUCTIONS,
      });
    case "ping": return ok({});
    case "tools/list":
      return ok({ tools: TOOLS.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations: { title, ...annotations } })) });
    case "resources/list": return ok({ resources: [] });
    case "prompts/list": return ok({ prompts: [] });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params?.name);
      if (!tool) return err(-32602, `Outil inconnu : ${params?.name}`);
      try {
        await SITE.syncDest().catch(() => {});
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
  const key = url.searchParams.get("key") ?? req.headers.get("x-age-key") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  try {
    await loadConfig();
    if (path.endsWith("/mcp")) {
      const member = (await team()).find((t: any) => t.mcp_key && t.mcp_key === key);
      if (!member && (!MCP_KEY || key !== MCP_KEY)) return json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Clé d'accès invalide" } }, 401);
      const ctx = member ? { who: member.id, n: member.n } : { who: "claude", n: "Claude" };
      if (req.method === "GET") return new Response("Flux SSE non proposé : utilisez POST.", { status: 405, headers: { Allow: "POST", ...CORS } });
      if (req.method === "DELETE") return new Response(null, { status: 204, headers: CORS });
      const body = await req.json();
      return await actor.run(ctx, async () => {
        if (Array.isArray(body)) {
          const out = (await Promise.all(body.map(handleRpc))).filter(Boolean);
          return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
        }
        const out = await handleRpc(body);
        return out ? json(out) : new Response(null, { status: 202, headers: CORS });
      });
    }
    // articles publiés du journal : public (ce sont des pages du site), lu par tools/build-blog.mjs
    if (path.endsWith("/api/blog") && req.method === "GET" && !url.searchParams.get("all")) return json(await BLOG.publicList(false));
    if (path.includes("/api/")) {
      if (!SITE_KEY || (key !== SITE_KEY && key !== MCP_KEY)) return json({ error: "Clé d'accès invalide" }, 401);
      if (path.endsWith("/api/state")) return json(await loadState());
      if (path.endsWith("/api/sync") && req.method === "POST") return json(await siteSync(await req.json()));
      if (path.endsWith("/api/login") && req.method === "POST") {
        const { email, pw } = await req.json();
        const c = (await sql`select * from age_clients where lower(email) = ${String(email ?? "").toLowerCase().trim()}`)[0];
        if (!c || !c.pw_hash || c.pw_hash !== await hash(c.id, String(pw ?? ""))) return json({ err: "Email ou mot de passe incorrect." });
        return json({ ok: clientOut(c) });
      }
      if (path.endsWith("/api/reset") && req.method === "POST") { await reseed(); return json({ ok: true }); }
      if (path.endsWith("/api/gestion")) return json(await GEST.loadG());
      if (path.endsWith("/api/blog")) return json(await BLOG.publicList(true));
      if (path.endsWith("/api/tool") && req.method === "POST") {
        const b = await req.json();
        const m = (await team()).find((t: any) => t.id === b.who);
        const bt = BLOG.tools.find((t: any) => t.name === String(b.name));
        if (bt) {
          try { return json({ ok: true, result: await actor.run(m ? { who: m.id, n: m.n } : { who: null, n: "Studio" }, () => bt.run(b.arguments ?? {})) }); }
          catch (e) { return json({ ok: false, error: (e as Error).message }); }
        }
        try { return json({ ok: true, result: await GEST.runTool(String(b.name), b.arguments ?? {}, m ? { who: m.id, n: m.n } : { who: null, n: "Studio" }) }); }
        catch (e) { return json({ ok: false, error: (e as Error).message }); }
      }
      if (path.endsWith("/api/export")) {
        const f = await GEST.exportFile(url);
        return new Response(f.body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${f.name}"`, ...CORS } });
      }
      if (path.endsWith("/api/team")) {
        const base = CFG.mcp_base || `${url.origin}${path.replace(/\/api\/team$/, "/mcp")}`;
        return json((await team()).map((t: any) => ({ id: t.id, n: t.n, r: t.r, c: t.c, mcp_url: t.mcp_key ? `${base}?key=${t.mcp_key}` : null })));
      }
    }
    return json({ name: "A Golfing Experience", mcp: "/mcp", api: ["/api/state", "/api/sync", "/api/login"] });
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});

// Connecteur Claude ↔ Mars (logiciel de réservation de l'agence, Mach Associates) — LECTURE SEULE.
// Le robot se connecte à Mars comme un navigateur (identifiant + mot de passe en secrets Supabase
// MARS_USER / MARS_PASSWORD), garde la session, lit les pages et rejoue les recherches et les rapports.
// Aucun outil n'enregistre quoi que ce soit dans Mars : on n'envoie que des recherches, des rapports
// et l'ouverture de lignes pour les lire (jamais « Ok », « Apply », « Save » ni « Delete »).
import { parseHTML } from "npm:linkedom@0.18.5";
import * as P from "./mars-parse.js";

type Tool = { name: string; title: string; description: string; inputSchema: any; annotations?: any; run: (a: any) => Promise<any> };
const RO = { readOnlyHint: true, openWorldHint: true };
const S = (props: Record<string, any>, required: string[] = []) => ({ type: "object", properties: props, required, additionalProperties: false });
const str = (description: string, extra: any = {}) => ({ type: "string", description, ...extra });
const int = (description: string) => ({ type: "integer", description });
const bool = (description: string) => ({ type: "boolean", description });
const DATE = (what: string) => str(`${what}, au format AAAA-MM-JJ`);

const env = (k: string) => (globalThis as any).Deno?.env.get(k) as string | undefined;
const BASE = () => (env("MARS_BASE") ?? "https://clientprod3.mars-on-the-net.com/age").replace(/\/+$/, "");
const doc = (html: string) => (parseHTML(html) as any).document;
// Garde-fou : seuls ces écrans peuvent recevoir un envoi de formulaire, et jamais avec un bouton d'enregistrement.
const POST_OK = [/\/Mars3\/Account\/Logon\.aspx$/, /\/Mars3\/BookingSearch\.aspx$/, /\/Mars3\/CASSearch\.aspx$/, /\/Mars3\/Reports\/Report\.aspx\?ReportName=[\w-]+$/, /\/Mars3\/Booking\.aspx\?BookingID=\d+&ProductTab=1$/];
const FORBIDDEN = /(Save|Delete|Ok$|Apply|Update|Insert|cmdOk|cmdApply|Confirm|Invoice|Payment|Refund|Email|Send|CloseBooking|Duplicate|New)/i;

// ---------- alerte « Mars a changé » ----------
// Levée quand un écran de Mars n'a plus la forme attendue (champ, tableau ou libellé disparu).
export const CHANGED = "⚠️ ATTENTION : la présentation de Mars a changé";
class MarsChanged extends Error { constructor(where: string, what: string) { super(`${CHANGED} (${where} : ${what}). Le connecteur doit être ajusté : prévenez Marceau.`); } }
const expect = (cond: unknown, where: string, what: string) => { if (!cond) throw new MarsChanged(where, what); };

// ---------- session ----------
const jar = new Map<string, string>();
let loggedIn = false;
let queue: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => { const p = queue.then(fn, fn); queue = p.catch(() => {}); return p; };

function keep(res: Response) {
  const list: string[] = (res.headers as any).getSetCookie?.() ?? [];
  for (const c of list) {
    const kv = c.split(";")[0]; const i = kv.indexOf("=");
    const k = kv.slice(0, i).trim(), v = kv.slice(i + 1).trim();
    if (!v || /expires=\w+, 0?1[- ]Jan[- ]1970/i.test(c)) jar.delete(k); else jar.set(k, v);
  }
}
async function http(url: string, body?: string) {
  let u = url, method = body ? "POST" : "GET", b = body;
  for (let hop = 0; hop < 8; hop++) {
    const r = await fetch(u, {
      method, body: b, redirect: "manual",
      headers: { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), "User-Agent": "Mozilla/5.0 (Claude AGE connecteur Mars)", Accept: "text/html", ...(b ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    });
    keep(r);
    const loc = r.headers.get("location");
    if (r.status >= 300 && r.status < 400 && loc) { await r.body?.cancel(); u = new URL(loc, u).toString(); method = "GET"; b = undefined; continue; }
    if (r.status >= 400) throw new Error(`Mars a répondu ${r.status} sur ${new URL(u).pathname}.`);
    return { url: u, html: await r.text() };
  }
  throw new Error("Mars redirige en boucle.");
}
const isLogon = (url: string, d: any) => /Logon\.aspx/i.test(url) || P.isLogonPage(d);

async function login() {
  const user = env("MARS_USER"), pw = env("MARS_PASSWORD");
  if (!user || !pw) throw new Error("La connexion à Mars n'est pas configurée : il faut les secrets MARS_USER et MARS_PASSWORD dans Supabase (Edge Functions › Secrets).");
  jar.clear(); loggedIn = false;
  const L = `${BASE()}/Mars3/Account/Logon.aspx`;
  const first = await http(L);
  const names0 = P.names(doc(first.html));
  expect(["txtUserName", "txtPassword", "cmdLogon"].every((k) => names0.includes(k)), "page de connexion", "champs identifiant / mot de passe");
  const f = new URLSearchParams(P.formState(doc(first.html)).filter(([k]: [string]) => k !== "chkUserName"));
  f.set("txtUserName", user); f.set("txtPassword", pw); f.set("cmdLogon", "Logon");
  const r = await http(L, f.toString());
  if (isLogon(r.url, doc(r.html))) throw new Error("Mars a refusé la connexion : vérifiez MARS_USER et MARS_PASSWORD.");
  loggedIn = true;
}
// Page lue (GET), avec reconnexion automatique si la session a expiré
async function page(path: string) {
  return serial(async () => {
    if (!loggedIn) await login();
    let r = await http(BASE() + path), d = doc(r.html);
    if (isLogon(r.url, d)) { await login(); r = await http(BASE() + path); d = doc(r.html); if (isLogon(r.url, d)) throw new Error("Session Mars perdue."); }
    return d;
  });
}
// Rejoue un écran : on part de `from` (document déjà lu) ou on le relit, on règle les champs (par fin de nom),
// puis on envoie avec un bouton de recherche ou un __EVENTTARGET autorisé.
async function submit(path: string, opt: { from?: any; set?: Record<string, string>; button?: [string, string]; target?: string }) {
  if (!POST_OK.some((re) => re.test(path))) throw new Error("Envoi refusé : écran non autorisé en lecture seule.");
  const target = opt.target ?? "";
  if (target && FORBIDDEN.test(target.split("$").pop() ?? "") && !/cmdItineraryEdit$/.test(target)) throw new Error(`Action refusée en lecture seule : ${target}`);
  return serial(async () => {
    if (!loggedIn) await login();
    let d0 = opt.from;
    if (!d0) { const r0 = await http(BASE() + path); d0 = doc(r0.html); if (isLogon(r0.url, d0)) { await login(); d0 = doc((await http(BASE() + path)).html); } }
    const f = new URLSearchParams(P.formState(d0));
    const all = P.names(d0);
    for (const [k, v] of Object.entries(opt.set ?? {})) { const n = all.find((x: string) => x.endsWith(k)); if (!n) throw new MarsChanged(path.split("?")[0].split("/").pop() ?? path, `champ « ${k} » absent`); f.set(n, v); }
    f.set("__EVENTTARGET", target); f.set("__EVENTARGUMENT", "");
    if (opt.button) { const n = all.find((x: string) => x.endsWith(opt.button![0])); if (!n || FORBIDDEN.test(opt.button[0])) throw new Error("Bouton refusé."); f.set(n, opt.button[1]); }
    const r = await http(BASE() + path, f.toString());
    const d = doc(r.html);
    if (isLogon(r.url, d)) { loggedIn = false; throw new Error("Session Mars expirée : relancez la demande."); }
    return d;
  });
}

// ---------- helpers métier ----------
const need = (v: unknown, what: string) => { if (v === undefined || v === null || String(v).trim() === "") throw new Error(`Il manque ${what}.`); return String(v).trim(); };
const isoIn = (v: unknown, what: string) => { const s = need(v, what); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`${what} doit être au format AAAA-MM-JJ (reçu « ${s} »).`); return s; };
const todayIso = () => new Date().toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const STATES: Record<string, string> = { tous: "-1", option: "1", devis: "1", confirme: "3", "confirmé": "3", solde: "4", "soldé": "4", annule: "6", "annulé": "6" };
const refOf = (v: unknown) => { const s = need(v, "la référence du dossier Mars (ex. 60747)").replace(/\D/g, ""); if (!s) throw new Error("Référence Mars invalide : un numéro comme 60747."); return s; };
const B = (id: string, tab: string) => `/Mars3/Booking.aspx?BookingID=${id}&ProductTab=${tab}`;
const cut = (s: unknown, n: number) => { const t = String(s ?? ""); return t.length > n ? t.slice(0, n) + "…" : t; };

let reportsCache: { at: number; list: { nom: string; titre: string; description: string }[] } | null = null;
async function reports() {
  if (reportsCache && Date.now() - reportsCache.at < 3600_000) return reportsCache.list;
  const d = await page("/Mars3/ReportsSearch.aspx");
  const list: any[] = [];
  for (const a of d.querySelectorAll("a")) {
    const m = /ReportName=([\w-]+)/.exec(a.getAttribute("href") || "");
    if (!m) continue;
    const td = a.closest("td");
    const desc = td ? P.clean(td.textContent).replace(P.clean(a.textContent), "").trim() : "";
    list.push({ nom: m[1], titre: P.clean(a.textContent), description: cut(desc, 220) });
  }
  reportsCache = { at: Date.now(), list };
  return list;
}
async function findReport(q: unknown) {
  const v = need(q, "le rapport (nom technique ou titre, voir mars_rapports)");
  const list = await reports();
  const n = v.toLowerCase();
  const r = list.find((x) => x.nom.toLowerCase() === n) ?? list.find((x) => x.titre.toLowerCase() === n) ?? list.filter((x) => x.titre.toLowerCase().includes(n));
  if (Array.isArray(r)) { if (r.length === 1) return r[0]; throw new Error(r.length ? `Plusieurs rapports correspondent : ${r.map((x) => `${x.titre} (${x.nom})`).join(", ")}.` : `Rapport « ${v} » introuvable. Voir mars_rapports.`); }
  return r;
}
// Lance un rapport : dates JJ/MM/AAAA, devise (EUR, GBP…), année, type de date (texte de l'option)
async function runReport(nom: string, a: { du?: string; au?: string; devise?: string; annee?: number | string; type?: string }) {
  const path = `/Mars3/Reports/Report.aspx?ReportName=${nom}`;
  const d0 = await page(path);
  const set: Record<string, string> = {};
  const has = (s: string) => P.names(d0).some((n: string) => n.endsWith(s));
  if (has("txtFromDate")) set.txtFromDate = P.frDate(a.du ? isoIn(a.du, "du") : addDays(todayIso(), -30));
  if (has("txtToDate")) set.txtToDate = P.frDate(a.au ? isoIn(a.au, "au") : (a.du ? a.du : todayIso()));
  if (has("ddlYear")) set.ddlYear = String(a.annee ?? new Date().getUTCFullYear());
  if (has("ddlCurrency")) {
    const opts = P.selectOptions(d0, "ddlCurrency"); const want = String(a.devise ?? "EUR").toUpperCase().replace("€", "EUR").replace("£", "GBP");
    const o = opts.find((x: any) => x.text.toUpperCase().startsWith(want)); if (!o) throw new Error(`Devise « ${a.devise} » inconnue pour ce rapport : ${opts.map((x: any) => x.text).join(", ")}.`);
    set.ddlCurrency = o.value;
  }
  if (has("ddlType") && a.type) {
    const opts = P.selectOptions(d0, "ddlType"); const o = opts.find((x: any) => x.text.toLowerCase().includes(String(a.type).toLowerCase()));
    if (!o) throw new Error(`Type « ${a.type} » inconnu pour ce rapport : ${opts.map((x: any) => x.text).join(", ")}.`);
    set.ddlType = o.value;
  }
  const d = await submit(path, { from: d0, set, target: "SearchReady" });
  const g = P.gridById(d, "dgReport") ?? P.grid(d.querySelector("table.reportGrid"));
  expect(g || /no (records|data)|aucun/i.test(P.clean(d.body?.textContent ?? "")), `rapport ${nom}`, "tableau de résultats");
  const params = { du: set.txtFromDate && P.isoDate(set.txtFromDate), au: set.txtToDate && P.isoDate(set.txtToDate), annee: set.ddlYear, devise: set.ddlCurrency && P.selectOptions(d0, "ddlCurrency").find((x: any) => x.value === set.ddlCurrency)?.text, type: set.ddlType && P.selectOptions(d0, "ddlType").find((x: any) => x.value === set.ddlType)?.text };
  return { params, head: g?.head ?? [], rows: g?.rows ?? [] };
}
const realRows = (rows: any[]) => rows.filter((x) => !Object.values(x).some((v) => /^\(Count\)/.test(String(v))));
const nonEmpty = (o: Record<string, any>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== null && v !== undefined));

// ---------- dossiers ----------
async function bookingFull(id: string, detail: boolean) {
  const admin = await page(B(id, "0"));
  if (!P.labelled(admin, "Booking Ref:")) throw new Error(`Dossier Mars ${id} introuvable.`);
  const itin = await page(B(id, "1"));
  expect(P.gridById(itin, "dgItinerary") || /Itinerary/i.test(itin.body?.textContent ?? ""), "onglet Itinerary", "tableau d'itinéraire");
  const pricing = await page(B(id, "7"));
  expect(P.gridById(pricing, "dgPricing"), "onglet Pricing", "tableau des prix");
  const notes = await page(B(id, "1&InfoTab=5"));
  const tasks = await page(B(id, "1&InfoTab=1"));
  const accom = await page(B(id, "3"));
  const o: any = P.booking({ admin, itin, pricing, notes, tasks, accom });
  o.hebergement = (o.hebergement ?? []).filter((h: any) => !/^Add Group/.test(h.groupe ?? ""));
  if (!o.hebergement.length) delete o.hebergement;
  if (o.admin && !o.admin.devise) o.admin.devise = o.prix?.devise;
  o.notes = (o.notes ?? []).slice(0, 12).map((n: any) => ({ ...n, texte: cut(n.texte, 1500) }));
  if (detail && o.itineraire?.length) {
    const targets = P.postbackTargets(itin, "cmdItineraryEdit").slice(0, 20);
    let from = itin;
    for (let i = 0; i < targets.length; i++) {
      try {
        const d = await submit(B(id, "1"), { from, target: targets[i] });
        const it = P.itineraryItem(d);
        const line = o.itineraire[i];
        if (line) Object.assign(line, nonEmpty({ fournisseur: it.fournisseur, categorie: it.categorie, devise_fournisseur: it.devise_fournisseur, ref_fournisseur: it.ref_fournisseur, chambres: it.chambres?.length ? it.chambres : undefined, lignes_de_prix: it.lignes_de_prix?.length ? it.lignes_de_prix : undefined, cout_fournisseur: it.lignes_de_prix?.reduce((s: number, p: any) => s + (p.cout_fournisseur ?? 0), 0) || undefined, voucher: it.voucher }));
      } catch (e) { if (o.itineraire[i]) o.itineraire[i].erreur_detail = (e as Error).message; }
      from = await page(B(id, "1")); // revient à la liste sans rien enregistrer
    }
  }
  o.lien = `${BASE()}${B(id, "0")}`;
  return o;
}

type Journal = { lastCheck: () => Promise<any>; add: (e: any) => Promise<number>; update: (id: number, p: any) => Promise<void>; get: (id: number) => Promise<any>; list: (a: any) => Promise<any[]>; markUndone: (id: number) => Promise<void> };
// Contrôle complet des écrans utilisés par le connecteur (lecture seule)
async function verifyScreens(ref?: string) {
  const res: { ecran: string; ok: boolean; detail?: string }[] = [];
  const step = async (ecran: string, fn: () => Promise<void>) => { try { await fn(); res.push({ ecran, ok: true }); } catch (e) { res.push({ ecran, ok: false, detail: (e as Error).message.replace(CHANGED, "").replace(/^ \(|\)\..*$/g, "") }); } };
  let id = ref;
  await step("Connexion", async () => { loggedIn = false; await login(); });
  await step("Recherche de dossiers", async () => {
    const r = await runReport("listofquotes", { du: addDays(todayIso(), -30), au: todayIso() });
    expect(r.head.includes("Booking Ref"), "List of Quotes", "colonne Booking Ref");
    id = id ?? r.rows.map((x: any) => x["Booking Ref"]).filter((x: string) => /^\d+$/.test(x)).pop();
    expect(id, "List of Quotes", "aucun dossier récent pour tester");
    const d = await submit("/Mars3/BookingSearch.aspx", { set: { txtBookingRef: id!, lbBookingStates: "-1" }, button: ["cmdSearch", "Search"] });
    expect(P.gridById(d, "dgBookings")?.head.includes("Booking Ref"), "Booking Search", "tableau des résultats");
  });
  await step("Dossier (onglets Admin, Itinerary, Pricing, Notes, Tasks)", async () => {
    const admin = await page(B(id!, "0"));
    expect(P.labelled(admin, "Booking Ref:"), "onglet Admin", "libellé Booking Ref");
    expect(P.fieldsById(admin, { prefix: "AdminTabPanel" }).lblBookingStatus !== undefined, "onglet Admin", "statut du dossier");
    const o = await bookingFull(id!, false);
    expect(o.prix && typeof o.prix.prix_total === "number", "onglet Pricing", "total du dossier");
    const notes = await page(B(id!, "1&InfoTab=5"));
    expect(P.gridById(notes, "gvNotes"), "onglet Notes", "tableau des notes");
  });
  await step("Ligne d'itinéraire (fournisseur, coûts)", async () => {
    const itin = await page(B(id!, "1"));
    const t = P.postbackTargets(itin, "cmdItineraryEdit");
    if (!t.length) return; // dossier sans ligne : rien à vérifier ici
    const d = await submit(B(id!, "1"), { from: itin, target: t[0] });
    const f = P.fieldsById(d, { prefix: "Itinerary", skipEmpty: false });
    expect("ddlItineraryType" in f && "ddlItinerarySupplier" in f, "ligne d'itinéraire", "type ou fournisseur");
    expect(P.gridById(d, "dgPrices"), "ligne d'itinéraire", "tableau des coûts");
    await page(B(id!, "1"));
  });
  await step("Base clients (CAS)", async () => {
    const d = await submit("/Mars3/CASSearch.aspx", { set: { txtName: "zzzz-test", ddlDBase: "0" }, button: ["cmdSearch", "Search"] });
    expect(d.body, "CAS", "page de résultats");
  });
  await step("Rapports (liste + ventes et marges)", async () => {
    reportsCache = null;
    const l = await reports();
    expect(l.length >= 40, "liste des rapports", `${l.length} rapports seulement`);
    const r = await runReport("BookingMarginsXTabCreator", { du: addDays(todayIso(), -365), au: todayIso(), devise: "EUR", type: "Sales Person" });
    expect(["Invoice Total", "Profit"].every((h) => r.head.includes(h)), "Booking Margins", "colonnes Invoice Total / Profit");
  });
  return { dossier_teste: id, ok: res.every((x) => x.ok), ecrans: res };
}

export function makeMars(ctx: { journal: Journal; who: () => string; writeEnabled: () => boolean }) {
  const tools: Tool[] = [
    {
      name: "mars_chercher", title: "Mars : chercher un dossier", annotations: RO,
      description: "Cherche des dossiers dans Mars (le logiciel de réservation de l'agence) par référence (60747), nom du client principal (Levrat) ou e-mail. Renvoie référence, client, circuit (FR-Quoting = devis France, UK-Quoting = devis Ltd, sinon la destination), dates et statut (Option = devis en cours, Confirmed, Fully Paid, Cancelled). Lecture seule.",
      inputSchema: S({ recherche: str("Référence, nom de famille du client principal ou e-mail"), statut: str("Filtre facultatif", { enum: ["tous", "option", "confirmé", "soldé", "annulé"] }), max: int("Nombre maximum de résultats (25 par défaut)") }, ["recherche"]),
      run: async (a) => {
        const st = STATES[String(a.statut ?? "tous").toLowerCase()] ?? "-1";
        const d = await submit("/Mars3/BookingSearch.aspx", { set: { txtBookingRef: need(a.recherche, "la recherche"), lbBookingStates: st }, button: ["cmdSearch", "Search"] });
        const g = P.gridById(d, "dgBookings");
        const rows = (g?.rows ?? []).filter((r: any) => /^\d+$/.test(r["Booking Ref"]));
        const max = a.max ?? 25;
        return { trouves: rows.length, dossiers: rows.slice(0, max).map((r: any) => nonEmpty({ reference: r["Booking Ref"], client: r["Lead Booker"], circuit: r["Tour Code"], titre: r["Tour Title"], debut: P.isoDate(r["Start Date"]), fin: P.isoDate(r["End Date"]), statut: r.Status })), note: rows.length > max ? `Seulement les ${max} premiers.` : (rows.length === 0 ? "Aucun dossier : la recherche porte sur la référence exacte, le nom de famille ou l'e-mail." : undefined) };
      },
    },
    {
      name: "mars_dossier", title: "Mars : voir un dossier", annotations: RO,
      description: "Tout un dossier Mars : statut, marque (AGE France / Ltd), vendeur, date d'expiration de l'option, itinéraire ligne par ligne (vols, transferts, hôtel, golfs avec heures de départ), prix (lignes, coût fournisseurs, marge, encaissé, reste dû, échéancier), hébergement, tâches et notes (dont les « NOTES DEVIS » avec le calcul). Avec couts_par_ligne=true, ouvre chaque ligne d'itinéraire pour lire fournisseur, coût et commentaire du voucher (plus lent, sans rien enregistrer). Lecture seule.",
      inputSchema: S({ reference: str("Référence Mars du dossier (ex. 60747)"), couts_par_ligne: bool("Lire aussi fournisseur et coût de chaque ligne (plus lent)") }, ["reference"]),
      run: async (a) => bookingFull(refOf(a.reference), a.couts_par_ligne === true),
    },
    {
      name: "mars_clients", title: "Mars : chercher un client", annotations: RO,
      description: "Cherche des personnes dans la base clients de Mars (CAS) par nom, e-mail ou numéro de personne, et lit la fiche complète (coordonnées, date de naissance, préférences…) des 3 premiers résultats. base : clients (par défaut), agents, sociétés, grossistes ou toutes. Lecture seule.",
      inputSchema: S({ nom: str("Nom, e-mail ou numéro de personne"), ville: str("Code postal ou ville (facultatif)"), base: str("Base à chercher", { enum: ["clients", "agents", "sociétés", "grossistes", "toutes"] }), fiches: bool("Lire les fiches complètes (oui par défaut)") }, ["nom"]),
      run: async (a) => {
        const base = ({ clients: "0", agents: "10", "sociétés": "50", grossistes: "90", toutes: "-1" } as any)[a.base ?? "clients"] ?? "0";
        const path = "/Mars3/CASSearch.aspx";
        const set: Record<string, string> = { txtName: need(a.nom, "le nom"), ddlDBase: base };
        if (a.ville) set.txtArea = String(a.ville);
        const d = await submit(path, { set, button: ["cmdSearch", "Search"] });
        const t = [...d.querySelectorAll("table[id]")].find((x: any) => /dgList$/.test(x.getAttribute("id")));
        const g = P.grid(t);
        const rows = (g?.rows ?? []).filter((r: any) => r.Fullname && !/^Page/.test(r.Fullname));
        const out: any = { trouves: rows.length, personnes: rows.slice(0, 30).map((r: any) => nonEmpty({ nom: r.Fullname, adresse: r.Address, ville: r.Town, code_postal: r.Postcode })) };
        if (a.fiches !== false && rows.length) {
          const targets = t ? P.postbackTargets(t, "$Edit") : [];
          out.fiches = [];
          for (const tg of targets.slice(0, 3)) {
            const fd = await submit(path, { from: d, target: tg });
            const f = P.fieldsById(fd, { prefix: "CASDbases" });
            for (const k of Object.keys(f)) if (/^(txtName|txtArea|ddlDBase|lbColumns|txtABTANumber|txtATOLNumber|txtIATANumber|casMoreCriteria|lblTitle|Label\d+)$/.test(k)) delete f[k];
            out.fiches.push(f);
          }
        }
        return out;
      },
    },
    {
      name: "mars_rapports", title: "Mars : liste des rapports", annotations: RO,
      description: "Liste les ~80 rapports de Mars (nom technique, titre, description) : ventes, marges, devis, départs, golfs réservés, soldes dus, prépaiements fournisseurs, factures, TVA, passagers, etc. Ensuite mars_rapport pour en lancer un. Lecture seule.",
      inputSchema: S({ filtre: str("Mot à chercher dans le titre ou la description (facultatif)") }),
      run: async (a) => { const l = await reports(); const f = String(a.filtre ?? "").toLowerCase(); return f ? l.filter((x) => (x.titre + " " + x.description + " " + x.nom).toLowerCase().includes(f)) : l; },
    },
    {
      name: "mars_rapport", title: "Mars : lancer un rapport", annotations: RO,
      description: "Lance un rapport Mars et renvoie son tableau. Paramètres selon le rapport : du / au (AAAA-MM-JJ ; 30 derniers jours par défaut), devise (EUR, GBP, USD, ZAR, MAD, AED ; EUR par défaut), annee, type (type de date, ex. « Travel Date », « Booking Date »). Les montants sont dans la devise du rapport : SARL en EUR, Ltd surtout en GBP, il faut souvent lancer les deux. Lecture seule.",
      inputSchema: S({ rapport: str("Nom technique ou titre (voir mars_rapports)"), du: DATE("Début"), au: DATE("Fin"), devise: str("EUR, GBP, USD…"), annee: int("Année (rapports annuels)"), type: str("Type de date ou de regroupement (texte de l'option)"), max_lignes: int("Nombre maximum de lignes renvoyées (200 par défaut)") }, ["rapport"]),
      run: async (a) => {
        const r = await findReport(a.rapport);
        const out = await runReport(r.nom, a);
        const max = a.max_lignes ?? 200;
        return { rapport: r.titre, ...out, lignes: out.rows.length, rows: out.rows.slice(0, max).map((x: any) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, cut(v, 600)]))), note: out.rows.length > max ? `Tableau coupé à ${max} lignes sur ${out.rows.length}.` : undefined };
      },
    },
    {
      name: "mars_ventes_marges", title: "Mars : ventes et marges", annotations: RO,
      description: "Chiffre d'affaires facturé, marge brute, taux de marge, passagers et nombre de dossiers sur une période, par vendeur (ou créateur / gestionnaire), dans chaque devise utilisée (EUR pour la SARL, GBP pour la Ltd). Date retenue : première date de facture. Lecture seule.",
      inputSchema: S({ du: DATE("Début"), au: DATE("Fin"), par: str("Regroupement", { enum: ["vendeur", "créateur", "gestionnaire"] }) }, ["du", "au"]),
      run: async (a) => {
        const type = ({ vendeur: "Sales Person", "créateur": "Creator", gestionnaire: "Sales Admin" } as any)[a.par ?? "vendeur"] ?? "Sales Person";
        const out: any = { du: isoIn(a.du, "du"), au: isoIn(a.au, "au"), par: a.par ?? "vendeur", devises: {} };
        for (const dev of ["EUR", "GBP", "USD"]) {
          const r = await runReport("BookingMarginsXTabCreator", { du: a.du, au: a.au, devise: dev, type });
          const rows = r.rows.map((x: any) => Object.values(x) as string[]);
          const people = rows.filter((v) => v[0] && !/Avg/.test(v.join(" "))).map((v) => ({ nom: v[0], factures: P.num(v[1]), marge: P.num(v[2]), marge_pct: P.num(v[3]), passagers: P.num(v[4]), dossiers: P.num(v[5]) }));
          const tot = rows.find((v) => /Avg/.test(v.join(" ")) || !v[0]);
          if (people.length) out.devises[dev] = { lignes: people, total: tot ? { factures: P.num(tot[1]), marge: P.num(tot[2]), dossiers: P.num(tot[5]) } : undefined };
        }
        return out;
      },
    },
    {
      name: "mars_devis", title: "Mars : devis créés", annotations: RO,
      description: "Liste les dossiers créés sur une période (rapport « List of Quotes ») : créateur, vendeur, référence, nombre de personnes, client, circuit (FR-Quoting / UK-Quoting pour les devis), statut, date d'expiration de l'option, provenance et dernière note (le calcul du devis). Avec un résumé par statut et par vendeur. Lecture seule.",
      inputSchema: S({ du: DATE("Début (création du dossier)"), au: DATE("Fin"), notes: bool("Inclure la dernière note en entier (sinon 300 caractères)") }, ["du", "au"]),
      run: async (a) => {
        const r = await runReport("listofquotes", { du: a.du, au: a.au });
        const L = r.rows.map((x: any) => nonEmpty({ reference: x["Booking Ref"], cree_par: x.Creator, vendeur: x["Sales Person"], cree_le: P.isoDate(x["Booking Date"]), client: x["Customer Name"], email: x.Email, telephone: x.Mobile || x.Phone, personnes: P.num(x["Pax Count"]), circuit: x["Tour Code"], statut: x["Booking Status"], expiration_option: P.isoDate(x["Option Expiry Date"]), provenance: x["Response Code"], derniere_note: a.notes ? x["Last Booking Note"] : cut(x["Last Booking Note"], 300) }));
        const by = (k: string) => L.reduce((m: any, x: any) => { m[x[k] ?? "?"] = (m[x[k] ?? "?"] ?? 0) + 1; return m; }, {});
        return { du: r.params.du, au: r.params.au, total: L.length, par_statut: by("statut"), par_vendeur: by("vendeur"), dossiers: L };
      },
    },
    {
      name: "mars_point_du_jour", title: "Mars : point du jour", annotations: RO,
      description: "Ce qui demande de l'attention dans Mars : options (devis) qui expirent dans les 7 jours ou déjà expirées depuis peu, départs des 14 prochains jours avec le solde dû, fournisseurs à prépayer bientôt et tâches qui arrivent à échéance. Lecture seule.",
      inputSchema: S({ jours: int("Horizon en jours pour les départs (14 par défaut)") }),
      run: async (a) => {
        const t = todayIso(), h = a.jours ?? 14, out: any = { date: t };
        const tryIt = async (k: string, fn: () => Promise<any>) => { try { out[k] = await fn(); } catch (e) { out[k] = { erreur: (e as Error).message }; } };
        await tryIt("options_a_relancer", async () => {
          const r = await runReport("listofquotes", { du: addDays(t, -60), au: t });
          return r.rows.filter((x: any) => /Option/i.test(x["Booking Status"]) && x["Option Expiry Date"]).map((x: any) => ({ reference: x["Booking Ref"], client: x["Customer Name"], vendeur: x["Sales Person"], circuit: x["Tour Code"], statut: x["Booking Status"], expiration: P.isoDate(x["Option Expiry Date"]) }))
            .filter((x: any) => x.expiration >= addDays(t, -7) && x.expiration <= addDays(t, 7)).sort((x: any, y: any) => x.expiration.localeCompare(y.expiration));
        });
        await tryIt("departs", async () => {
          const r = await runReport("DepartureList", { du: t, au: addDays(t, h) });
          return realRows(r.rows).map((x: any) => nonEmpty({ reference: x["Booking Ref"], marque: x.Brand, circuit: x["Tour Code"], hotel: x["First Hotel"], client: x["Lead Booker"], depart: P.isoDate(x.Depart), personnes: P.num(x["Pax Count"]), solde_du: P.num(x["Balance Due"]), statut: x["Booking Status"], vendeur: x.SalesPerson }));
        });
        await tryIt("prepaiements_fournisseurs", async () => {
          const r = await runReport("supplierprepayment", {});
          return realRows(r.rows).map((x: any) => nonEmpty({ reference: x["Booking Ref"], marque: x.BrandName, client: x.LeadBooker, fournisseur: x.Supplier, cout: P.num(x.SupplierCost), a_payer_le: P.isoDate(x.PrepaymentDate), depart: P.isoDate(x.StartDate), statut: x.BookingState }))
            .filter((x: any) => (x.cout ?? 0) > 0 && String(x.a_payer_le) >= addDays(t, -7) && String(x.a_payer_le) <= addDays(t, 21)).sort((x: any, y: any) => String(x.a_payer_le).localeCompare(String(y.a_payer_le)));
        });
        await tryIt("taches", async () => {
          const r = await runReport("bookingtasks", { du: addDays(t, -7), au: addDays(t, 7), type: "Task Due Date" });
          return realRows(r.rows).filter((x: any) => !/^Yes$/i.test(x.Done ?? "")).slice(0, 60).map((x: any) => nonEmpty({ reference: x["Booking Ref"], tache: cut(x.Title, 200), echeance: P.isoDate(x.DueDate), client: x["Lead Booker"], circuit: x.TourCode, depart: P.isoDate(x.TravelDate) }));
        });
        return out;
      },
    },
    {
      name: "mars_verifier", title: "Mars : vérifier que rien n'a changé", annotations: RO,
      description: "Contrôle tous les écrans de Mars utilisés par le connecteur (connexion, recherche, dossier, ligne d'itinéraire, base clients, rapports) et dit si leur présentation a changé. Se lance aussi tout seul une fois par jour ; en cas de changement, chaque réponse du connecteur commence par une alerte. Lecture seule.",
      inputSchema: S({ reference: str("Dossier Mars à utiliser pour le test (sinon le plus récent)") }),
      run: async (a) => { const r = await verifyScreens(a.reference ? refOf(a.reference) : undefined); await ctx.journal.add({ tool: "mars_verifier", action: "verification", after: r, ok: r.ok }); return r.ok ? { ...r, message: "Tout est conforme : les écrans de Mars n'ont pas changé." } : { ...r, message: `${CHANGED}. Le connecteur doit être ajusté : prévenez Marceau.` }; },
    },
    {
      name: "mars_journal", title: "Mars : journal des actions de Claude", annotations: RO,
      description: "Liste ce que Claude a fait dans Mars via ce connecteur (qui, quand, quel dossier, quelle action, réussite ou erreur, annulée ou non), avec le numéro d'entrée à donner à mars_annuler. Chaque écriture garde une photo du dossier avant et après.",
      inputSchema: S({ reference: str("Filtrer sur un dossier Mars (facultatif)"), max: int("Nombre d'entrées (30 par défaut)") }),
      run: async (a) => ({ ecriture: ctx.writeEnabled() ? "autorisée" : "verrouillée", entrees: await ctx.journal.list({ booking: a.reference ? refOf(a.reference) : undefined, limit: a.max }) }),
    },
  ];
  let checking = false;
  const daily = async () => {
    const last = await ctx.journal.lastCheck().catch(() => null);
    if ((!last || Date.now() - new Date(last.at).getTime() > 24 * 3600_000) && !checking) {
      checking = true;
      const job = verifyScreens().then((r) => ctx.journal.add({ tool: "mars_verifier", action: "verification automatique", after: r, ok: r.ok })).catch(() => {}).finally(() => { checking = false; });
      (globalThis as any).EdgeRuntime?.waitUntil?.(job); // laisse le contrôle finir après la réponse
    }
    return last && last.ok === false ? last : null;
  };
  for (const t of tools) {
    if (t.name === "mars_verifier") continue;
    const run = t.run;
    t.run = async (a: any) => {
      const bad = await daily().catch(() => null);
      const out = await run(a);
      if (!bad) return out;
      const ko = (bad.after?.ecrans ?? []).filter((x: any) => !x.ok).map((x: any) => `${x.ecran} (${x.detail})`).join(" ; ");
      return { alerte: `${CHANGED} (contrôle du ${String(bad.at).slice(0, 16)}) : ${ko}. Les réponses peuvent être incomplètes ; prévenez Marceau.`, ...(typeof out === "object" ? out : { resultat: out }) };
    };
  }
  return { tools };
}

export const MARS_INSTRUCTIONS = `
Mars (logiciel de réservation actuel de l'agence, en lecture seule) :
- Outils mars_* : mars_chercher (dossier par référence, nom ou e-mail), mars_dossier (tout un dossier, couts_par_ligne=true pour fournisseurs et coûts), mars_clients (base clients CAS), mars_devis (dossiers créés sur une période, avec la note de calcul), mars_ventes_marges (CA et marge par vendeur, EUR et GBP), mars_point_du_jour (options qui expirent, départs, prépaiements, tâches), mars_rapports puis mars_rapport (les ~80 rapports Mars).
- Dans Mars, un devis est un dossier au statut Option sur le circuit FR-Quoting (SARL) ou UK-Quoting (Ltd), avec une date d'expiration ; une fois accepté, il passe sur le circuit de la destination (ex. FR-PT-ALGA) et devient Confirmed puis Fully Paid.
- Les montants de Mars sont dans la devise du dossier (EUR pour AGE France, GBP surtout pour AGE Ltd) : ne les additionne pas sans le dire et sans taux.
- Si une réponse contient « ATTENTION : la présentation de Mars a changé » (champ « alerte » ou erreur), dis-le tout de suite et clairement à la personne, en premier, et conseille de prévenir Marceau : les réponses peuvent être incomplètes. mars_verifier refait le contrôle complet.
- Ces outils ne modifient jamais Mars. Pour une création ou une modification dans Mars, dis à la personne que ce n'est pas encore activé.`;

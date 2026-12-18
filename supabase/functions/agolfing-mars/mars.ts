// Connecteur Claude ↔ Mars (logiciel de réservation de l'agence, Mach Associates).
// Le robot se connecte à Mars comme un navigateur (identifiant + mot de passe en secrets Supabase
// MARS_USER / MARS_PASSWORD), garde la session, lit les pages et rejoue les recherches et les rapports.
// Lecture : submit() n'envoie que des recherches, des rapports et l'ouverture de lignes (jamais Ok / Save / Delete).
// Écriture : post(), chemin séparé, verrouillé tant que MARS_WRITE ≠ "on", journalisé avec photo avant / après.
import { parseHTML } from "npm:linkedom@0.18.5";
import { docPdf, storePdf, mailReady, mailFrom, sendMail } from "./pdf.ts";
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
// Dossiers ouverts par le robot pendant l'appel en cours : Mars les garde « ouverts par Marceau Ruis »
// (les autres utilisateurs ne peuvent plus les modifier) tant qu'on ne clique pas « Close Booking ».
const opened = new Set<string>();
const track = (path: string) => { const m = path.match(/Booking\.aspx\?BookingID=([1-9]\d*)/); if (m) opened.add(m[1]); };
async function page(path: string) {
  if (/BookingID=0(\D|$)/.test(path)) throw new Error("Lecture refusée : BookingID=0 créerait un dossier dans Mars.");
  track(path);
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
  if (/BookingID=0(\D|$)/.test(path)) throw new Error("Refusé : BookingID=0 créerait un dossier.");
  if (!POST_OK.some((re) => re.test(path))) throw new Error("Envoi refusé : écran non autorisé en lecture seule.");
  track(path);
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

// ---------- écriture (verrouillée tant que le secret MARS_WRITE ≠ "on") ----------
// Chemin séparé de la lecture : liste blanche d'écrans, de cibles et de boutons propres à l'écriture.
// Jamais : facture, paiement, e-mail, transfert, copie, fermeture ou suppression de dossier.
const W_PATHS = [/\/Mars3\/Booking\.aspx\?BookingID=[1-9]\d*&ProductTab=(0|1|7)(&InfoTab=(1|5))?$/, /\/Mars3\/CASSearch\.aspx$/, /\/Mars3\/Booking\.aspx\?BookingID=[1-9]\d*&ProductTab=8&DocumentBar=3$/, /\/Mars3\/Forms\/CASSearch\.aspx\?Type=LeadBooker&BookingID=[1-9]\d*$/, /\/Mars3\/Forms\/Inputbox\.aspx\?Type=TransferBooking&BookingID=[1-9]\d*$/];
const W_TARGETS = /\$(ddlBrand|ddlLanguage|ddlAdverts|ddlBookingProcessingTypes|cmdItineraryEdit|cmdNewItinerary2|lbAddPrice|Linkbutton6|ddlItineraryType|cmdItineraryDelete|lnkAddManualPrice|cmdSavePrice|cmdCancelPrice|cmdDeletePrice|ddlNewItem|lbUpdate|lbCancel|lbDelete|lnkNewCustomerRecord|lnkSelect|lnkSetFullyPaid|lnkPricingModel|lbMarkDone|Edit|lbGenerate|lnkPriceDescription)$/;
const W_BUTTONS = /^(cmdOK|cmdEICancel|cmdSearch|cmdSaveRecord|cmdUseRecord|cmdSaveStatus)$/;
const W_ARGS = /^(|CancelBooking|CloseBooking)$/;
class Locked extends Error {}
const OFF = "\u0000off"; // case à cocher décochée (absente du formulaire envoyé)
async function post(path: string, opt: { from?: any; set?: Record<string, string>; all?: string[]; only?: Record<string, string[]>; target?: string; arg?: string; button?: [string, string] }) {
  if (!W_PATHS.some((re) => re.test(path))) throw new Error(`Écriture refusée : écran non autorisé (${path}).`);
  track(path);
  const target = opt.target ?? "", arg = opt.arg ?? "";
  if (target && !(W_TARGETS.test(target) || (/\$lnkPostBack$/.test(target) && (arg === "CancelBooking" || arg === "CloseBooking")))) throw new Error(`Écriture refusée : action non autorisée (${target}).`);
  if (!W_ARGS.test(arg)) throw new Error(`Écriture refusée : argument non autorisé (${arg}).`);
  if (opt.button && !W_BUTTONS.test(opt.button[0])) throw new Error(`Écriture refusée : bouton non autorisé (${opt.button[0]}).`);
  return serial(async () => {
    if (!loggedIn) await login();
    let d0 = opt.from;
    if (!d0) { const r0 = await http(BASE() + path); d0 = doc(r0.html); if (isLogon(r0.url, d0)) { await login(); d0 = doc((await http(BASE() + path)).html); } }
    const f = new URLSearchParams(P.formState(d0));
    const names = P.names(d0);
    const nm = (k: string) => { const n = names.find((x: string) => x.endsWith("$" + k) || x === k); if (!n) throw new MarsChanged(path.split("?")[0].split("/").pop() ?? path, `champ « ${k} » absent`); return n; };
    for (const [k, v] of Object.entries(opt.set ?? {})) { if (v === OFF) f.delete(nm(k)); else f.set(nm(k), v); }
    for (const k of opt.all ?? []) { const n = nm(k); f.delete(n); for (const o of P.selectOptions(d0, k)) f.append(n, o.value); }
    for (const [k, vals] of Object.entries(opt.only ?? {})) { const n = nm(k); f.delete(n); for (const v of vals) f.append(n, v); }
    f.set("__EVENTTARGET", target); f.set("__EVENTARGUMENT", arg);
    if (opt.button) f.set(nm(opt.button[0]), opt.button[1]);
    const r = await http(BASE() + path, f.toString());
    const d = doc(r.html);
    if (isLogon(r.url, d)) { loggedIn = false; throw new Error("Session Mars expirée pendant l'écriture : vérifiez le dossier avec mars_dossier avant de relancer."); }
    return { d, url: r.url };
  });
}
// Lien __doPostBack d'une ligne de grille dont le texte contient `match`
function rowTarget(d: any, gridSuffix: string, match: string, suffix: string) {
  const t = [...d.querySelectorAll("table[id]")].find((x: any) => x.getAttribute("id").endsWith(gridSuffix));
  if (!t) return null;
  const want = P.clean(match).toLowerCase();
  const rows = P.rowsOf(t).filter((r: any) => P.clean(r.textContent).toLowerCase().includes(want));
  for (const r of rows.reverse()) { const tg = P.postbackTargets(r, suffix)[0]; if (tg) return tg; }
  return null;
}
// Message de validation de Mars resté à l'écran (champ obligatoire, date invalide…)
const marsErrors = (d: any) => [...d.querySelectorAll("span[id], div.validation-summary-errors, .error, .ErrorText")].map((e: any) => P.clean(e.textContent)).filter((x: string) => x && /(required|invalid|must|error|please|obligatoire)/i.test(x) && x.length < 300).slice(0, 5);
const pick = (d: any, suffix: string, want: string, what: string) => {
  const opts = P.selectOptions(d, suffix).filter((o: any) => o.value !== "" && o.value !== "-1");
  const w = want.toLowerCase().trim();
  const exact = opts.filter((o: any) => o.text.toLowerCase() === w);
  const m = exact.length ? exact : opts.filter((o: any) => o.text.toLowerCase().includes(w));
  if (m.length === 1) return m[0];
  if (!m.length) throw new Error(`${what} « ${want} » introuvable dans Mars.`);
  throw new Error(`${what} « ${want} » ambigu : ${m.slice(0, 12).map((o: any) => o.text).join(" ; ")}${m.length > 12 ? "…" : ""}. Précisez.`);
};
const CATS: Record<string, string> = { golf: "Golf", "hôtel": "Hotel", hotel: "Hotel", vol: "Flight", transfert: "Transfer", voiture: "Car", divers: "Misc" };
async function statusOf(id: string) {
  const admin = await page(B(id, "0"));
  if (!P.labelled(admin, "Booking Ref:")) throw new Error(`Dossier Mars ${id} introuvable.`);
  const ti = P.fieldsById(admin, { prefix: "lblTourInfo" });
  return { statut: P.labelled(admin, "Status:") ?? "", circuit: ti.lblTourInfoTourCode ?? "" };
}
// N'écrit que dans un devis (statut Option) : jamais dans un dossier confirmé, soldé ou annulé
async function assertQuote(id: string) {
  const s = await statusOf(id);
  if (!/^Option/i.test(s.statut)) throw new Error(`Dossier ${id} au statut « ${s.statut} » : Claude n'écrit que dans les devis (statut Option).`);
  return s;
}
const snap = async (id: string) => { try { const o = await bookingFull(id, false); delete o.lien; return o; } catch (e) { return { erreur: (e as Error).message }; } };

async function createBooking(societe: "FR" | "UK") {
  const tour = societe === "UK" ? "145" : "144"; // 144 = FR-Quoting, 145 = UK-Quoting
  return serial(async () => {
    if (!loggedIn) await login();
    // ATTENTION : ce simple appel crée le dossier dans Mars (Option, expiration J+2)
    const r = await http(`${BASE()}/Mars3/Booking.aspx?BookingID=0&TourID=${tour}`);
    const d = doc(r.html);
    if (isLogon(r.url, d)) { loggedIn = false; throw new Error("Session Mars expirée : rien n'a été créé, relancez."); }
    const id = (/BookingID=([1-9]\d*)/.exec(r.url) ?? [])[1] ?? (P.labelled(d, "Booking Ref:") ?? "").replace(/\D/g, "");
    if (!id) throw new MarsChanged("création de dossier", "numéro du nouveau dossier");
    return id;
  });
}
async function setLeadBooker(id: string, c: { nom: string; prenom?: string; civilite?: string; fiche_existante?: string }) {
  const path = `/Mars3/Forms/CASSearch.aspx?Type=LeadBooker&BookingID=${id}`;
  const { d: res } = await post(path, { set: { txtName: c.nom, ddlDBase: "0" }, button: ["cmdSearch", "Search"] });
  if (c.fiche_existante) {
    const tg = rowTarget(res, "dgList", c.fiche_existante, "$lnkSelect");
    if (!tg) throw new Error(`Fiche client « ${c.fiche_existante} » introuvable dans la base CAS (cherchez-la avec mars_clients).`);
    await post(path, { from: res, target: tg });
    return { client: c.fiche_existante, fiche: "existante" };
  }
  const nt = P.postbackTargets(res, "$lnkNewCustomerRecord")[0];
  if (!nt) throw new MarsChanged("client principal", "lien New");
  const { d: form } = await post(path, { from: res, target: nt });
  const set: Record<string, string> = { txtLastName: c.nom.toUpperCase(), txtFirstName: c.prenom ?? "", txtTitle: c.civilite ?? "", ddlType: "A" };
  const { d: saved } = await post(path, { from: form, set, button: ["cmdSaveRecord", "Save"] });
  const errs = marsErrors(saved); if (errs.length) throw new Error(`Mars a refusé la fiche client : ${errs.join(" ; ")}`);
  await post(path, { from: saved, button: ["cmdUseRecord", "Use Customer"] });
  return { client: `${c.prenom ?? ""} ${c.nom.toUpperCase()}`.trim(), fiche: "créée" };
}
// Types de ligne Mars (liste « New » de l'itinéraire). Leurs vrais dossiers utilisent surtout « horaires » (vols, transferts) et « divers » (hôtel, golf)
const LINE_TYPES: Record<string, string> = { divers: "6", misc: "6", horaires: "7", vol: "1", voiture: "2", ferry: "3", train: "5" }; // « Hotel » (4) exige un hôtel de la base Mars, que l'agence n'utilise pas : un hôtel = ligne divers, catégorie hôtel
type Etape = { date?: string; description?: string; heure_debut?: string; date_fin?: string; heure_fin?: string };
async function addItineraryLine(id: string, l: { description: string; date: string; type?: string; date_fin?: string; heure_debut?: string; heure_fin?: string; retour?: Etape; hotel?: string; ref_billet?: string; commissionnable?: boolean; imprimer_voucher?: boolean; categorie?: string; fournisseur?: string; devise?: string; ref_fournisseur?: string; voucher?: string; cout_fournisseur?: number; prix?: number; libelle_cout?: string; voyageurs?: string[] }) {
  const p = B(id, "1");
  const itin = await page(p);
  const nt = P.postbackTargets(itin, "$cmdNewItinerary2")[0] ?? P.nameEnding(itin, "cmdNewItinerary2");
  if (!nt) throw new MarsChanged("onglet Itinerary", "bouton New");
  const { d: f1 } = await post(p, { from: itin, target: nt });
  if (l.cout_fournisseur !== undefined && !l.fournisseur) throw new Error("Pour un coût fournisseur, indiquez aussi le fournisseur (nom tel qu'il est dans Mars) : Mars l'exige.");
  const ty = LINE_TYPES[(l.type ?? "divers").toLowerCase()];
  if (!ty) throw new Error(`Type de ligne « ${l.type} » inconnu : ${Object.keys(LINE_TYPES).join(", ")}.`);
  const { d: f2 } = await post(p, { from: f1, set: { ddlItineraryType: ty }, target: P.nameEnding(f1, "ddlItineraryType") });
  if (!P.nameEnding(f2, "ddlItinerarySupplier")) throw new MarsChanged("ligne d'itinéraire", `formulaire du type ${l.type}`);
  const has = (n: string) => !!P.nameEnding(f2, n);
  const set: Record<string, string> = {};
  // Voyageurs rattachés à la ligne : AUCUN par défaut (sinon « TBN » s'imprime sur les confirmations) ;
  // seulement ceux demandés (« tous » = tous les voyageurs du dossier), en général sur la seule ligne d'hôtel.
  const pax = P.selectOptions(f2, "lbItineraryCustomers") as { value: string; text: string }[];
  const wanted = (l.voyageurs ?? []).map((x) => String(x).trim()).filter(Boolean);
  const chosen: string[] = [];
  for (const w of wanted) {
    if (/^(tous|all)$/i.test(w)) { chosen.push(...pax.map((o) => o.value)); continue; }
    const m = pax.filter((o) => P.clean(o.text).toLowerCase().includes(w.toLowerCase()));
    if (!m.length) throw new Error(`Voyageur « ${w} » absent du dossier ${id} (voyageurs : ${pax.map((o) => P.clean(o.text)).join(", ") || "aucun"}).`);
    chosen.push(...m.map((o) => o.value));
  }
  const sel = { lbItineraryCustomers: [...new Set(chosen)] };
  if (has("txtItineraryDescription")) set.txtItineraryDescription = l.description;
  if (has("tbItineraryDate")) set.tbItineraryDate = P.frDate(l.date);
  if (has("tbItineraryDepartureDate") && l.date_fin) set.tbItineraryDepartureDate = P.frDate(l.date_fin);
  if (has("tbMarsHotelLinkage")) set.tbMarsHotelLinkage = l.hotel ?? l.description;
  // étapes horaires (aller / retour) des lignes vol, voiture, ferry, train et « divers + horaires »
  const etapes: [string, Etape | undefined][] = [["IR1", { date: l.date, description: l.description, heure_debut: l.heure_debut, date_fin: l.date_fin, heure_fin: l.heure_fin }], ["IR2", l.retour]];
  for (const [k, e] of etapes) {
    if (!e || !has(`tb${k}SDate`)) continue;
    if (e.date) set[`tb${k}SDate`] = P.frDate(e.date);
    if (e.description && has(`txt${k}Desc`)) set[`txt${k}Desc`] = e.description;
    if (e.heure_debut) set[`tb${k}STime`] = e.heure_debut;
    if (has(`tb${k}EDate`)) set[`tb${k}EDate`] = P.frDate(e.date_fin ?? e.date ?? l.date); // Mars veut l'étape complète
    if (e.heure_fin && has(`tb${k}ETime`)) set[`tb${k}ETime`] = e.heure_fin;
  }
  if (l.ref_billet) set.txtItineraryeTicketReference = l.ref_billet;
  if (l.commissionnable !== undefined) set.cbIsCommissionable = l.commissionnable ? "on" : OFF;
  if (l.imprimer_voucher !== undefined) set.cbPrintVoucher = l.imprimer_voucher ? "on" : OFF;
  if (l.categorie) set.ddlItineraryInvoiceItemCategory = pick(f2, "ddlItineraryInvoiceItemCategory", CATS[l.categorie.toLowerCase()] ?? l.categorie, "Catégorie").value;
  if (l.fournisseur) set.ddlItinerarySupplier = pick(f2, "ddlItinerarySupplier", l.fournisseur, "Fournisseur").value;
  if (l.devise) set.ddlSupplierCurrency = pick(f2, "ddlSupplierCurrency", ({ EUR: "Euro", GBP: "Sterling" } as any)[l.devise.toUpperCase()] ?? l.devise, "Devise").value;
  if (l.ref_fournisseur) set.txtSupplierReference = l.ref_fournisseur;
  const notes: string[] = [];
  if (l.voucher) { if (f2.querySelector("textarea[name$='txtVoucherComment'][disabled]")) notes.push("Commentaire de voucher non modifiable par Mars sur cette ligne : ignoré."); else set.txtVoucherComment = l.voucher; }
  let form = f2;
  if (l.cout_fournisseur !== undefined) {
    // coût fournisseur de la ligne (grille « Add Priceline ») : c'est ce qui donne la marge dans Mars
    const at = P.postbackTargets(f2, "$lbAddPrice")[0];
    if (!at) throw new MarsChanged("ligne d'itinéraire", "lien Add Priceline");
    const { d: g1 } = await post(p, { from: f2, set, only: sel, target: at });
    const st = P.postbackTargets(g1, "$Linkbutton6")[0]; // « Update » de la ligne de coût (Linkbutton7 = Cancel)
    if (!st || !P.nameEnding(g1, "txtSupplierCost")) throw new MarsChanged("ligne d'itinéraire", "ligne de coût à saisir");
    const { d: g2 } = await post(p, { from: g1, set: { ...set, txtPriceDescription: l.libelle_cout ?? l.description.slice(0, 80), txtSupplierCost: String(l.cout_fournisseur), txtPrice: String(l.prix ?? 0) }, target: st });
    if (P.nameEnding(g2, "txtSupplierCost")) throw new Error("Mars n'a pas pris le coût fournisseur de la ligne.");
    form = g2;
  }
  const { d: f3 } = await post(p, { from: form, set, only: sel, button: ["cmdOK", "Ok"] });
  if (P.nameEnding(f3, "cmdEICancel")) {
    const errs = marsErrors(f3);
    await post(p, { from: f3, button: ["cmdEICancel", "Cancel"] }).catch(() => {});
    throw new Error(`Mars n'a pas enregistré la ligne${errs.length ? " : " + errs.join(" ; ") : " (formulaire resté ouvert)"}.`);
  }
  return notes;
}
// Supprime une ligne de grille puis relit la page pour vérifier (une nouvelle tentative si Mars ne l'a pas prise)
async function deleteRow(p: string, gridSuffix: string, match: string, suffix: string, what: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const d0 = await page(p);
    const tg = rowTarget(d0, gridSuffix, match, suffix);
    if (!tg) { if (attempt) return; throw new Error(`${what} « ${cut(match, 60)} » introuvable ou non supprimable.`); }
    await post(p, { from: d0, target: tg });
  }
  if (rowTarget(await page(p), gridSuffix, match, suffix)) throw new Error(`${what} « ${cut(match, 60)} » toujours présente après suppression : à vérifier dans Mars.`);
}
async function deleteItineraryLine(id: string, description: string) {
  await deleteRow(B(id, "1"), "dgItinerary", description, "$cmdItineraryDelete", "Ligne (peut-être déjà sur une facture fournisseur)");
}
async function addPriceLine(id: string, l: { description: string; quantite: number; montant: number }) {
  const p = B(id, "7");
  const pr = await page(p);
  const at = P.postbackTargets(pr, "$lnkAddManualPrice").pop();
  if (!at) throw new MarsChanged("onglet Pricing", "lien Add Manual Price");
  const { d: f1 } = await post(p, { from: pr, target: at });
  const st = P.postbackTargets(f1, "$cmdSavePrice")[0];
  if (!st || !P.nameEnding(f1, "txtPriceDescription")) throw new MarsChanged("onglet Pricing", "ligne de prix à saisir");
  const { d: f2 } = await post(p, { from: f1, set: { txtPriceDescription: l.description, ddlSuppTypes: "1", txtPriceQuantity: String(l.quantite), txtPriceAmount: String(l.montant) }, target: st });
  if (P.nameEnding(f2, "txtPriceDescription")) { const errs = marsErrors(f2); throw new Error(`Mars n'a pas enregistré le prix${errs.length ? " : " + errs.join(" ; ") : ""}.`); }
}
// Majoration (Mark Up %) de l'onglet Pricing : l'agence travaille à 0 % (le circuit FR-Quoting met 18,5 % par défaut)
async function markupZero(id: string) {
  const p = B(id, "7");
  const pr = await page(p);
  const t = [...pr.querySelectorAll("table[id]")].find((x: any) => /dgPricing$/.test(x.getAttribute("id")));
  const row = t ? P.rowsOf(t).find((r: any) => /Mark Up/i.test(P.clean(r.textContent))) : null;
  if (!row) throw new MarsChanged("onglet Pricing", "ligne Mark Up %");
  const cur = Number((P.clean(row.textContent).match(/Mark Up %\s*(-?[\d.,]+)/i) ?? [])[1]?.replace(",", ".") ?? NaN);
  if (cur === 0) return false;
  const tg = P.postbackTargets(row, "$lnkPriceDescription")[0];
  if (!tg) throw new MarsChanged("onglet Pricing", "lien Mark Up %");
  const { d: f1 } = await post(p, { from: pr, target: tg });
  const st = P.postbackTargets(f1, "$cmdSavePrice")[0];
  if (!st || !P.nameEnding(f1, "txtPriceDescription")) throw new MarsChanged("onglet Pricing", "saisie du Mark Up");
  await post(p, { from: f1, set: { txtPriceDescription: "0" }, target: st });
  const chk = await page(p);
  const t2 = [...chk.querySelectorAll("table[id]")].find((x: any) => /dgPricing$/.test(x.getAttribute("id")));
  const row2 = t2 ? P.rowsOf(t2).find((r: any) => /Mark Up/i.test(P.clean(r.textContent))) : null;
  const now = Number((P.clean(row2?.textContent ?? "").match(/Mark Up %\s*(-?[\d.,]+)/i) ?? [])[1]?.replace(",", ".") ?? NaN);
  if (now !== 0) throw new Error(`Le Mark Up du dossier ${id} est resté à ${now} % : à remettre à 0 dans Mars (onglet Pricing).`);
  return true;
}
async function deletePriceLine(id: string, description: string) {
  await deleteRow(B(id, "7"), "dgPricing", description, "$cmdDeletePrice", "Ligne de prix");
}
async function addNote(id: string, texte: string) {
  const p = B(id, "1&InfoTab=5");
  const n0 = await page(p);
  const { d: f1 } = await post(p, { from: n0, set: { ddlNewItem: "100" }, target: P.nameEnding(n0, "ddlNewItem") });
  const ut = P.postbackTargets(f1, "$lbUpdate")[0];
  if (!ut || !P.nameEnding(f1, "txtComment")) throw new MarsChanged("onglet Notes", "zone de saisie de la note");
  await post(p, { from: f1, set: { txtComment: texte }, target: ut });
}
async function deleteNote(id: string, texte: string) {
  const p = B(id, "1&InfoTab=5");
  const n0 = await page(p);
  const tg = rowTarget(n0, "gvNotes", texte.slice(0, 60), "$lbDelete");
  if (!tg) throw new Error("Cette note ne peut pas être supprimée par le connecteur : à retirer à la main dans Mars (onglet Notes).");
  await post(p, { from: n0, target: tg });
}
// Champs du dossier modifiables (listes à enregistrement immédiat de l'onglet Admin)
const ADMIN_FIELDS: Record<string, [string, string]> = { devise: ["ddlCurrency", "Devise"], billetterie: ["ddlTicketingStatus", "Billetterie"], tarification_liste: ["ddlPricing", "Tarification"], marque: ["ddlBrand", "Marque"], langue: ["ddlLanguage", "Langue"], provenance: ["ddlAdverts", "Provenance (response code)"], type_traitement: ["ddlBookingProcessingTypes", "Type de traitement"] };
async function setAdminField(id: string, champ: string, valeur: string) {
  const [suffix, what] = ADMIN_FIELDS[champ] ?? [];
  if (!suffix) throw new Error(`Champ « ${champ} » non modifiable : ${Object.keys(ADMIN_FIELDS).join(", ")}.`);
  const p = B(id, "0");
  const d0 = await page(p);
  const o = pick(d0, suffix, valeur, what);
  await post(p, { from: d0, set: { [suffix]: o.value }, target: P.nameEnding(d0, suffix) });
  const d1 = await page(p);
  const now = P.fieldsById(d1, { prefix: "AdminTabPanel" })[suffix];
  if (now !== o.text) throw new Error(`${what} n'a pas pris la valeur « ${o.text} » (lu : « ${now} »).`);
  return o.text;
}
// Ligne d'itinéraire : ouvre la n-ième ligne (1 = première), lit ses valeurs, en change certaines puis Ok
const LINE_FIELDS: Record<string, string> = { description: "txtItineraryDescription", date: "tbItineraryDate", fournisseur: "ddlItinerarySupplier", devise: "ddlSupplierCurrency", ref_fournisseur: "txtSupplierReference", voucher: "txtVoucherComment", categorie: "ddlItineraryInvoiceItemCategory", heure_debut: "tbIR1STime", heure_fin: "tbIR1ETime", date_depart: "tbIR1SDate", date_arrivee: "tbIR1EDate", retour_date: "tbIR2SDate", retour_description: "txtIR2Desc", retour_heure_debut: "tbIR2STime", retour_heure_fin: "tbIR2ETime", ref_billet: "txtItineraryeTicketReference" };
async function editItineraryLine(id: string, ligne: number, changes: Record<string, string>, expect?: string) {
  const p = B(id, "1");
  const itin = await page(p);
  const tg = P.postbackTargets(itin, "$cmdItineraryEdit")[ligne - 1];
  if (!tg) throw new Error(`Ligne ${ligne} introuvable dans l'itinéraire du dossier ${id}.`);
  const { d: f } = await post(p, { from: itin, target: tg });
  const it = P.itineraryItem(f);
  if (expect && !String(it.description ?? "").toLowerCase().includes(expect.toLowerCase())) { await post(p, { from: f, button: ["cmdEICancel", "Cancel"] }).catch(() => {}); throw new Error(`La ligne ${ligne} ouverte est « ${it.description} », pas celle attendue : rien n'a été modifié.`); }
  if (/Misc|Divers/i.test(it.type ?? "") === false && changes.categorie) throw new Error("La catégorie ne se change que sur une ligne « Misc ».");
  const avant: Record<string, string> = { description: it.description ?? "", date: it.date ?? "", fournisseur: it.fournisseur ?? "", devise: it.devise_fournisseur ?? "", ref_fournisseur: it.ref_fournisseur ?? "", voucher: it.voucher ?? "", categorie: it.categorie ?? "" };
  const cur = (suf: string) => { const e: any = [...f.querySelectorAll("input,textarea")].find((x: any) => (x.getAttribute("name") ?? "").endsWith("$" + suf)); return e ? (e.tagName === "TEXTAREA" ? e.textContent : e.getAttribute("value")) ?? "" : ""; };
  for (const k of Object.keys(changes)) if (!(k in avant) && LINE_FIELDS[k]) avant[k] = cur(LINE_FIELDS[k]);
  const set: Record<string, string> = {};
  for (const [k, v] of Object.entries(changes)) {
    const suf = LINE_FIELDS[k]; if (!suf) throw new Error(`Champ « ${k} » non modifiable : ${Object.keys(LINE_FIELDS).join(", ")}.`);
    if (!P.nameEnding(f, suf)) throw new MarsChanged("ligne d'itinéraire", `champ ${suf}`);
    if (k === "date") set[suf] = P.frDate(isoIn(v, "date"));
    else if (/^tb.*Date$/.test(suf)) set[suf] = /^\d{4}-\d{2}-\d{2}$/.test(v) ? P.frDate(v) : v;
    else if (suf.startsWith("ddl")) set[suf] = pick(f, suf, k === "devise" ? (({ EUR: "Euro", GBP: "Sterling" } as any)[v.toUpperCase()] ?? v) : k === "categorie" ? (CATS[v.toLowerCase()] ?? v) : v, k).value;
    else set[suf] = v;
  }
  const { d: f2 } = await post(p, { from: f, set, button: ["cmdOK", "Ok"] });
  if (P.nameEnding(f2, "cmdEICancel")) {
    const errs = marsErrors(f2);
    await post(p, { from: f2, button: ["cmdEICancel", "Cancel"] }).catch(() => {});
    throw new Error(`Mars n'a pas enregistré la modification${errs.length ? " : " + errs.join(" ; ") : ""}.`);
  }
  return { avant: Object.fromEntries(Object.keys(changes).map((k) => [k, avant[k]])) };
}
// Passer un dossier sur un autre circuit (ex. devis FR-Quoting → FR-PT-ALGA) : écran « Transfer Booking »
async function transferBooking(id: string, tourCode: string) {
  const path = `/Mars3/Forms/Inputbox.aspx?Type=TransferBooking&BookingID=${id}`;
  const { d } = await post(path, { set: { txtInput: tourCode }, button: ["cmdOK", "OK"] });
  const s = await statusOf(id);
  if (s.circuit.toUpperCase() !== tourCode.toUpperCase()) {
    const msg = P.clean(d.body?.textContent ?? "").replace(/Please wait.*$/i, "").slice(0, 200);
    throw new Error(`Le dossier ${id} est toujours sur ${s.circuit}${msg ? ` (Mars : ${msg})` : ""}.`);
  }
  return s;
}
async function pricingLink(id: string, suffix: string) {
  const p = B(id, "7");
  const d0 = await page(p);
  const tg = P.postbackTargets(d0, "$" + suffix)[0];
  if (!tg) throw new Error(`Action indisponible sur ce dossier (lien ${suffix} absent de l'onglet Pricing).`);
  await post(p, { from: d0, target: tg });
}
// Date d'expiration de l'option (onglet Admin : txtExpiryDate + Save)
async function setExpiry(id: string, iso: string) {
  const p = B(id, "0");
  const d0 = await page(p);
  if (!P.nameEnding(d0, "txtExpiryDate")) throw new Error(`Le dossier ${id} n'a pas de date d'expiration modifiable (ce n'est plus une option ?).`);
  await post(p, { from: d0, set: { txtExpiryDate: P.frDate(iso) }, button: ["cmdSaveStatus", "Save"] });
  const now = P.isoDate(P.fieldsById(await page(p), { prefix: "AdminTabPanel" }).txtExpiryDate);
  if (now !== iso) throw new Error(`La date d'expiration n'a pas été prise (lue : ${now}).`);
}
// Tâches du dossier (onglet Tasks) : marquer faite ou supprimer, par texte
async function taskAction(id: string, match: string, action: "faite" | "supprimer") {
  const p = B(id, "1&InfoTab=1");
  const d0 = await page(p);
  const tg = rowTarget(d0, "dgBQI", match, action === "faite" ? "$lbMarkDone" : "$lbDelete");
  if (!tg) throw new Error(`Tâche « ${cut(match, 60)} » introuvable (ou déjà faite) dans le dossier ${id}.`);
  await post(p, { from: d0, target: tg });
}
// Fiche client CAS (onglet Personal) : ouvre la fiche par son nom exact, lit, change, enregistre
const CAS_FIELDS: Record<string, string> = { civilite: "txtTitle", prenom: "txtFirstName", nom: "txtLastName", naissance: "txtDOB", initiales: "txtInitials" };
async function editCustomer(fiche: string, changes: Record<string, string>) {
  const path = "/Mars3/CASSearch.aspx";
  const last = fiche.trim().split(/\s+/).pop()!;
  const { d: res } = await post(path, { set: { txtName: last, ddlDBase: "0" }, button: ["cmdSearch", "Search"] });
  const t = [...res.querySelectorAll("table[id]")].find((x: any) => /dgList$/.test(x.getAttribute("id")));
  const hits = t ? P.rowsOf(t).filter((r: any) => P.postbackTargets(r, "$Edit").length && P.clean(r.textContent).toLowerCase().includes(fiche.toLowerCase())) : [];
  if (hits.length > 1) throw new Error(`Plusieurs fiches correspondent à « ${fiche} » : précisez le nom exact (voir mars_clients).`);
  const tg = hits[0] && P.postbackTargets(hits[0], "$Edit")[0];
  if (!tg) throw new Error(`Fiche « ${fiche} » introuvable dans la base CAS (voir mars_clients).`);
  const { d: f } = await post(path, { from: res, target: tg });
  const cur = P.fieldsById(f, { prefix: "CASDbases", skipEmpty: false });
  const avant: Record<string, string> = {}, set: Record<string, string> = {};
  for (const [k, v] of Object.entries(changes)) {
    const suf = CAS_FIELDS[k]; if (!suf) throw new Error(`Champ « ${k} » non modifiable : ${Object.keys(CAS_FIELDS).join(", ")}.`);
    avant[k] = k === "naissance" ? (P.isoDate(cur[suf]) ?? "") : (cur[suf] ?? "");
    set[suf] = k === "naissance" && v ? P.frDate(isoIn(v, "naissance")) : k === "nom" ? v.toUpperCase() : v;
  }
  const { d: saved } = await post(path, { from: f, set, button: ["cmdSaveRecord", "Save"] });
  const errs = marsErrors(saved); if (errs.length) throw new Error(`Mars a refusé la fiche : ${errs.join(" ; ")}`);
  return avant;
}
// ---------- e-mails Mars (API JSON de la page Forms/Email.aspx) ----------
// Attention : l'API répond « problème de base de données » si l'URL n'a pas de paramètre : on ajoute toujours ?_=…
async function api(method: "GET" | "POST", path: string, body?: unknown) {
  return serial(async () => {
    if (!loggedIn) await login();
    const go = async () => {
      const u = `${BASE()}/Mars3/${path}${method === "GET" ? (path.includes("?") ? "&" : "?") + "_=" + Date.now() : ""}`;
      const r = await fetch(u, { method, redirect: "manual", body: body === undefined ? undefined : JSON.stringify(body), headers: { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), "User-Agent": "Mozilla/5.0 (Claude AGE connecteur Mars)", Accept: "*/*", "X-Requested-With": "XMLHttpRequest", ...(body === undefined ? {} : { "Content-Type": "application/json; charset=utf-8" }) } });
      keep(r);
      return r;
    };
    let r = await go();
    if (r.status >= 300 && r.status < 400) { await r.body?.cancel(); await login(); r = await go(); }
    const t = await r.text();
    let j: any; try { j = JSON.parse(t); } catch { throw new MarsChanged("API e-mails", `réponse inattendue (${r.status})`); }
    return j;
  });
}
async function emailTemplates(id: string) {
  const d = await page(`/Mars3/Forms/Email.aspx?BookingID=${id}`);
  const opts = P.selectOptions(d, "ddlTemplate").filter((o: any) => o.value && o.value !== "-1");
  expect(opts.length, "écran e-mail", "liste des modèles");
  return opts.map((o: any) => ({ id: o.value, nom: o.text }));
}
async function emailTemplate(id: string, modele: string) {
  const list = await emailTemplates(id);
  const w = modele.toLowerCase().trim();
  const m = list.filter((x) => x.id === modele || x.nom.toLowerCase() === w);
  const t = m.length ? m : list.filter((x) => x.nom.toLowerCase().includes(w));
  if (t.length !== 1) throw new Error(t.length ? `Modèle « ${modele} » ambigu : ${t.map((x) => x.nom).join(" ; ")}.` : `Modèle « ${modele} » introuvable (voir mars_modeles_email).`);
  const j = await api("GET", `api/emails/v2/templates/${t[0].id}/bookings/${id}`);
  if (!j.success) throw new Error(`Mars n'a pas pu préparer le modèle : ${j.message}`);
  return { modele: t[0], email: j.value.Email, pieces: j.value.AvailableAttachments ?? [] };
}
const HTML_ENT: Record<string, string> = { eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", ucirc: "û", ugrave: "ù", icirc: "î", iuml: "ï", euml: "ë", Eacute: "É", rsquo: "’", lsquo: "‘", laquo: "«", raquo: "»", euro: "€", pound: "£", hellip: "…", ndash: "–", mdash: "—" };
const htmlText = (h: string) => P.clean(P.decode(String(h ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&(\w+);/g, (m, e) => HTML_ENT[e] ?? m)));
const PIECES: Record<string, string> = { facture: "Booking_Invoice_As_Pdf", vouchers: "Booking_Voucher_As_Pdf", atol: "ATOL_Certificate" };
// Documents à générer (onglet Documents › Generate Documents) : nom, lien d'aperçu, action Generate
// Lien public (sans connexion) du dernier « Quote Document » généré : Mars ne sait pas le joindre en pièce jointe
async function latestQuoteLink(id: string) {
  const d = await page(`/Mars3/Booking.aspx?BookingID=${id}&ProductTab=8&DocumentBar=4`);
  const t = [...d.querySelectorAll("table[id]")].find((x: any) => /gvListOfDocs$/.test(x.getAttribute("id")));
  const rows = t ? P.rowsOf(t).slice(1).filter((r: any) => /quote/i.test(P.clean(r.textContent))) : [];
  const links = rows.flatMap((r: any) => [...r.querySelectorAll("a")].map((x: any) => x.getAttribute("href") || "").filter((h: string) => /Webdocuments\/documents\//.test(h)));
  const h = links.pop();
  return h ? new URL(h, BASE() + "/Mars3/").toString() : undefined;
}
async function docsToGenerate(id: string) {
  const p = `/Mars3/Booking.aspx?BookingID=${id}&ProductTab=8&DocumentBar=3`;
  const d = await page(p);
  const t = [...d.querySelectorAll("table[id]")].find((x: any) => /gvNewDocs$/.test(x.getAttribute("id")));
  expect(t, "Generate Documents", "liste des documents");
  return { p, d, docs: P.rowsOf(t).slice(1).map((r: any) => { const a = [...r.querySelectorAll("a")].find((x: any) => /hlPreview$/.test(x.getAttribute("id") ?? "")); return { nom: P.clean(P.cellsOf(r)[0]?.textContent), apercu: a ? new URL(a.getAttribute("href"), BASE() + "/Mars3/").toString() : undefined, cible: P.postbackTargets(r, "$lbGenerate")[0] }; }).filter((x: any) => x.nom) };
}
async function cancelBooking(id: string) {
  const p = B(id, "1");
  const d0 = await page(p);
  await post(p, { from: d0, target: P.nameEnding(d0, "lnkPostBack") ?? "ctl00$ContentPlaceHolder1$lnkPostBack", arg: "CancelBooking" });
  const s = await statusOf(id);
  if (!/Cancel/i.test(s.statut)) throw new Error(`Le dossier ${id} n'est pas passé à Cancelled (statut « ${s.statut} »).`);
}

// « Close Booking » de Mars : libère le dossier pour les autres utilisateurs (sinon il reste « ouvert par Marceau Ruis »).
// Ne change ni le statut ni le contenu du dossier.
async function closeBooking(id: string) {
  const p = B(id, "0");
  const d0 = await page(p);
  const tg = P.nameEnding(d0, "lnkPostBack") ?? "ctl00$ContentPlaceHolder1$lnkPostBack";
  await post(p, { from: d0, target: tg, arg: "CloseBooking" });
  opened.delete(id);
}
// Appelée après chaque outil : referme tous les dossiers que le robot a ouverts
export async function releaseBookings() {
  const ids = [...opened]; opened.clear();
  const fails: string[] = [];
  for (const id of ids) { try { await closeBooking(id); } catch (e) { fails.push(`${id} (${(e as Error).message})`); } }
  opened.clear();
  return fails;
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
      name: "mars_documents", title: "Mars : documents d'un dossier", annotations: RO,
      description: "Documents d'un dossier Mars : liste des documents générés (factures, confirmations, vouchers, avec date), liens vers la facture et les vouchers en cours, et sur demande leur texte complet (contenu: facture ou vouchers). Lecture seule.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), contenu: str("Lire aussi le texte", { enum: ["aucun", "facture", "vouchers"] }) }, ["reference"]),
      run: async (a) => {
        const id = refOf(a.reference);
        const d = await page(`/Mars3/Booking.aspx?BookingID=${id}&ProductTab=8&DocumentBar=4`);
        const t = [...d.querySelectorAll("table[id]")].find((x: any) => /gvListOfDocs$/.test(x.getAttribute("id")));
        const rows = t ? P.rowsOf(t).slice(1).map((r: any) => { const c = P.cellsOf(r).map((x: any) => P.clean(x.textContent)); const links = [...r.querySelectorAll("a")].map((x: any) => x.getAttribute("href") || "").filter((h: string) => /Webdocuments/.test(h)).map((h: string) => new URL(h, BASE() + "/Mars3/").toString()); return nonEmpty({ numero: c[1], date: c[2], liens: links.length ? links : undefined }); }).filter((x: any) => x.numero) : [];
        const d8 = await page(`/Mars3/Booking.aspx?BookingID=${id}&ProductTab=8`);
        const href = (re: RegExp) => { const h = [...d8.querySelectorAll("a")].map((x: any) => x.getAttribute("href") || "").find((x: string) => re.test(x)); return h ? new URL(h, BASE() + "/Mars3/").toString() : undefined; };
        const out: any = { reference: id, documents: rows, facture_en_cours: href(/Webdocuments\/Invoice\.aspx/), vouchers_en_cours: href(/Webdocuments\/Vouchers\.aspx/) };
        const want = a.contenu === "facture" ? out.facture_en_cours : a.contenu === "vouchers" ? out.vouchers_en_cours : undefined;
        if (want) { const w = await page(new URL(want).pathname.replace(/^\/age/, "") + new URL(want).search); out.texte = cut(P.clean(w.body?.textContent ?? ""), 12000); }
        return out;
      },
    },
    {
      name: "mars_circuits", title: "Mars : circuits et destinations", annotations: RO,
      description: "Liste les circuits (tours) de Mars : un par destination en sur-mesure (ex. FR-PT-ALGA = Algarve vendu par AGE France), plus FR-Quoting et UK-Quoting pour les devis. Filtre facultatif sur le code ou le titre. Lecture seule.",
      inputSchema: S({ filtre: str("Mot à chercher dans le code ou le titre (facultatif)") }),
      run: async (a) => {
        const d = await page("/Mars3/TourSearch.aspx");
        const g = P.gridById(d, "gvTours");
        expect(g, "Tour Search", "liste des circuits");
        const f = String(a.filtre ?? "").toLowerCase();
        const rows = g!.rows.filter((r: any) => !f || Object.values(r).join(" ").toLowerCase().includes(f));
        return { total: rows.length, colonnes: g!.head, circuits: rows.slice(0, 200) };
      },
    },
    {
      name: "mars_modeles_email", title: "Mars : modèles d'e-mail", annotations: RO,
      description: "Liste les ~50 modèles d'e-mail de Mars (envoi de devis, confirmation, demande de solde, demande de résa hôtel ou golf, bon de commande…). Avec modele, prépare l'e-mail tel que Mars le remplirait pour ce dossier (destinataire, objet, texte, pièces jointes disponibles), sans rien envoyer. Lecture seule.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), modele: str("Nom ou numéro du modèle à préparer (facultatif)") }, ["reference"]),
      run: async (a) => {
        const id = refOf(a.reference);
        if (!a.modele) return { reference: id, modeles: await emailTemplates(id) };
        const t = await emailTemplate(id, String(a.modele));
        return { reference: id, modele: t.modele.nom, de: t.email.From?.Address, a: (t.email.To ?? []).map((x: any) => x.Address ?? x.DisplayName), cc: (t.email.Cc ?? []).map((x: any) => x.Address), objet: t.email.Subject, texte: cut(htmlText(t.email.Body), 4000), pieces_jointes_disponibles: t.pieces.map((p: any) => p.FileName) };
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
  // ---------- outils d'écriture ----------
  const WR = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
  const IMP = { readOnlyHint: false, destructiveHint: true, openWorldHint: true };
  const LOCKED = { verrouille: true, message: "L'écriture dans Mars n'est pas encore activée pour ce connecteur (secret MARS_WRITE). Rien n'a été fait : préparez le devis dans la conversation et saisissez-le dans Mars, ou demandez à Marceau d'activer l'écriture." };
  // Aperçu sans confirmer, puis : photo avant → action → photo après → journal
  // Actions importantes (passer en réservation, solder, e-mail…) et toute écriture dans un dossier qui n'est plus
  // un devis : signalées dans l'aperçu ; la seconde confirmation est la fenêtre d'autorisation de Claude
  // (outils réglés sur « Demander l'autorisation » dans Claude Team, marqués destructiveHint).
  const write = async (o: { tool: string; booking?: string; action: string; apercu: any; confirmer: boolean; important?: string; mot?: string; run: (id?: string) => Promise<any> }) => {
    if (!ctx.writeEnabled()) return LOCKED;
    let important = o.important;
    if (o.booking) {
      const st = await statusOf(o.booking);
      if (/Cancel/i.test(st.statut)) throw new Error(`Dossier ${o.booking} annulé : Claude n'y écrit plus.`);
      if (!/^Option/i.test(st.statut)) important = [important, `le dossier est au statut « ${st.statut} » (réservation, plus un simple devis)`].filter(Boolean).join(" ; ");
    }
    if (!o.confirmer) return { apercu: o.apercu, ...(important ? { action_importante: important } : {}), a_faire: important ? `Action importante (${important}) : rien n'a été écrit. Montrez l'aperçu, dites clairement pourquoi c'est important et demandez l'accord explicite de la personne. Relancez ensuite avec confirmer: true : Claude affichera sa fenêtre d'autorisation, que la personne valide elle-même.` : "Rien n'a encore été écrit. Montrez cet aperçu à la personne ; relancez avec confirmer: true seulement après son accord." };
    const before = await snap(o.booking);
    const jid = await ctx.journal.add({ tool: o.tool, booking: o.booking, action: o.action + (important ? " [action importante]" : ""), before, ok: false, error: "en cours" });
    try {
      const res = await o.run(o.booking);
      const id = res?.reference ?? o.booking;
      const after = id ? await snap(id) : null;
      await ctx.journal.update(jid, { after: { ...(after ?? {}), _resultat: res, _args: o.apercu }, ok: true, booking: id });
      return { ok: true, entree_journal: jid, ...res, dossier: after && { reference: id, statut: (after as any).statut, circuit: (after as any).circuit?.code, itineraire: (after as any).itineraire, prix: (after as any).prix }, annuler: res?.irreversible ? "Cette action ne se défait pas automatiquement." : `mars_annuler avec entree=${jid} pour revenir en arrière.`, lien: id ? `${BASE()}${B(id, "0")}` : undefined };
    } catch (e) {
      const after = o.booking ? await snap(o.booking) : null;
      await ctx.journal.update(jid, { after: { ...(after ?? {}), _args: o.apercu }, ok: false, error: (e as Error).message });
      throw new Error(`${(e as Error).message} (entrée de journal ${jid} : vérifiez le dossier avec mars_dossier).`);
    }
  };
  const CONF = bool("false (par défaut) = aperçu seulement, rien n'est écrit ; true = écrire dans Mars, après accord explicite de la personne sur l'aperçu");
  tools.push(
    {
      name: "mars_creer_devis", title: "Mars : créer un devis", annotations: WR,
      description: "Crée un dossier devis dans Mars (statut Option, circuit FR-Quoting pour AGE France ou UK-Quoting pour AGE Ltd, expiration J+2 réglée par Mars), avec son client principal (fiche CAS existante, ou nouvelle fiche nom / prénom) et une note facultative (ex. le calcul du devis). Ensuite mars_ajouter_ligne et mars_ajouter_prix. Sans confirmer: true, montre seulement l'aperçu. Annulable avec mars_annuler (le dossier passe à Cancelled).",
      inputSchema: S({ societe: str("FR = AGE France (SARL, EUR), UK = AGE Ltd (GBP)", { enum: ["FR", "UK"] }), nom: str("Nom de famille du client principal"), prenom: str("Prénom"), civilite: str("Mr, Mrs, Ms…"), fiche_existante: str("Nom exact d'une fiche CAS existante (vu avec mars_clients), pour ne pas créer de doublon"), note: str("Note du dossier (facultative)"), confirmer: CONF }, ["societe", "nom"]),
      run: async (a) => {
        const societe = a.societe === "UK" ? "UK" : "FR";
        const c = { nom: need(a.nom, "le nom du client"), prenom: a.prenom, civilite: a.civilite, fiche_existante: a.fiche_existante };
        return write({ tool: "mars_creer_devis", action: `nouveau devis ${societe}-Quoting pour ${c.prenom ?? ""} ${c.nom}`.replace(/\s+/g, " "), confirmer: a.confirmer === true,
          apercu: { circuit: `${societe}-Quoting`, statut: "Option (expiration J+2)", client_principal: c.fiche_existante ? `fiche existante « ${c.fiche_existante} »` : `nouvelle fiche ${c.civilite ?? ""} ${c.prenom ?? ""} ${c.nom.toUpperCase()}`.replace(/\s+/g, " "), note: a.note },
          run: async () => {
            const id = await createBooking(societe);
            const out: any = { reference: id };
            try { out.client = await setLeadBooker(id, c); if (a.note) { await addNote(id, String(a.note)); out.note = "ajoutée"; } }
            catch (e) { out.reste_a_faire = `Dossier ${id} créé mais : ${(e as Error).message}`; }
            try { if (await markupZero(id)) out.mark_up = "Mark Up remis à 0 %"; } catch (e) { out.mark_up = `Mark Up non remis à 0 : ${(e as Error).message}`; }
            return out;
          } });
      },
    },
    {
      name: "mars_fermer_dossier", title: "Mars : fermer (libérer) un dossier", annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
      description: "Fait « Close Booking » dans Mars : libère un dossier resté ouvert au nom du compte du connecteur, pour que l'équipe puisse de nouveau le modifier. Ne change ni le statut ni le contenu. Le connecteur ferme déjà tout seul les dossiers qu'il ouvre, à la fin de chaque demande : cet outil sert si un dossier est resté bloqué.",
      inputSchema: S({ reference: str("Référence du dossier Mars") }, ["reference"]),
      run: async (a) => { const id = refOf(a.reference); await closeBooking(id); return { dossier: id, ferme: true, note: "Dossier libéré dans Mars (Close Booking)." }; },
    },
    {
      name: "mars_ajouter_ligne", title: "Mars : ajouter une ligne d'itinéraire", annotations: WR,
      description: "Ajoute une ligne à l'itinéraire d'un dossier Mars (dans un dossier confirmé : action importante), de n'importe quel type Mars : divers (golf, hôtel comme dans leurs dossiers), horaires (vols et transferts avec heure de début et de fin, comme dans leurs dossiers), vol (aller et retour), voiture, ferry, train. Un hôtel se met en « divers », catégorie hôtel, comme dans leurs dossiers. Avec date, description, horaires et étape retour, fournisseur (nom tel qu'il est dans Mars), devise fournisseur, référence fournisseur, commentaire du voucher et coût fournisseur (pour la marge). Par défaut AUCUN voyageur n'est rattaché à la ligne (comme dans leurs dossiers : sinon « TBN » s'imprime sur les confirmations) ; ne rattache des voyageurs (paramètre voyageurs) que si la personne le demande, en général sur la seule ligne d'hôtel. Sans confirmer: true, montre seulement l'aperçu. Annulable avec mars_annuler (la ligne est supprimée).",
      inputSchema: S({ reference: str("Référence du devis Mars"), type: str("Type de ligne Mars (divers par défaut)", { enum: ["divers", "horaires", "vol", "voiture", "ferry", "train"] }), categorie: str("Catégorie", { enum: ["golf", "hôtel", "vol", "transfert", "voiture", "divers"] }), heure_debut: str("Heure de début HH:MM (horaires, vol, voiture…)"), heure_fin: str("Heure de fin HH:MM"), date_fin: str("Date de fin AAAA-MM-JJ (départ de l'hôtel, arrivée d'un vol de nuit…)"), retour: { type: "object", description: "Étape retour d'un vol, d'une location de voiture ou d'une ligne à horaires", properties: { date: str("AAAA-MM-JJ"), description: str("ex. « Faro - Lyon »"), heure_debut: str("HH:MM"), date_fin: str("AAAA-MM-JJ"), heure_fin: str("HH:MM") } }, ref_billet: str("Référence du billet électronique"), commissionnable: { type: "boolean", description: "Ligne commissionnable" }, imprimer_voucher: { type: "boolean", description: "Imprimer un voucher pour cette ligne" }, description: str("Description (ex. « Vale do Lobo Ocean – 2 golfeurs – 10h12 »)"), date: DATE("Date de la prestation"), fournisseur: str("Fournisseur tel qu'il s'appelle dans Mars"), devise: str("Devise du fournisseur (EUR, GBP…)"), ref_fournisseur: str("Référence chez le fournisseur"), voucher: str("Commentaire imprimé sur le voucher"), cout_fournisseur: { type: "number", description: "Coût fournisseur total de la ligne, dans la devise du fournisseur (donne la marge dans Mars)" }, prix: { type: "number", description: "Prix de vente de la ligne (0 par défaut : en tarification manuelle, le prix est sur les lignes de prix)" }, libelle_cout: str("Libellé de la ligne de coût (sinon la description)"), voyageurs: { type: "array", items: { type: "string" }, description: "Seulement si la personne le demande : noms des voyageurs à rattacher à la ligne (ex. [\"TBN\"], [\"Ferreboeuf\"]) ou [\"tous\"]. Par défaut aucun." }, confirmer: CONF }, ["reference", "description", "date"]),
      run: async (a) => {
        const id = refOf(a.reference);
        const opt = (v: any, w: string) => (v ? isoIn(v, w) : undefined);
        const r = a.retour && typeof a.retour === "object" ? { ...a.retour, date: opt(a.retour.date, "date du retour"), date_fin: opt(a.retour.date_fin, "date de fin du retour") } : undefined;
        const l = { description: need(a.description, "la description"), date: isoIn(a.date, "date"), type: a.type, heure_debut: a.heure_debut, heure_fin: a.heure_fin, date_fin: opt(a.date_fin, "date de fin"), retour: r, hotel: a.hotel, ref_billet: a.ref_billet, commissionnable: a.commissionnable, imprimer_voucher: a.imprimer_voucher, categorie: a.categorie, fournisseur: a.fournisseur, devise: a.devise, ref_fournisseur: a.ref_fournisseur, voucher: a.voucher, cout_fournisseur: a.cout_fournisseur === undefined ? undefined : Number(a.cout_fournisseur), prix: a.prix === undefined ? undefined : Number(a.prix), libelle_cout: a.libelle_cout, voyageurs: Array.isArray(a.voyageurs) ? a.voyageurs.map(String) : (a.voyageurs ? [String(a.voyageurs)] : undefined) };
        return write({ tool: "mars_ajouter_ligne", booking: id, action: `ligne : ${cut(l.description, 120)}`, confirmer: a.confirmer === true, apercu: { dossier: id, ...l }, run: async () => { const notes = await addItineraryLine(id, l); return { ligne: l.description, ...(notes.length ? { remarques: notes } : {}) }; } });
      },
    },
    {
      name: "mars_ajouter_prix", title: "Mars : ajouter une ligne de prix", annotations: WR,
      description: "Ajoute une ligne de prix manuelle dans l'onglet Pricing d'un devis Mars (dans un dossier confirmé : action importante), ex. « Séjour golf 7 nuits – prix par personne » × 4 à 1 290. Montant dans la devise du dossier. Sans confirmer: true, montre seulement l'aperçu. Annulable avec mars_annuler.",
      inputSchema: S({ reference: str("Référence du devis Mars"), description: str("Libellé de la ligne de prix"), quantite: { type: "number", description: "Quantité (souvent le nombre de personnes)" }, montant: { type: "number", description: "Prix unitaire dans la devise du dossier" }, confirmer: CONF }, ["reference", "description", "quantite", "montant"]),
      run: async (a) => {
        const id = refOf(a.reference);
        const l = { description: need(a.description, "le libellé"), quantite: Number(a.quantite), montant: Number(a.montant) };
        if (!(l.quantite > 0) || !Number.isFinite(l.montant)) throw new Error("Quantité et montant doivent être des nombres.");
        return write({ tool: "mars_ajouter_prix", booking: id, action: `prix : ${cut(l.description, 100)} ${l.quantite} × ${l.montant}`, confirmer: a.confirmer === true, apercu: { dossier: id, ...l, total: Math.round(l.quantite * l.montant * 100) / 100 }, run: async () => { await addPriceLine(id, l); const mk = await markupZero(id).then((x) => x ? "Mark Up remis à 0 %" : undefined, (e) => `Mark Up non remis à 0 : ${(e as Error).message}`); return { prix: l, ...(mk ? { mark_up: mk } : {}) }; } });
      },
    },
    {
      name: "mars_ajouter_note", title: "Mars : ajouter une note", annotations: WR,
      description: "Ajoute une note (Booking Note) à un devis Mars, action importante si le dossier est confirmé : par exemple le détail du calcul du devis. Sans confirmer: true, montre seulement l'aperçu. Annulable avec mars_annuler.",
      inputSchema: S({ reference: str("Référence du devis Mars"), texte: str("Texte de la note"), confirmer: CONF }, ["reference", "texte"]),
      run: async (a) => {
        const id = refOf(a.reference); const texte = need(a.texte, "le texte");
        return write({ tool: "mars_ajouter_note", booking: id, action: `note : ${cut(texte, 100)}`, confirmer: a.confirmer === true, apercu: { dossier: id, note: texte }, run: async () => { await addNote(id, texte); return { note: cut(texte, 200) }; } });
      },
    },
    {
      name: "mars_modifier_dossier", title: "Mars : modifier un devis", annotations: WR,
      description: "Change un réglage d'un devis Mars (dans un dossier confirmé : action importante) dans l'onglet Admin : marque (AGE France / AGE Ltd), langue, provenance (response code) ou type de traitement. La valeur d'avant est gardée : mars_annuler la remet. Sans confirmer: true, montre seulement l'aperçu.",
      inputSchema: S({ reference: str("Référence du devis Mars"), champ: str("Réglage", { enum: Object.keys(ADMIN_FIELDS) }), valeur: str("Nouvelle valeur, telle qu'elle apparaît dans la liste de Mars"), confirmer: CONF }, ["reference", "champ", "valeur"]),
      run: async (a) => {
        const id = refOf(a.reference); const champ = need(a.champ, "le champ"); const valeur = need(a.valeur, "la valeur");
        const admin = (await snap(id) as any).admin ?? {};
        const key = ({ marque: "marque", langue: "langue", provenance: "provenance", type_traitement: "type_traitement", devise: "devise", billetterie: "billetterie", tarification_liste: "tarification" } as any)[champ];
        return write({ tool: "mars_modifier_dossier", booking: id, action: `${champ} : ${admin[key] ?? "?"} → ${valeur}`, confirmer: a.confirmer === true, apercu: { dossier: id, champ, avant: admin[key], apres: valeur }, run: async () => ({ champ, valeur: await setAdminField(id, champ, valeur), avant: admin[key] }) });
      },
    },
    {
      name: "mars_modifier_ligne", title: "Mars : modifier une ligne d'itinéraire", annotations: WR,
      description: "Modifie une ligne de l'itinéraire d'un devis Mars (dans un dossier confirmé : action importante), désignée par son numéro dans mars_dossier (1 = première) : description, date, horaires (début, fin, étape retour), fournisseur, devise, références, commentaire du voucher, catégorie. Les valeurs d'avant sont gardées : mars_annuler les remet. Sans confirmer: true, montre seulement l'aperçu.",
      inputSchema: S({ reference: str("Référence du devis Mars"), ligne: int("Numéro de la ligne (1 = première, dans l'ordre de mars_dossier : Mars trie par date)"), description_actuelle: str("Description actuelle de cette ligne (ou un morceau), pour être sûr de modifier la bonne"), description: str("Nouvelle description"), date: DATE("Nouvelle date"), fournisseur: str("Nouveau fournisseur (nom dans Mars)"), devise: str("Devise fournisseur"), ref_fournisseur: str("Référence fournisseur"), voucher: str("Commentaire du voucher"), categorie: str("Catégorie (lignes Misc)"), date_depart: str("Date de début de l'étape (lignes à horaires), AAAA-MM-JJ"), heure_debut: str("Heure de début, HH:MM (vol, transfert…)"), date_arrivee: str("Date de fin de l'étape, AAAA-MM-JJ"), heure_fin: str("Heure de fin, HH:MM"), retour_date: str("Date de l'étape retour, AAAA-MM-JJ"), retour_description: str("Description de l'étape retour"), retour_heure_debut: str("Heure de début du retour"), retour_heure_fin: str("Heure de fin du retour"), ref_billet: str("Référence du billet électronique"), confirmer: CONF }, ["reference", "ligne", "description_actuelle"]),
      run: async (a) => {
        const id = refOf(a.reference); const ligne = Number(a.ligne);
        const changes: Record<string, string> = {};
        for (const k of Object.keys(LINE_FIELDS)) if (a[k] !== undefined && a[k] !== null) changes[k] = String(a[k]);
        if (!Object.keys(changes).length) throw new Error("Indiquez au moins un champ à changer.");
        const cur = ((await snap(id) as any).itineraire ?? [])[ligne - 1];
        if (!cur) throw new Error(`Ligne ${ligne} introuvable dans le dossier ${id}.`);
        const want = need(a.description_actuelle, "la description actuelle de la ligne").toLowerCase();
        if (!String(cur.description ?? "").toLowerCase().includes(want)) throw new Error(`La ligne ${ligne} est « ${cur.description} », pas « ${a.description_actuelle} » : relisez mars_dossier (Mars trie les lignes par date).`);
        return write({ tool: "mars_modifier_ligne", booking: id, action: `ligne ${ligne} (${cut(cur.description, 60)}) : ${Object.keys(changes).join(", ")}`, confirmer: a.confirmer === true, apercu: { dossier: id, ligne, actuelle: cur, changements: changes }, run: async () => ({ ligne, ...(await editItineraryLine(id, ligne, changes, cur.description)), apres: changes }) });
      },
    },
    {
      name: "mars_passer_en_reservation", title: "Mars : passer un devis sur sa destination", annotations: { ...WR, destructiveHint: true },
      description: "ACTION IMPORTANTE (fenêtre d'autorisation). Transfère un dossier sur le circuit de sa destination, comme « Transfer Booking » dans Mars : par exemple un devis accepté de FR-Quoting vers FR-PT-ALGA (codes : mars_circuits). L'ancien circuit est gardé : mars_annuler le remet.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), circuit: str("Code du circuit de destination (ex. FR-PT-ALGA)"), confirmer: CONF }, ["reference", "circuit"]),
      run: async (a) => {
        const id = refOf(a.reference); const code = need(a.circuit, "le code du circuit").toUpperCase();
        const st = await statusOf(id);
        return write({ tool: "mars_passer_en_reservation", booking: id, action: `circuit ${st.circuit} → ${code}`, mot: "TRANSFERT", important: "le dossier change de circuit (destination), comme une mise en réservation", confirmer: a.confirmer === true, apercu: { dossier: id, circuit_actuel: st.circuit, nouveau_circuit: code, statut: st.statut }, run: async () => { await transferBooking(id, code); return { avant: st.circuit, circuit: code }; } });
      },
    },
    {
      name: "mars_solder", title: "Mars : marquer un dossier soldé", annotations: { ...WR, destructiveHint: true },
      description: "ACTION IMPORTANTE (fenêtre d'autorisation, ne se défait pas). Clique « Set Fully Paid » dans l'onglet Pricing : le dossier passe à Fully Paid. Seulement quand le client a vraiment tout payé.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), confirmer: CONF }, ["reference"]),
      run: async (a) => {
        const id = refOf(a.reference); const pr = (await snap(id) as any).prix ?? {};
        return write({ tool: "mars_solder", booking: id, action: "Set Fully Paid", mot: "SOLDER", important: "le dossier passe à Fully Paid et Mars ne permet pas de revenir en arrière", confirmer: a.confirmer === true, apercu: { dossier: id, prix_total: pr.prix_total, encaisse: pr.encaisse, reste_du: pr.reste_du, devise: pr.devise }, run: async () => { await pricingLink(id, "lnkSetFullyPaid"); return { statut: (await statusOf(id)).statut, irreversible: true }; } });
      },
    },
    {
      name: "mars_tarification", title: "Mars : tarification manuelle ou automatique", annotations: IMP,
      description: "ACTION IMPORTANTE (fenêtre d'autorisation). Bascule la tarification du dossier entre manuelle (lignes de prix saisies, ce que fait l'agence) et automatique (prix calculés par Mars depuis les lignes), comme « Pricing to Auto / Manual ». mars_annuler rebascule.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), confirmer: CONF }, ["reference"]),
      run: async (a) => {
        const id = refOf(a.reference); const mode = ((await snap(id) as any).prix ?? {}).mode;
        return write({ tool: "mars_tarification", booking: id, action: `tarification ${mode} → ${mode === "manuel" ? "automatique" : "manuel"}`, mot: "TARIFICATION", important: "les prix du dossier peuvent changer", confirmer: a.confirmer === true, apercu: { dossier: id, mode_actuel: mode, nouveau_mode: mode === "manuel" ? "automatique" : "manuel" }, run: async () => { await pricingLink(id, "lnkPricingModel"); return { avant: mode, mode: ((await snap(id) as any).prix ?? {}).mode }; } });
      },
    },
    {
      name: "mars_prolonger_option", title: "Mars : changer la date d'expiration d'un devis", annotations: WR,
      description: "Change la date d'expiration de l'option d'un devis Mars (onglet Admin), par exemple pour prolonger un devis. L'ancienne date est gardée : mars_annuler la remet. Sans confirmer: true, montre seulement l'aperçu.",
      inputSchema: S({ reference: str("Référence du devis Mars"), date: DATE("Nouvelle date d'expiration"), confirmer: CONF }, ["reference", "date"]),
      run: async (a) => {
        const id = refOf(a.reference); const iso = isoIn(a.date, "date"); const av = (await snap(id) as any).admin?.expiration_option;
        return write({ tool: "mars_prolonger_option", booking: id, action: `expiration ${av ?? "?"} → ${iso}`, confirmer: a.confirmer === true, apercu: { dossier: id, expiration_actuelle: av, nouvelle_expiration: iso }, run: async () => { await setExpiry(id, iso); return { avant: av, expiration: iso }; } });
      },
    },
    {
      name: "mars_tache", title: "Mars : tâche d'un dossier", annotations: IMP,
      description: "Marque faite (« Mark as Done ») ou supprime une tâche d'un dossier Mars, désignée par un morceau de son texte (voir mars_dossier, rubrique tâches). Supprimer est une action importante. Ne se défait pas automatiquement.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), tache: str("Un morceau du texte de la tâche"), action: str("Action", { enum: ["faite", "supprimer"] }), confirmer: CONF }, ["reference", "tache", "action"]),
      run: async (a) => {
        const id = refOf(a.reference); const t = need(a.tache, "la tâche"); const act = a.action === "supprimer" ? "supprimer" : "faite";
        const found = ((await snap(id) as any).taches ?? []).filter((x: any) => String(x.description ?? "").toLowerCase().includes(t.toLowerCase()));
        if (!found.length) throw new Error(`Aucune tâche du dossier ${id} ne contient « ${t} ».`);
        if (found.length > 1) throw new Error(`Plusieurs tâches contiennent « ${t} » : ${found.map((x: any) => cut(x.description, 60)).join(" ; ")}. Précisez.`);
        return write({ tool: "mars_tache", booking: id, action: `tâche ${act} : ${cut(found[0].description, 80)}`, mot: act === "supprimer" ? "SUPPRIMER TACHE" : undefined, important: act === "supprimer" ? "la tâche sera supprimée de Mars" : undefined, confirmer: a.confirmer === true, apercu: { dossier: id, tache: found[0], action: act }, run: async () => { await taskAction(id, t, act); return { tache: found[0].description, action: act, irreversible: true }; } });
      },
    },
    {
      name: "mars_modifier_client", title: "Mars : modifier une fiche client", annotations: WR,
      description: "Modifie une fiche de la base clients Mars (CAS), désignée par son nom exact tel que mars_clients l'affiche : civilité, prénom, nom, initiales, date de naissance. Les valeurs d'avant sont gardées : mars_annuler les remet. Sans confirmer: true, montre seulement l'aperçu.",
      inputSchema: S({ fiche: str("Nom exact de la fiche (ex. « Mr F Roullier »)"), civilite: str("Civilité"), prenom: str("Prénom"), nom: str("Nom"), initiales: str("Initiales"), naissance: DATE("Date de naissance"), confirmer: CONF }, ["fiche"]),
      run: async (a) => {
        const fiche = need(a.fiche, "la fiche"); const changes: Record<string, string> = {};
        for (const k of Object.keys(CAS_FIELDS)) if (a[k] !== undefined && a[k] !== null) changes[k] = String(a[k]);
        if (!Object.keys(changes).length) throw new Error("Indiquez au moins un champ à changer.");
        return write({ tool: "mars_modifier_client", action: `fiche ${fiche} : ${Object.entries(changes).map(([k, v]) => `${k} → ${v}`).join(", ")}`, confirmer: a.confirmer === true, apercu: { fiche, changements: changes }, run: async () => ({ fiche, avant: await editCustomer(fiche, changes), apres: changes }) });
      },
    },
    {
      name: "mars_envoyer_email", title: "Mars : envoyer un e-mail depuis un dossier", annotations: { ...WR, destructiveHint: true },
      description: "ACTION IMPORTANTE (fenêtre d'autorisation, ne se défait pas). Envoie un e-mail depuis Mars, rangé dans le dossier (expéditeur : l'adresse de réservation de l'agence). Soit à partir d'un modèle Mars (mars_modeles_email), soit avec objet et texte libres ; pièces jointes possibles : facture, vouchers, atol (les derniers documents générés) ; avec devis: true, un bouton « Voir votre devis » mène au dernier devis Mars généré. L'aperçu montre exactement le destinataire, l'objet, le texte et les pièces.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), modele: str("Modèle Mars (nom ou numéro), facultatif"), a: { type: "array", items: { type: "string" }, description: "Adresses des destinataires (sinon celles du modèle)" }, cc: { type: "array", items: { type: "string" }, description: "Copie" }, objet: str("Objet (sinon celui du modèle)"), texte: str("Texte de l'e-mail (sinon celui du modèle) ; HTML accepté"), pieces_jointes: { type: "array", items: { type: "string", enum: ["facture", "vouchers", "atol"] }, description: "Pièces jointes" }, devis: { type: "boolean", description: "Ajoute au mail un bouton « Voir votre devis » vers le dernier devis Mars généré (Quote Document). L'agence ne l'utilise pas d'habitude : préférez propositions." }, propositions: { type: "array", description: "Le devis tel que l'agence l'écrit dans ses e-mails (modèle « Envoi devis manuel ») : un bloc par proposition, inséré après la signature, avec leur mise en forme (titre surligné orange, « Cette proposition pour N personnes comprend : » en gras, une ligne par élément, montant par personne en gras rouge foncé, validité surlignée jaune).", items: { type: "object", properties: { titre: str("Nom de l'hôtel, ex. « Hôtel Elba Estepona Gran Hotel & Thalasso Spa »"), personnes: int("Nombre de personnes"), contenu: { type: "array", items: { type: "string" }, description: "Une ligne par élément, dans leur ordre : chambres, nuits et formule, « Arrivée le 17 décembre 2026 », « Départ le … », golfeurs et green fees, extras" }, montant_par_personne: { type: "number", description: "Montant du séjour par personne" }, montant_texte: str("À la place du nombre, la phrase exacte du montant si elle est particulière (ex. « 1985€ - Points de fidélité (10€) 1975€ »)"), validite: str("Phrase de validité, ex. « Cette proposition est valable pour une réservation avant le 11/12/2026 mais je ne peux pas vous garantir la disponibilité jusqu'au jour de la réservation. »") }, required: ["titre", "personnes", "contenu"] } }, confirmer: CONF }, ["reference"]),
      run: async (a) => {
        const id = refOf(a.reference);
        const t = a.modele ? await emailTemplate(id, String(a.modele)) : null;
        const mail = (xs: any) => (xs ?? []).map((x: any) => String(x).trim()).filter(Boolean).map((x: string) => { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)) throw new Error(`Adresse e-mail invalide : ${x}`); return { Address: x, DisplayName: null }; });
        const to = a.a?.length ? mail(a.a) : (t?.email.To ?? []).filter((x: any) => x.Address);
        if (!to.length) throw new Error("Aucun destinataire : donnez a (le modèle n'a pas d'adresse pour ce client).");
        const subject = a.objet ?? t?.email.Subject; if (!subject) throw new Error("Il manque l'objet.");
        const bodyIn = a.texte ?? t?.email.Body; if (!bodyIn) throw new Error("Il manque le texte.");
        let body = /<\w+[^>]*>/.test(bodyIn) ? bodyIn : String(bodyIn).split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br />")}</p>`).join("\n");
        const remarques: string[] = [];
        if (Array.isArray(a.propositions) && a.propositions.length) {
          const esc = (x: any) => String(x ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
          const sym = /Ref(?:erence)?\s+S\d/i.test(String(subject)) ? "£" : "€"; // F… = AGE France (EUR), S… = AGE Ltd (GBP)
          const many = a.propositions.length > 1;
          const blocs = a.propositions.map((pr: any, i: number) => {
            const n = Number(pr.personnes);
            const m = pr.montant_texte ? esc(pr.montant_texte) : pr.montant_par_personne !== undefined ? `${Number(pr.montant_par_personne).toLocaleString("fr-FR", { maximumFractionDigits: 2, useGrouping: false }).replace(/\u202f|\u00a0/g, " ")}${sym}` : "";
            return `<div><span style="background-color:#FF8C00;">${many ? `Proposition ${i + 1} : ` : ""}${esc(pr.titre)}</span></div>\n<div>&nbsp;</div>\n<div><strong>Cette proposition pour ${n} ${n > 1 ? "personnes" : "personne"} comprend :</strong></div>\n<div>&nbsp;</div>\n<div>${(pr.contenu ?? []).map(esc).join("<br>\n")}</div>\n` +
              (m ? `<p><span style="color:#800000;"><strong>Montant du séjour par personne : ${m}</strong></span></p>\n` : "") +
              (pr.validite ? `<p><span style="background-color:#FFFF00;">${esc(pr.validite)}</span></p>\n` : "") + `<p>&nbsp;</p>`;
          }).join("\n");
          // Comme dans leurs e-mails : les propositions viennent juste après la signature, avant la fidélité / la validité / les informations importantes
          const marks = [/<p>\s*Suite &agrave; votre dernier s/i, /<p>\s*Suite à votre dernier s/i, /Cette offre est valable/i, /Informations importantes/i].map((re) => body.search(re)).filter((x) => x >= 0);
          const at = marks.length ? Math.min(...marks) : -1;
          body = at >= 0 ? body.slice(0, at) + blocs + "\n" + body.slice(at) : body + "\n" + blocs;
        }
        // Champs que Mars n'a pas su remplir (ex. « [Customer Loyalty NOT AVAILABLE] ») : le paragraphe est retiré
        const before = body.length;
        body = body.replace(/<p>(?:(?!<\/p>)[\s\S])*NOT AVAILABLE\](?:(?!<\/p>)[\s\S])*<\/p>/g, "");
        if (body.length !== before) remarques.push("Paragraphe(s) avec un champ Mars vide (« NOT AVAILABLE ») retiré(s).");
        if (/NOT AVAILABLE\]/.test(body)) remarques.push("Il reste un champ Mars vide « NOT AVAILABLE » dans le texte : à corriger avant l'envoi.");
        let lienDevis: string | undefined;
        if (a.devis) {
          lienDevis = await latestQuoteLink(id);
          if (!lienDevis) throw new Error("Aucun devis Mars généré pour ce dossier : lancez d'abord mars_generer_document avec « Quote Document ».");
          const btn = `<p style="margin:24px 0"><a href="${lienDevis}" style="background:#042662;color:#ffffff;padding:12px 22px;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold;display:inline-block">Voir votre devis</a></p>`;
          body = /<\/body>/i.test(body) ? body.replace(/<\/body>/i, btn + "</body>") : body + "\n" + btn;
        }
        let pieces: any[] = [];
        if (a.pieces_jointes?.length) {
          const avail = t ? t.pieces : (await emailTemplate(id, (await emailTemplates(id))[0].id)).pieces;
          pieces = a.pieces_jointes.map((k: string) => { const p = avail.find((x: any) => x.ContentDisposition === PIECES[k]); if (!p) throw new Error(`Pas de ${k} disponible pour ce dossier (générez d'abord le document dans Mars).`); return p; });
        }
        const payload = { To: to, Cc: mail(a.cc), Bcc: [], Subject: subject, Body: body, Attachments: pieces };
        return write({ tool: "mars_envoyer_email", booking: id, action: `e-mail « ${cut(subject, 80)} » à ${to.map((x: any) => x.Address).join(", ")}`, mot: "ENVOI", important: "un e-mail part vraiment, au nom de l'agence, et ne peut pas être rappelé", confirmer: a.confirmer === true,
          apercu: { dossier: id, de: t?.email.From?.Address ?? "adresse de réservation de l'agence", a: to.map((x: any) => x.Address), cc: payload.Cc.map((x: any) => x.Address), objet: subject, texte: cut(htmlText(body), 4000), pieces_jointes: pieces.map((p) => p.FileName), ...(lienDevis ? { lien_devis: lienDevis } : {}), ...(remarques.length ? { remarques } : {}) },
          run: async () => { const j = await api("POST", `api/emails/bookings/${id}`, payload); if (!j.success) throw new Error(`Mars n'a pas envoyé l'e-mail : ${j.message}`); return { envoye: true, a: to.map((x: any) => x.Address), objet: subject, irreversible: true }; } });
      },
    },
    {
      name: "mars_generer_document", title: "Mars : générer un document", annotations: IMP,
      description: "Génère un document Mars pour un dossier, comme « Generate Documents » : document de devis (Quote Document), facture pro forma (Proforma Invoice), selon ce que Mars propose pour ce dossier. Sans confirmer, liste les documents possibles avec un aperçu du texte. La pro forma est une action importante. Le document généré se retrouve dans mars_documents et peut être joint à un e-mail.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), document: str("Nom du document (ex. « Quote Document », « Proforma Invoice »)"), confirmer: CONF }, ["reference"]),
      run: async (a) => {
        const id = refOf(a.reference);
        const { docs } = await docsToGenerate(id);
        if (!a.document) return { reference: id, documents_possibles: docs.map((x: any) => ({ nom: x.nom, apercu: x.apercu })) };
        const w = String(a.document).toLowerCase();
        const doc = docs.find((x: any) => x.nom.toLowerCase() === w) ?? docs.find((x: any) => x.nom.toLowerCase().includes(w));
        if (!doc) throw new Error(`Document « ${a.document} » non proposé pour ce dossier : ${docs.map((x: any) => x.nom).join(", ")}.`);
        let texte: string | undefined;
        if (doc.apercu && a.confirmer !== true) { try { const u = new URL(doc.apercu); const pv = await page(u.pathname.replace(/^\/age/, "") + u.search); texte = cut(P.clean(pv.body?.textContent ?? ""), 3000); } catch { /* aperçu facultatif */ } }
        const quote = /quote/i.test(doc.nom);
        return write({ tool: "mars_generer_document", booking: id, action: `document généré : ${doc.nom}`, mot: quote ? undefined : "DOCUMENT", important: quote ? undefined : "un document officiel (pro forma / facture) est créé dans Mars", confirmer: a.confirmer === true, apercu: { dossier: id, document: doc.nom, apercu: doc.apercu, texte },
          run: async () => { const { p, d, docs: again } = await docsToGenerate(id); const tg = again.find((x: any) => x.nom === doc.nom)?.cible; if (!tg) throw new MarsChanged("Generate Documents", "lien Generate"); await post(p, { from: d, target: tg }); return { document: doc.nom, irreversible: true }; } });
      },
    },
    {
      name: "mars_pdf", title: "Mars : PDF de devis ou de pro forma (charte AGE)", annotations: RO,
      description: "Fabrique le PDF d'un dossier Mars à la charte AGE : devis ou facture pro forma, avec le client, les dates, l'itinéraire regroupé (vols, transferts, hébergement, golf), les lignes de prix, le total, et les mentions légales de la SARL ou de la Ltd selon la marque du dossier (en anglais si la langue du dossier est l'anglais). Renvoie un lien de téléchargement privé valable 14 jours. Mars ne sait pas joindre ce PDF à ses e-mails ; le connecteur Outlook non plus : pour l'envoyer, donne le lien à la personne et prépare le brouillon Outlook, elle glisse le PDF dedans. Ne modifie rien dans Mars.",
      inputSchema: S({ reference: str("Référence du dossier Mars"), document: str("Document", { enum: ["devis", "proforma"] }) }, ["reference"]),
      run: async (a) => {
        const id = refOf(a.reference); const kind = a.document === "proforma" ? "proforma" : "devis";
        const d = await bookingFull(id, false);
        if (!(d.prix?.lignes ?? []).length) throw new Error(`Le dossier ${id} n'a aucune ligne de prix : ajoutez-la d'abord (mars_ajouter_prix).`);
        const nom = `${kind === "proforma" ? "Proforma" : "Devis"}-AGE-${id}.pdf`;
        const lien = await storePdf(await docPdf(d, kind), nom);
        const maj = Number(d.prix?.majoration ?? 0);
        return { reference: id, document: kind, fichier: nom, telecharger: lien, valable: "14 jours", total: d.prix?.prix_total, devise: d.prix?.devise,
          ...(maj ? { attention: `Mars ajoute une majoration (Mark Up) de ${d.prix.majoration_pct} % sur ce dossier : le total du PDF (${d.prix.prix_total}) la comprend. Vérifiez-la dans l'onglet Pricing.` } : {}) };
      },
    },
    {
      name: "mars_envoyer_pdf", title: "Mars : envoyer le devis ou la pro forma en pièce jointe", annotations: IMP,
      description: "ACTION IMPORTANTE (fenêtre d'autorisation, ne se défait pas). Envoie un e-mail au client avec le PDF AGE (devis ou pro forma) en vraie pièce jointe, depuis l'adresse de l'agence ; les réponses arrivent dans leur messagerie. Une note est ajoutée au dossier Mars. Disponible seulement quand l'envoi automatique est activé (sinon : mars_pdf + brouillon Outlook).",
      inputSchema: S({ reference: str("Référence du dossier Mars"), document: str("Document", { enum: ["devis", "proforma"] }), a: { type: "array", items: { type: "string" }, description: "Destinataires" }, cc: { type: "array", items: { type: "string" }, description: "Copie" }, objet: str("Objet"), texte: str("Texte de l'e-mail (texte simple ou HTML)"), confirmer: CONF }, ["reference", "a", "objet", "texte"]),
      run: async (a) => {
        if (!mailReady()) return { pas_active: true, message: "L'envoi automatique avec pièce jointe n'est pas encore activé (il faut le réglage du nom de domaine de l'agence). En attendant : mars_pdf pour le PDF, puis un brouillon Outlook où la personne glisse le PDF." };
        const id = refOf(a.reference); const kind = a.document === "proforma" ? "proforma" : "devis";
        const mail = (xs: any) => (xs ?? []).map((x: any) => String(x).trim()).filter(Boolean).map((x: string) => { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)) throw new Error(`Adresse e-mail invalide : ${x}`); return x; });
        const to = mail(a.a); if (!to.length) throw new Error("Il manque le destinataire.");
        const cc = mail(a.cc);
        const subject = need(a.objet, "l'objet"); const bodyIn = need(a.texte, "le texte");
        const html = /<\w+[^>]*>/.test(bodyIn) ? bodyIn : String(bodyIn).split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br />")}</p>`).join("\n");
        const nom = `${kind === "proforma" ? "Proforma" : "Devis"}-AGE-${id}.pdf`;
        return write({ tool: "mars_envoyer_pdf", booking: id, action: `e-mail « ${cut(subject, 80)} » + ${nom} à ${to.join(", ")}`, important: "un e-mail part vraiment, au nom de l'agence, et ne peut pas être rappelé", confirmer: a.confirmer === true,
          apercu: { dossier: id, de: mailFrom(), a: to, cc, objet: subject, texte: cut(htmlText(html), 4000), piece_jointe: nom },
          run: async () => {
            const bytes = await docPdf(await bookingFull(id, false), kind);
            const mid = await sendMail({ to, cc, subject, html, attachments: [{ filename: nom, bytes }] });
            await addNote(id, `E-mail envoyé par Claude le ${new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris" })} à ${to.join(", ")} : « ${subject} », pièce jointe ${nom}.`).catch(() => {});
            return { envoye: true, a: to, objet: subject, piece_jointe: nom, id_envoi: mid, irreversible: true };
          } });
      },
    },
    {
      name: "mars_annuler_dossier", title: "Mars : annuler un devis", annotations: { ...WR, destructiveHint: true },
      description: "ACTION IMPORTANTE (fenêtre d'autorisation). Passe un dossier Mars à Cancelled. Mars n'a pas de bouton pour le rétablir : à faire uniquement à la demande explicite de la personne. Sans confirmer: true, montre seulement l'aperçu.",
      inputSchema: S({ reference: str("Référence du devis Mars"), confirmer: CONF }, ["reference"]),
      run: async (a) => {
        const id = refOf(a.reference);
        return write({ tool: "mars_annuler_dossier", booking: id, action: "devis annulé (Cancelled)", mot: "ANNULER", important: "Mars n'a pas de bouton pour rétablir un dossier annulé", confirmer: a.confirmer === true, apercu: { dossier: id, effet: "statut → Cancelled, irréversible dans Mars" }, run: async () => { await cancelBooking(id); return { statut: "Cancelled" }; } });
      },
    },
    {
      name: "mars_annuler", title: "Mars : revenir en arrière", annotations: { ...WR, destructiveHint: true },
      description: "Défait une action faite par Claude dans Mars, d'après son numéro d'entrée dans mars_journal : supprime la ligne d'itinéraire, la ligne de prix ou la note ajoutée, ou passe à Cancelled le devis créé. Montre la photo du dossier d'avant. Sans confirmer: true, montre seulement ce qui sera défait.",
      inputSchema: S({ entree: int("Numéro d'entrée du journal (mars_journal)"), confirmer: CONF }, ["entree"]),
      run: async (a) => {
        if (!ctx.writeEnabled()) return LOCKED;
        const e = await ctx.journal.get(Number(a.entree));
        if (!e) throw new Error(`Entrée ${a.entree} introuvable dans le journal.`);
        if (e.undone_at) throw new Error(`Entrée ${e.id} déjà défaite le ${String(e.undone_at).slice(0, 16)} par ${e.undone_by}.`);
        const args = e.after?._args ?? {}, res = e.after?._resultat ?? {};
        const id = e.booking ?? res.reference;
        const plans: Record<string, [string, () => Promise<void>]> = {
          mars_creer_devis: [`passer le devis ${id} à Cancelled`, () => cancelBooking(id)],
          mars_ajouter_ligne: [`supprimer la ligne « ${args.description} » du dossier ${id}`, () => deleteItineraryLine(id, args.description)],
          mars_ajouter_prix: [`supprimer la ligne de prix « ${args.description} » du dossier ${id}`, () => deletePriceLine(id, args.description)],
          mars_ajouter_note: [`supprimer la note ajoutée au dossier ${id}`, () => deleteNote(id, args.note ?? "")],
          mars_passer_en_reservation: [`remettre le dossier ${id} sur le circuit ${res.avant}`, async () => { await transferBooking(id, res.avant); }],
          mars_tarification: [`rebasculer la tarification du dossier ${id} en ${res.avant}`, async () => { await pricingLink(id, "lnkPricingModel"); }],
          mars_prolonger_option: [`remettre l'expiration du dossier ${id} au ${res.avant}`, async () => { await setExpiry(id, res.avant); }],
          mars_modifier_client: [`remettre la fiche ${res.fiche} comme avant (${Object.entries(res.avant ?? {}).map(([k, v]) => `${k} : ${v || "vide"}`).join(", ")})`, async () => { await editCustomer(res.apres?.nom ? res.apres.nom : res.fiche, res.avant ?? {}); }],
          mars_modifier_dossier: [`remettre ${res.champ} à « ${res.avant} » sur le dossier ${id}`, async () => { await setAdminField(id, res.champ, res.avant); }],
          mars_modifier_ligne: [`remettre la ligne ${res.ligne} du dossier ${id} comme avant (${Object.entries(res.avant ?? {}).map(([k, v]) => `${k} : ${v || "vide"}`).join(", ")})`, async () => { await editItineraryLine(id, res.ligne, res.avant ?? {}, res.apres?.description); }],
        };
        const plan = plans[e.tool];
        if (plan && e.tool === "mars_modifier_client") {
          if (a.confirmer !== true) return { apercu: plan[0], a_faire: "Relancez avec confirmer: true après accord de la personne." };
          const jid = await ctx.journal.add({ tool: "mars_annuler", action: `retour arrière de l'entrée ${e.id} : ${plan[0]}`, undo_of: e.id, ok: false, error: "en cours" });
          try { await plan[1](); } catch (err) { await ctx.journal.update(jid, { ok: false, error: (err as Error).message }); throw err; }
          await ctx.journal.update(jid, { after: { fait: plan[0] }, ok: true });
          await ctx.journal.markUndone(e.id);
          return { ok: true, fait: plan[0], entree_journal: jid };
        }
        if (!plan || !id) throw new Error(`L'action « ${e.tool} » ne se défait pas automatiquement${e.tool === "mars_annuler_dossier" ? " (Mars n'a pas de bouton pour rétablir un dossier annulé : à voir avec Mach Associates)" : ""}.`);
        const avant = e.before ? { statut: e.before.statut, itineraire: e.before.itineraire, prix: e.before.prix } : undefined;
        if (a.confirmer !== true) return { apercu: plan[0], photo_d_avant: avant, a_faire: "Relancez avec confirmer: true après accord de la personne." };
        const st = await statusOf(id);
        if (/Cancel/i.test(st.statut) && e.tool !== "mars_passer_en_reservation") throw new Error(`Dossier ${id} annulé : plus rien à défaire.`);
        const before = await snap(id);
        const jid = await ctx.journal.add({ tool: "mars_annuler", booking: id, action: `retour arrière de l'entrée ${e.id} : ${plan[0]}`, before, undo_of: e.id, ok: false, error: "en cours" });
        try { await plan[1](); } catch (err) { await ctx.journal.update(jid, { after: await snap(id), ok: false, error: (err as Error).message }); throw err; }
        const after = await snap(id);
        await ctx.journal.update(jid, { after, ok: true });
        await ctx.journal.markUndone(e.id);
        return { ok: true, fait: plan[0], entree_journal: jid, dossier: { reference: id, statut: (after as any).statut, itineraire: (after as any).itineraire, prix: (after as any).prix }, photo_d_avant: avant };
      },
    },
  );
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
Mars (logiciel de réservation actuel de l'agence) :
- Outils mars_* : mars_chercher (dossier par référence, nom ou e-mail), mars_dossier (tout un dossier, couts_par_ligne=true pour fournisseurs et coûts), mars_clients (base clients CAS), mars_devis (dossiers créés sur une période, avec la note de calcul), mars_ventes_marges (CA et marge par vendeur, EUR et GBP), mars_point_du_jour (options qui expirent, départs, prépaiements, tâches), mars_rapports puis mars_rapport (les ~80 rapports Mars), mars_documents (factures, vouchers), mars_circuits (destinations), mars_modeles_email (modèles et e-mail prérempli).
- Dans Mars, un devis est un dossier au statut Option sur le circuit FR-Quoting (SARL) ou UK-Quoting (Ltd), avec une date d'expiration ; une fois accepté, il passe sur le circuit de la destination (ex. FR-PT-ALGA) et devient Confirmed puis Fully Paid.
- Les montants de Mars sont dans la devise du dossier (EUR pour AGE France, GBP surtout pour AGE Ltd) : ne les additionne pas sans le dire et sans taux.
- Si une réponse contient « ATTENTION : la présentation de Mars a changé » (champ « alerte » ou erreur), dis-le tout de suite et clairement à la personne, en premier, et conseille de prévenir Marceau : les réponses peuvent être incomplètes. mars_verifier refait le contrôle complet.
- Écriture (mars_creer_devis, mars_ajouter_ligne, mars_modifier_ligne, mars_ajouter_prix, mars_ajouter_note, mars_modifier_dossier, mars_annuler_dossier, mars_annuler, mars_passer_en_reservation, mars_solder, mars_tarification, mars_prolonger_option, mars_tache, mars_modifier_client, mars_envoyer_email, mars_envoyer_pdf, mars_generer_document) : jamais de paiement. Un devis, à l'agence, c'est un e-mail : modèle Mars « Envoi devis manuel » (FR) ou « Manual Quote » (UK) via mars_envoyer_email, avec le paramètre propositions (un bloc par proposition, leur mise en forme exacte, inséré après la signature) ; c'est leur format habituel, ne l'invente pas, et regarde un de leurs devis envoyés si besoin. mars_pdf (PDF AGE) n'est qu'un supplément si la personne le demande : ni Mars ni le connecteur Outlook ne savent le joindre. Toujours en deux temps : appel sans confirmer pour l'aperçu, que tu montres à la personne, puis confirmer: true uniquement après son accord explicite. Chaque écriture est journalisée avec une photo du dossier avant et après ; mars_annuler défait une action d'après mars_journal. Les actions importantes (et toute écriture dans un dossier qui n'est plus au statut Option) sont signalées par l'aperçu (action_importante) : explique pourquoi, demande un accord explicite, puis relance avec confirmer: true ; la fenêtre d'autorisation de Claude sert de seconde confirmation, validée par la personne elle-même. Si l'outil répond « verrouille », dis que l'écriture dans Mars n'est pas encore activée.
- Le connecteur referme (Close Booking) tout seul chaque dossier qu'il ouvre ; si l'équipe voit un dossier bloqué « ouvert par Marceau Ruis », utilise mars_fermer_dossier.
- Voyageurs (TBN) : par défaut aucune ligne d'itinéraire n'est rattachée aux voyageurs ; ne le fais (paramètre voyageurs de mars_ajouter_ligne) que si la personne le demande, en général sur la seule ligne d'hôtel.
`;

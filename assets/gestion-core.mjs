// A Golfing Experience — règles des modules de gestion, partagées par le serveur MCP
// (supabase/functions/agolfing-mcp/gestion.ts) et le Studio (assets/st-gestion.js).
// Fournisseurs et contrats, coûts et marge, TVA sur la marge, groupes, rappels.
// Aucune dépendance : fonctions pures + jeu de démonstration.

const pad = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
const r2 = (n) => Math.round(n * 100) / 100;

export const KINDS = { hotel: "Hôtel", golf: "Golf", dmc: "Réceptif local", transport: "Transport", autre: "Autre" };
export const UNITS = { nuit_chambre: "par chambre et par nuit", nuit_personne: "par personne et par nuit", green_fee: "par green fee", forfait: "forfait", personne: "par personne" };

// Destinations hors du territoire TVA de l'Union : la marge y est exonérée (CGI art. 262 bis, agences de voyages).
export const HORS_UE = ["maurice", "maroc", "dominicaine", "egypte", "canaries"];
export const zoneTVA = (dest) => (HORS_UE.includes(dest) ? "Hors UE" : "UE");
export const TVA_TAUX = 0.2;

// ---------- marge et TVA sur la marge ----------
// vente = prix TTC payé par le client ; couts = somme des coûts fournisseurs en euros.
// TVA sur la marge (régime des agences de voyages) : marge TTC × 20/120 pour l'UE, 0 hors UE.
export function marge(vente, couts, dest) {
  const brute = r2(vente - couts);
  const tva = zoneTVA(dest) === "UE" && brute > 0 ? r2(brute * TVA_TAUX / (1 + TVA_TAUX)) : 0;
  return { vente: r2(vente), couts: r2(couts), brute, tva, ht: r2(brute - tva), taux: vente ? Math.round((brute / vente) * 1000) / 10 : 0, zone: zoneTVA(dest) };
}
export const costEur = (c) => r2(Number(c.amount) * Number(c.fx || 1));
export const costPaid = (c, spays) => r2(spays.filter((p) => p.costId === c.id).reduce((s, p) => s + Number(p.amount), 0));

// ---------- contrats : quel tarif s'applique ----------
export function rateFor(rates, supplierId, date, { unit, product } = {}) {
  const d = String(date).slice(0, 10);
  let L = rates.filter((r) => r.supplierId === supplierId && (!unit || r.unit === unit) && (!r.from || r.from <= d) && (!r.to || r.to >= d));
  if (product) { const n = norm(product); const p = L.filter((r) => norm(r.product).includes(n)); if (p.length) L = p; }
  // le contrat le plus récent l'emporte (avenant, nouvelle grille), puis le tarif le plus bas
  const rk = (r) => (r.kstatus === "actif" ? "1" : "0") + (r.signedOn || "");
  return L.sort((a, b) => (rk(a) === rk(b) ? a.net - b.net : rk(a) < rk(b) ? 1 : -1))[0] || null;
}
export function supplierForHotel(suppliers, hotel, offerId) {
  const n = norm(hotel);
  return suppliers.find((s) => offerId && (s.offerIds || []).includes(offerId)) ||
    suppliers.find((s) => s.kind === "hotel" && (norm(s.name) === n || (n && (n.includes(norm(s.name)) || norm(s.name).includes(n))))) || null;
}

// Coûts estimés d'un dossier à partir des contrats (à confirmer avec la facture du fournisseur).
// trip : forme du site (hotel, dest, start, nights, tours, pax, room, offerId) ; lines : lignes de vente.
export function estimateCosts(trip, lines, G, DEST = {}) {
  const out = [], pax = (trip.pax?.g || 0) + (trip.pax?.n || 0), sup = supplierForHotel(G.suppliers, trip.hotel, trip.offerId);
  let hotelDone = false, golfDone = false;
  if (sup) {
    const single = trip.room === "single";
    const r = rateFor(G.rates, sup.id, trip.start, { unit: "nuit_chambre", product: single ? "individuelle" : "double" }) || rateFor(G.rates, sup.id, trip.start, { unit: "nuit_personne" });
    if (r) {
      const qty = r.unit === "nuit_chambre" ? (single ? pax : Math.ceil(pax / 2)) * trip.nights : pax * trip.nights;
      out.push({ supplierId: sup.id, label: `${sup.name} · ${r.product}`, amount: r2(qty * r.net), currency: r.currency || sup.currency || "EUR", detail: `${qty} × ${r.net} (contrat ${r.contractId})` });
      hotelDone = true;
    }
    const gf = rateFor(G.rates, sup.id, trip.start, { unit: "green_fee" });
    if (gf && trip.tours) { out.push({ supplierId: sup.id, label: `${sup.name} · ${gf.product}`, amount: r2(gf.net * trip.tours * (trip.pax?.g || 0)), currency: gf.currency || "EUR", detail: `${trip.tours} parcours × ${trip.pax?.g} golfeurs × ${gf.net}` }); golfDone = true; }
  }
  if (!golfDone) {
    const golf = G.suppliers.find((s) => s.kind === "golf" && s.dest === trip.dest);
    const gf = golf && rateFor(G.rates, golf.id, trip.start, { unit: "green_fee" });
    if (gf && trip.tours) { out.push({ supplierId: golf.id, label: `${golf.name} · ${gf.product}`, amount: r2(gf.net * trip.tours * (trip.pax?.g || 0)), currency: gf.currency || "EUR", detail: `${trip.tours} parcours × ${trip.pax?.g} golfeurs × ${gf.net}` }); golfDone = true; }
  }
  // Le reste des lignes de vente : coût estimé à 80 % (transferts, voiturettes, assurance…)
  (lines || []).forEach((l, k) => {
    const [label, , q, u] = l, amt = Number(q) * Number(u);
    if (amt <= 0) return;
    if (k === 0 && hotelDone) return; // ligne séjour couverte par le contrat hôtel
    if (/green|golf|parcours/i.test(label) && golfDone) return;
    const dmc = G.suppliers.find((s) => s.kind === "dmc" && s.dest === trip.dest);
    out.push({ supplierId: /transfert/i.test(label) && dmc ? dmc.id : null, label, amount: r2(amt * (k === 0 ? 0.78 : 0.8)), currency: "EUR", detail: k === 0 ? "pas de contrat : 78 % du prix de vente" : "estimé à 80 % du prix de vente" });
  });
  return out;
}

// Prix « à partir de » suggéré pour une offre liée à un fournisseur (par golfeur, chambre double).
export function suggestOfferPrice(offer, G, opts = {}) {
  const sup = supplierForHotel(G.suppliers, offer.name, offer.id);
  if (!sup) return null;
  // une suggestion par période de prix de l'offre (offer.periods), sinon une seule
  if (!opts.date && Array.isArray(offer.periods) && offer.periods.length) {
    const now = iso(today()), P = offer.periods.filter((p) => !p.to || p.to >= now).map((p) => ({ du: p.from, au: p.to, ...suggestOfferPrice({ ...offer, price: p.price, periods: null }, G, { ...opts, date: p.from > now ? p.from : now, until: p.to }) })).filter((p) => p.prix_suggere);
    return P.length ? { supplier: sup.name, marge_cible: opts.margeCible ?? 0.25, periodes: P } : null;
  }
  const margeCible = opts.margeCible ?? 0.25;
  const d = opts.date || (offer.from && offer.from > iso(today()) ? offer.from : iso(addDays(today(), 30)));
  const pick = (x) => rateFor(G.rates, sup.id, x, { unit: "nuit_chambre", product: "double" }) || rateFor(G.rates, sup.id, x, { unit: "nuit_personne" });
  const r = pick(d);
  if (!r) return null;
  // sur une période de vente, le tarif net moyen (une date par semaine), pas seulement celui du premier jour
  let net = r.net;
  if (opts.until && opts.until > d) { const N = []; for (let x = parse(d); iso(x) <= opts.until; x = addDays(x, 7)) { const q = pick(iso(x)); if (q && q.unit === r.unit) N.push(q.net); } if (N.length) net = Math.round((N.reduce((a, b) => a + b, 0) / N.length) * 100) / 100; }
  const nights = offer.nights || 7, hotel = r.unit === "nuit_chambre" ? (net / 2) * nights : net * nights;
  const gfR = rateFor(G.rates, sup.id, d, { unit: "green_fee" }) || (() => { const g = G.suppliers.find((s) => s.kind === "golf" && s.dest === sup.dest); return g && rateFor(G.rates, g.id, d, { unit: "green_fee" }); })();
  const nGolf = parseInt(String(offer.golf || "").match(/\d+/)?.[0] || "", 10) || Math.min(5, nights);
  const golf = gfR && /green|golf/i.test(offer.golf || "") ? gfR.net * Math.min(nGolf, nights) : 0;
  const cout = hotel + golf, prix = Math.ceil(cout / (1 - margeCible) / 5) * 5;
  return { supplier: sup.name, tarif: r.product, net, nuits: nights, cout_par_golfeur: r2(cout), marge_cible: margeCible, prix_suggere: prix, prix_actuel: offer.price, ecart: offer.price ? Math.round(((prix - offer.price) / offer.price) * 1000) / 10 : null };
}

// ---------- groupes ----------
// Partage d'un total entre participants : non-golfeurs à un tarif réduit (ratio), arrondi à l'euro,
// le reliquat d'arrondi va au premier participant (l'organisateur).
export function splitShares(total, members, ratioNonGolfeur = 0.7) {
  const w = members.map((m) => (m.golfer === false ? ratioNonGolfeur : 1)), W = w.reduce((a, b) => a + b, 0) || 1;
  const s = w.map((x) => Math.round((total * x) / W)), diff = Math.round(total) - s.reduce((a, b) => a + b, 0);
  if (s.length) s[0] += diff;
  return s;
}

// ---------- rappels automatiques ----------
// Échéances à venir : releases d'allotement, paiements fournisseurs, contrats qui expirent, parts de groupe.
export function deadlines(G, trips = [], { days = 30, now = today() } = {}) {
  const lim = iso(addDays(now, days)), out = [], name = (id) => G.suppliers.find((s) => s.id === id)?.name || id;
  for (const a of G.allotments) {
    const rel = iso(addDays(parse(a.from), -(a.releaseDays || 0)));
    if (a.used < a.rooms && rel >= iso(now) && rel <= lim)
      out.push({ key: `release:${a.id}`, date: rel, kind: "release", supplierId: a.supplierId, title: `Release ${name(a.supplierId)} : ${a.rooms - a.used} ch. ${a.product} à confirmer ou rendre`, detail: `Allotement du ${a.from} au ${a.to}, ${a.used}/${a.rooms} utilisées` });
  }
  for (const c of G.costs) {
    const rest = r2(Number(c.amount) - costPaid(c, G.spays));
    if (rest > 0.5 && c.due && c.due <= lim)
      out.push({ key: `fourn:${c.id}`, date: c.due, kind: "paiement", tripId: c.tripId, supplierId: c.supplierId, title: `Payer ${c.supplierId ? name(c.supplierId) : c.label} : ${rest} ${c.currency}`, detail: `${c.label} · dossier ${c.tripId}`, late: c.due < iso(now) });
  }
  for (const k of G.contracts) {
    if (k.status === "actif" && k.to && k.to >= iso(now) && k.to <= iso(addDays(now, Math.max(days, 60))))
      out.push({ key: `contrat:${k.id}`, date: k.to, kind: "contrat", supplierId: k.supplierId, title: `Contrat ${name(k.supplierId)} (${k.season}) expire : demander la nouvelle grille`, detail: `Valide jusqu'au ${k.to}` });
  }
  for (const e of G.events || []) {
    if (e.nextDate && e.nextDate >= iso(now) && e.nextDate <= lim && !(G.events || []).some((x) => x.supplierId === e.supplierId && x.at > e.at))
      out.push({ key: `visite:${e.id}`, date: e.nextDate, kind: "visite", supplierId: e.supplierId, title: `${e.kind === "visite" || e.kind === "test" ? "Prochaine visite" : "Relance"} : ${name(e.supplierId)}`, detail: e.title });
  }
  for (const x of bookingAlerts(G, { now })) {
    const b = x.b;
    out.push(x.kind === "relance"
      ? { key: `resa:${b.id}:${b.remindOn}`, date: b.remindOn, kind: "reservation", tripId: b.tripId, supplierId: b.supplierId, title: `Relancer ${name(b.supplierId)} : pas de réponse à la demande ${b.tripId}`, detail: `Demande envoyée le ${String(b.sentAt || "").slice(0, 10)}` }
      : { key: `option:${b.id}:${b.optionUntil}`, date: b.optionUntil, kind: "reservation", tripId: b.tripId, supplierId: b.supplierId, title: `Option ${name(b.supplierId)} (${b.tripId}) expire : confirmer ou libérer`, detail: `Option jusqu'au ${b.optionUntil}` });
  }
  for (const t of trips) {
    const M = G.members.filter((m) => m.tripId === t.id);
    if (!M.length || ["annule", "termine"].includes(t.status)) continue;
    const due = iso(addDays(parse(t.start), -30));
    const late = M.filter((m) => m.share - G.gpays.filter((p) => p.memberId === m.id).reduce((s, p) => s + Number(p.amount), 0) > 0.5);
    if (late.length && due <= lim) out.push({ key: `groupe:${t.id}:${due}`, date: due, kind: "groupe", tripId: t.id, title: `Groupe ${t.id} : ${late.length} participant(s) n'ont pas tout réglé`, detail: late.map((m) => m.name).join(", ") });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}


// ---------- demandes de réservation aux fournisseurs ----------
export const BSTATUS = { a_envoyer: "À envoyer", envoyee: "Envoyée", option: "Option posée", confirmee: "Confirmée", refusee: "Refusée", annulee: "Annulée" };
const LANG_FR = ["france", "maroc", "belgique", "suisse", "tunisie", "maurice", "luxembourg"];
export function langFor(sup, contact) {
  const l = String((contact && contact.lang) || "").toLowerCase().slice(0, 2);
  if (l === "fr" || l === "en") return l;
  return LANG_FR.includes(norm((sup && sup.country) || "")) ? "fr" : "en";
}
const fdl = (s, lang) => { const x = parse(s); return x.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); };
// prépare le mail de demande de réservation (hôtel, golf ou transferts) à partir du dossier
export function bookingMail({ trip, client, sup, contact, lang, rooms, requests, members = [], sender = {} }) {
  lang = lang || langFor(sup, contact);
  const fr = lang === "fr", arr = trip.start, dep = iso(addDays(parse(trip.start), trip.nights || 0));
  const g = Number((trip.pax && trip.pax.g) || 0), n = Number((trip.pax && trip.pax.n) || 0), pax = g + n || 1;
  const lead = client ? `${client.first || ""} ${client.last || ""}`.trim() : "";
  const names = members.length ? members.map((m) => m.name) : lead ? [lead] : [];
  const nb = rooms || (members.length ? new Set(members.map((m) => m.room).filter(Boolean)).size || Math.ceil(members.length / 2) : trip.room === "single" ? pax : Math.ceil(pax / 2));
  const roomT = trip.room === "single" ? (fr ? "single" : "single") : fr ? "double" : "double";
  const isGolf = sup.kind === "golf", isTr = sup.kind === "transport" || sup.kind === "dmc";
  let tees = (trip.days || []).filter((d) => d.g).map((d) => ({ date: d.d, heure: d.tee || "", parcours: d.t, joueurs: g }));
  if (isGolf) { const k = norm(sup.name).replace(/\b(golf|club|course|resort)\b/g, "").trim(), own = tees.filter((t) => k && norm(t.parcours).includes(k)); if (own.length) tees = own; }
  const boardT = !trip.board ? "" : fr ? trip.board.toLowerCase() : ({ "logement et petit dejeuner": "bed & breakfast", "demi pension": "half board", "pension complete": "full board", "all inclusive": "all inclusive", "logement seul": "room only" })[norm(trip.board.split(",")[0])] || trip.board;
  const who = contact && contact.name ? contact.name.split(" ")[0] : "";
  const L = [];
  L.push(fr ? `Bonjour${who ? " " + who : ""},` : `Dear ${who || "reservations team"},`, "");
  if (isGolf) L.push(fr ? `Merci de bien vouloir réserver les départs suivants pour nos clients (dossier ${trip.id}) :` : `Could you please book the following tee times for our clients (our ref. ${trip.id}):`, "");
  else L.push(fr ? `Nous souhaitons réserver pour nos clients (dossier ${trip.id}) :` : `We would like to request the following booking for our clients (our ref. ${trip.id}):`, "");
  if (!isGolf) {
    L.push(fr ? `• Arrivée : ${fdl(arr, lang)}` : `• Arrival: ${fdl(arr, lang)}`);
    L.push(fr ? `• Départ : ${fdl(dep, lang)} (${trip.nights} nuits)` : `• Departure: ${fdl(dep, lang)} (${trip.nights} nights)`);
    if (!isTr) L.push(fr ? `• ${nb} chambre${nb > 1 ? "s" : ""} ${roomT}${boardT ? `, ${boardT}` : ""}` : `• ${nb} ${roomT} room${nb > 1 ? "s" : ""}${boardT ? `, ${boardT}` : ""}`);
    L.push(fr ? `• ${pax} voyageur${pax > 1 ? "s" : ""}${g ? ` dont ${g} golfeur${g > 1 ? "s" : ""}` : ""}` : `• ${pax} guest${pax > 1 ? "s" : ""}${g ? `, ${g} golfer${g > 1 ? "s" : ""}` : ""}`);
  }
  if (names.length) L.push(fr ? `• Nom${names.length > 1 ? "s" : ""} : ${names.slice(0, 20).join(", ")}${names.length > 20 ? "…" : ""}` : `• Guest name${names.length > 1 ? "s" : ""}: ${names.slice(0, 20).join(", ")}${names.length > 20 ? "…" : ""}`);
  if (tees.length && !isTr) {
    L.push("", isGolf ? (fr ? "Départs :" : "Tee times:") : fr ? "Départs de golf souhaités (si vous les réservez pour nous) :" : "Requested tee times (if you can book them for us):");
    tees.forEach((t) => L.push(`• ${fdl(t.date, lang)}${t.heure ? ` ${fr ? "vers" : "around"} ${t.heure}` : ""} · ${t.parcours} · ${t.joueurs} ${fr ? "joueur" : "player"}${t.joueurs > 1 ? "s" : ""}`));
  }
  if (requests) L.push("", fr ? `Demandes particulières : ${requests}` : `Special requests: ${requests}`);
  L.push("", fr ? "Merci de nous confirmer la disponibilité, le tarif net selon notre contrat et votre numéro de confirmation. Si vous ne pouvez que poser une option, indiquez-nous sa date limite." : "Please confirm availability, the net rate as per our agreement and your confirmation number. If you can only hold an option, please let us know until when.");
  L.push("", fr ? "Bien cordialement," : "Kind regards,", sender.name || "A Golfing Experience", "A Golfing Experience · +33 4 78 39 48 20" + (sender.email ? ` · ${sender.email}` : ""));
  const subject = fr ? `${isGolf ? "Réservation de départs" : "Demande de réservation"} ${trip.id} · ${lead || "AGE"} · ${fdl(arr, lang)}` : `${isGolf ? "Tee time request" : "Booking request"} ${trip.id} · ${lead || "AGE"} · ${fdl(arr, lang)}`;
  return { lang, subject, body: L.join("\n"), details: { arrivee: arr, depart: dep, nuits: trip.nights, chambres: isGolf || isTr ? null : nb, type: roomT, voyageurs: pax, golfeurs: g, noms: names, departs: tees, demandes: requests || null } };
}
export function mailto(to, subject, body) { return `mailto:${encodeURIComponent(to || "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; }
// demandes à relancer (envoyées sans réponse) et options qui expirent
export function bookingAlerts(G, { now = today() } = {}) {
  const N = iso(now), out = [];
  for (const b of G.bookings || []) {
    if (b.status === "envoyee" && b.remindOn && b.remindOn <= N) out.push({ b, kind: "relance", date: b.remindOn });
    if (b.status === "option" && b.optionUntil && b.optionUntil <= iso(addDays(now, 7))) out.push({ b, kind: "option", date: b.optionUntil });
  }
  return out;
}

// ---------- export comptable ----------
export function exportRows(trips, clients, G, { from, to } = {}) {
  const ok = ["signe", "acompte", "solde", "voyage", "termine"];
  return trips.filter((t) => ok.includes(t.status) && (!from || t.start >= from) && (!to || t.start <= to)).sort((a, b) => (a.start < b.start ? -1 : 1)).map((t) => {
    const c = clients.find((x) => x.id === t.clientId), costs = G.costs.filter((x) => x.tripId === t.id);
    const cout = r2(costs.reduce((s, x) => s + costEur(x), 0)), m = marge(Number(t.total), cout, t.dest);
    const enc = r2((t.payments || []).reduce((s, p) => s + Number(p.amount), 0));
    const payeF = r2(costs.reduce((s, x) => s + costPaid(x, G.spays) * Number(x.fx || 1), 0));
    return { date: (t.signed?.at || t.created || t.start).slice(0, 10), ref: t.id, client: c ? `${c.first} ${c.last}` : t.clientId, destination: t.dest, zone: m.zone, depart: t.start, vente: m.vente, couts: m.couts, marge: m.brute, tva: m.tva, marge_ht: m.ht, encaisse: enc, paye_fournisseurs: payeF, statut: t.status, couts_estimes: costs.some((x) => x.estimated) || !costs.length };
  });
}
export function toCSV(rows) {
  const H = [["date", "Date"], ["ref", "Dossier"], ["client", "Client"], ["destination", "Destination"], ["zone", "Zone TVA"], ["depart", "Départ"], ["vente", "Vente TTC"], ["couts", "Coûts fournisseurs"], ["marge", "Marge brute TTC"], ["tva", "TVA sur marge"], ["marge_ht", "Marge HT"], ["encaisse", "Encaissé client"], ["paye_fournisseurs", "Payé fournisseurs"], ["statut", "Statut"], ["couts_estimes", "Coûts à confirmer"]];
  const f = (v) => typeof v === "number" ? String(v).replace(".", ",") : typeof v === "boolean" ? (v ? "oui" : "non") : `"${String(v ?? "").replace(/"/g, '""')}"`;
  return "﻿" + [H.map((h) => h[1]).join(";"), ...rows.map((r) => H.map((h) => f(r[h[0]])).join(";"))].join("\r\n");
}
// Écritures (plan comptable général) : 411 client / 706 ventes / 44571 TVA collectée ; 604 achats / 401 fournisseurs.
export function toJournal(rows) {
  const L = [["Date", "Journal", "Compte", "Pièce", "Libellé", "Débit", "Crédit"]];
  const n = (v) => (v ? String(v).replace(".", ",") : "");
  for (const r of rows) {
    const lib = `${r.ref} ${r.client}`;
    L.push([r.depart, "VT", "411000", r.ref, lib, n(r.vente), ""], [r.depart, "VT", "706000", r.ref, `${lib} (vente TVA marge)`, "", n(r2(r.vente - r.tva))]);
    if (r.tva) L.push([r.depart, "VT", "445710", r.ref, `${lib} TVA sur marge`, "", n(r.tva)]);
    if (r.couts) L.push([r.depart, "AC", "604000", r.ref, `${lib} prestations fournisseurs`, n(r.couts), ""], [r.depart, "AC", "401000", r.ref, `${lib} fournisseurs`, "", n(r.couts)]);
  }
  return "﻿" + L.map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
}

// ---------- jeu de démonstration (dates relatives à aujourd'hui) ----------
// trips : les voyages de démonstration du site (seed() de store.js), pour y rattacher coûts, groupes et tâches.
export function gestionSeed(trips = []) {
  const T = today(), d = (n) => iso(addDays(T, n)), y = T.getFullYear() + (T.getMonth() >= 9 ? 1 : 0), Y = String(y), P = String(y - 1);
  const S = (id, kind, name, dest, place, country, stars, contact, website, terms, offerIds, notes) => ({ id, kind, name, dest, place, country, stars, contact, website, currency: "EUR", terms, commission: null, notes, offerIds, since: d(-900) });
  const suppliers = [
    S("s-penina", "hotel", "Penina Resort", "algarve", "Portimão, Algarve", "Portugal", 5, { name: "Rita Fernandes", role: "Responsable groupes", email: "groups@penina.example", phone: "+351 282 420 200" }, "https://www.penina.com", "30 % à la confirmation, solde 30 jours avant l'arrivée", ["o1"], "Demander les chambres vue golf côté Championship."),
    S("s-anahita", "hotel", "The Bay Club at Anahita", "maurice", "Beau Champ, Île Maurice", "Maurice", 5, { name: "Vikash Ramdin", role: "Sales manager", email: "sales@anahita.example", phone: "+230 402 2200" }, "https://www.anahita.mu", "Paiement 21 jours avant l'arrivée", ["o2"], "Green fees Ernie Els inclus 1 par nuit."),
    S("s-kclub", "hotel", "K Club", "irlande", "Straffan, Kildare", "Irlande", 5, { name: "Aoife Byrne", role: "Golf reservations", email: "golf@kclub.example", phone: "+353 1 601 7200" }, "https://www.kclub.ie", "25 % à la réservation, solde 45 jours avant", ["o3"], ""),
    S("s-wnavarino", "hotel", "W Costa Navarino", "grece", "Messinie, Péloponnèse", "Grèce", 5, { name: "Eleni Pappas", role: "Trade partnerships", email: "trade@wcostanavarino.example", phone: "+30 27230 98000" }, "https://www.costanavarino.com", "Solde 30 jours avant l'arrivée", ["o4", "o10"], "Contrat commun W et Westin."),
    S("s-albatros", "hotel", "PickAlbatros Hôtel du Golf", "maroc", "Agadir", "Maroc", 5, { name: "Karim Alaoui", role: "Directeur commercial", email: "commercial@albatros.example", phone: "+212 528 82 00 00" }, "", "Paiement à 30 jours fin de mois", ["o5"], ""),
    S("s-deauville", "hotel", "Barrière L'Hôtel du Golf", "normandie", "Deauville", "France", 4, { name: "Claire Hamel", role: "Réservations groupes", email: "groupes@barriere.example", phone: "+33 2 31 14 24 00" }, "https://www.hotelsbarriere.com", "Paiement à l'arrivée", ["o6"], ""),
    S("s-termegarda", "hotel", "QC Termegarda", "garde", "Lac de Garde", "Italie", 5, { name: "Giulia Rossi", role: "Booking", email: "booking@qcterme.example", phone: "+39 045 6801 000" }, "", "Solde 15 jours avant", ["o7"], ""),
    S("s-druids", "hotel", "Druids Glen", "irlande", "Wicklow", "Irlande", 4, { name: "Sean Kelly", role: "Golf sales", email: "golf@druidsglen.example", phone: "+353 1 287 0800" }, "https://www.druidsglenresort.com", "30 % à la réservation, solde 30 jours avant", ["o9"], ""),
    S("s-monterei", "golf", "Monte Rei Golf", "algarve", "Vila Nova de Cacela", "Portugal", null, { name: "João Silva", role: "Tee times", email: "teetimes@monterei.example", phone: "+351 281 950 950" }, "https://www.monte-rei.com", "Paiement à la réservation des départs", [], "Départs avant 10 h à réserver 3 mois à l'avance."),
    S("s-algarvedmc", "dmc", "Algarve Golf Services", "algarve", "Faro", "Portugal", null, { name: "Pedro Costa", role: "Opérations", email: "ops@ags.example", phone: "+351 289 000 000" }, "", "Facture mensuelle", [], "Transferts et voiturettes sur toute l'Algarve."),
  ];
  const K = (id, supplierId, season, from, to, extra = {}) => ({ id, supplierId, season, from, to, signedOn: extra.signedOn || from, currency: "EUR", source: extra.source || "pdf", sourceRef: extra.sourceRef || `Contrat ${season}.pdf`, status: extra.status || "actif", releaseDays: extra.releaseDays ?? 21, cancellation: extra.cancellation || "Sans frais jusqu'à 30 jours, 50 % de 30 à 15 jours, 100 % ensuite", payment: extra.payment || "", conditions: extra.conditions || "", by: extra.by || "sophie", createdAt: extra.createdAt || new Date(parse(extra.signedOn || from)).toISOString() });
  const contracts = [
    K("k-penina-" + P, "s-penina", "Saison " + P, `${P}-01-01`, `${P}-12-31`, { status: "remplace", signedOn: `${y - 2}-10-14`, sourceRef: `Penina_Tarifs_Agences_${P}.pdf` }),
    K("k-penina-" + Y, "s-penina", "Saison " + Y, `${Y}-01-01`, `${Y}-12-31`, { signedOn: d(-40), sourceRef: `Penina_Tarifs_Agences_${Y}.pdf`, payment: "30 % à la confirmation, solde 30 jours avant l'arrivée" }),
    K("k-anahita-" + Y, "s-anahita", "Saison " + Y, `${Y}-01-01`, `${Y}-10-31`, { signedOn: d(-75), releaseDays: 30, sourceRef: "Anahita_Contrat_Agence.pdf" }),
    K("k-kclub-" + Y, "s-kclub", "Golf " + Y, `${Y}-03-01`, `${Y}-10-31`, { signedOn: d(-20), source: "email", sourceRef: "Mail d'Aoife Byrne : K Club rates " + Y }),
    K("k-wnav-" + P, "s-wnavarino", "Saison " + P, `${P}-03-01`, `${P}-11-30`, { status: "remplace", signedOn: `${y - 2}-11-02` }),
    K("k-wnav-" + Y, "s-wnavarino", "Saison " + Y, `${Y}-01-01`, `${Y}-11-30`, { signedOn: d(-55), sourceRef: "Costa_Navarino_Trade_Rates.pdf" }),
    K("k-albatros-" + Y, "s-albatros", "Hiver " + Y, d(-200), d(45), { signedOn: d(-210), source: "web", sourceRef: "Extranet PickAlbatros" }),
    K("k-deauville-" + Y, "s-deauville", "Groupes " + Y, `${P}-09-01`, `${Y}-08-31`, { signedOn: d(-120) }),
    K("k-terme-" + Y, "s-termegarda", "Saison " + Y, `${Y}-03-01`, `${Y}-11-15`, { signedOn: d(-30) }),
    K("k-druids-" + Y, "s-druids", "Saison " + Y, `${Y}-01-01`, `${Y}-12-31`, { signedOn: d(-60) }),
    K("k-monterei-" + Y, "s-monterei", "Green fees " + Y, `${Y}-01-01`, `${Y}-12-31`, { signedOn: d(-90), source: "email", sourceRef: "Monte Rei — Trade green fees" }),
    K("k-ags-" + Y, "s-algarvedmc", "Tarifs " + Y, `${Y}-01-01`, `${Y}-12-31`, { signedOn: d(-90) }),
  ];
  let rid = 0;
  const R = (contractId, supplierId, product, unit, from, to, net, rack, board = "Petit-déjeuner", minNights = null) => ({ id: `r${++rid}`, contractId, supplierId, product, unit, board, from, to, net, rack, minNights, notes: "", currency: "EUR" });
  const rates = [
    R("k-penina-" + P, "s-penina", "Chambre double vue golf", "nuit_chambre", `${P}-01-01`, `${P}-03-31`, 104, 180),
    R("k-penina-" + P, "s-penina", "Chambre double vue golf", "nuit_chambre", `${P}-04-01`, `${P}-10-31`, 141, 240),
    R("k-penina-" + P, "s-penina", "Chambre double vue golf", "nuit_chambre", `${P}-11-01`, `${P}-12-31`, 104, 180),
    R("k-penina-" + P, "s-penina", "Green fee Penina Championship (forfait agence)", "green_fee", `${P}-01-01`, `${P}-12-31`, 32, 95, null),
    R("k-penina-" + Y, "s-penina", "Chambre double vue golf", "nuit_chambre", `${Y}-01-01`, `${Y}-03-31`, 112, 199),
    R("k-penina-" + Y, "s-penina", "Chambre double vue golf", "nuit_chambre", `${Y}-04-01`, `${Y}-12-31`, 152, 265),
    R("k-penina-" + Y, "s-penina", "Chambre individuelle", "nuit_chambre", `${Y}-01-01`, `${Y}-12-31`, 98, 170),
    R("k-penina-" + Y, "s-penina", "Green fee Penina Championship (forfait agence)", "green_fee", `${Y}-01-01`, `${Y}-12-31`, 34, 95, null),
    R("k-anahita-" + Y, "s-anahita", "Suite junior vue lagon", "nuit_chambre", `${Y}-01-01`, `${Y}-04-30`, 395, 640, "Demi-pension", 5),
    R("k-anahita-" + Y, "s-anahita", "Suite junior vue lagon", "nuit_chambre", `${Y}-05-01`, `${Y}-10-31`, 340, 560, "Demi-pension", 5),
    R("k-kclub-" + Y, "s-kclub", "Chambre double deluxe", "nuit_chambre", `${Y}-03-01`, `${Y}-10-31`, 285, 420),
    R("k-kclub-" + Y, "s-kclub", "Green fee Palmer North", "green_fee", `${Y}-03-01`, `${Y}-10-31`, 145, 225, null),
    R("k-wnav-" + P, "s-wnavarino", "Chambre double vue jardin", "nuit_chambre", `${P}-03-01`, `${P}-11-30`, 298, 450),
    R("k-wnav-" + Y, "s-wnavarino", "Chambre double vue jardin", "nuit_chambre", `${Y}-01-01`, `${Y}-11-30`, 322, 480),
    R("k-wnav-" + Y, "s-wnavarino", "Green fee The Dunes", "green_fee", `${Y}-01-01`, `${Y}-11-30`, 118, 175, null),
    R("k-albatros-" + Y, "s-albatros", "Chambre double", "nuit_chambre", d(-200), d(45), 138, 230, "Demi-pension"),
    R("k-deauville-" + Y, "s-deauville", "Chambre double supérieure", "nuit_chambre", `${P}-09-01`, `${Y}-08-31`, 165, 245),
    R("k-terme-" + Y, "s-termegarda", "Chambre double", "nuit_chambre", `${Y}-03-01`, `${Y}-11-15`, 152, 240, "Demi-pension"),
    R("k-druids-" + Y, "s-druids", "Chambre double", "nuit_chambre", `${Y}-01-01`, `${Y}-12-31`, 168, 260),
    R("k-druids-" + Y, "s-druids", "Green fee Druids Glen", "green_fee", `${Y}-01-01`, `${Y}-12-31`, 95, 150, null),
    R("k-monterei-" + Y, "s-monterei", "Green fee Monte Rei North", "green_fee", `${Y}-01-01`, `${Y}-12-31`, 148, 230, null),
    R("k-ags-" + Y, "s-algarvedmc", "Transfert privé Faro, aller-retour", "forfait", `${Y}-01-01`, `${Y}-12-31`, 70, 110, null),
  ];
  rates.forEach((r) => { const k = contracts.find((x) => x.id === r.contractId); r.signedOn = k?.signedOn; r.kstatus = k?.status; });
  const A = (id, contractId, supplierId, product, from, to, rooms, used, releaseDays) => ({ id, contractId, supplierId, product, from, to, rooms, used, releaseDays, notes: "" });
  const allotments = [
    A("a1", "k-penina-" + Y, "s-penina", "Chambre double vue golf", d(34), d(48), 6, 2, 21),
    A("a2", "k-anahita-" + Y, "s-anahita", "Suite junior vue lagon", d(70), d(84), 4, 1, 30),
    A("a3", "k-kclub-" + Y, "s-kclub", "Chambre double deluxe", d(118), d(122), 8, 8, 45),
    A("a4", "k-wnav-" + Y, "s-wnavarino", "Chambre double vue jardin", d(150), d(165), 5, 0, 30),
  ];
  const H = (supplierId, contractId, product, period, oldNet, newNet, at, who = "sophie") => ({ id: `h${supplierId}${product}${at}`.replace(/\W/g, ""), supplierId, contractId, product, period, oldNet, newNet, currency: "EUR", at, who });
  const history = [
    H("s-penina", null, "Chambre double vue golf", "janv. à mars", null, 98, `${y - 3}-10-10T09:00:00Z`),
    H("s-penina", "k-penina-" + P, "Chambre double vue golf", "janv. à mars", 98, 104, `${y - 2}-10-14T09:00:00Z`),
    H("s-penina", "k-penina-" + Y, "Chambre double vue golf", "janv. à mars", 104, 112, d(-40) + "T09:00:00Z"),
    H("s-penina", null, "Chambre double vue golf", "avr. à déc.", null, 133, `${y - 3}-10-10T09:00:00Z`),
    H("s-penina", "k-penina-" + P, "Chambre double vue golf", "avr. à déc.", 133, 141, `${y - 2}-10-14T09:00:00Z`),
    H("s-penina", "k-penina-" + Y, "Chambre double vue golf", "avr. à déc.", 141, 152, d(-40) + "T09:00:00Z"),
    H("s-penina", "k-penina-" + Y, "Green fee Penina Championship (forfait agence)", "saison", 32, 34, d(-40) + "T09:00:00Z"),
    H("s-wnavarino", "k-wnav-" + P, "Chambre double vue jardin", "saison", 276, 298, `${y - 2}-11-02T09:00:00Z`, "stephane"),
    H("s-wnavarino", "k-wnav-" + Y, "Chambre double vue jardin", "saison", 298, 322, d(-55) + "T09:00:00Z", "stephane"),
    H("s-kclub", "k-kclub-" + Y, "Green fee Palmer North", "saison", 135, 145, d(-20) + "T09:00:00Z", "steve"),
  ];
  // coûts des dossiers signés de la démo
  const C = (id, tripId, supplierId, label, amount, due, extra = {}) => ({ id, tripId, supplierId, label, amount, currency: "EUR", fx: 1, due, ref: extra.ref || "", estimated: !!extra.estimated, notes: "" });
  const tr = Object.fromEntries(trips.map((t) => [t.id, t]));
  const before = (id, n) => (tr[id] ? iso(addDays(parse(tr[id].start), -n)) : d(20));
  const costs = [
    C("f1", "AGE-27-0142", "s-penina", "Penina Resort · 7 nuits chambre double vue golf", 784, before("AGE-27-0142", 30), { ref: "PEN-88213" }),
    C("f2", "AGE-27-0142", "s-algarvedmc", "Transferts privés Faro", 70, before("AGE-27-0142", 7)),
    C("f3", "AGE-27-0142", "s-algarvedmc", "Voiturettes, 5 parcours", 150, before("AGE-27-0142", 7), { estimated: true }),
    C("f4", "AGE-27-0128", "s-wnavarino", "W Costa Navarino · 7 nuits, 2 chambres", 4508, before("AGE-27-0128", 30), { ref: "WCN-2041" }),
    C("f5", "AGE-27-0128", "s-wnavarino", "Green fees The Dunes, 10", 1180, before("AGE-27-0128", 30)),
    C("f6", "AGE-27-0149", "s-albatros", "PickAlbatros · 7 nuits demi-pension", 966, d(9), { ref: "ALB-5531" }),
    C("f7", "AGE-27-0149", null, "Green fees Agadir (Golf du Soleil)", 640, d(16), { estimated: true }),
    C("f8", "AGE-27-0137", "s-termegarda", "QC Termegarda · 7 nuits demi-pension", 1064, before("AGE-27-0137", 15)),
    C("f9", "AGE-27-0137", null, "Green fees Lac de Garde", 420, before("AGE-27-0137", 15), { estimated: true }),
    C("f10", "AGE-26-0098", "s-deauville", "Barrière L'Hôtel du Golf · 3 nuits", 495, d(-30), { ref: "BAR-1182" }),
    C("f11", "AGE-26-0098", null, "Green fees Deauville, 4", 240, d(-30)),
  ].filter((c) => !trips.length || tr[c.tripId]);
  const spays = [
    { id: "p1", costId: "f1", amount: 248, at: d(-25) + "T10:00:00Z", method: "Virement", ref: "Acompte 30 %", who: "stephane" },
    { id: "p2", costId: "f4", amount: 4508, at: d(-12) + "T10:00:00Z", method: "Virement", ref: "", who: "stephane" },
    { id: "p3", costId: "f5", amount: 1180, at: d(-12) + "T10:00:00Z", method: "Virement", ref: "", who: "stephane" },
    { id: "p4", costId: "f10", amount: 495, at: d(-28) + "T10:00:00Z", method: "Carte", ref: "", who: "christie" },
    { id: "p5", costId: "f11", amount: 240, at: d(-28) + "T10:00:00Z", method: "Carte", ref: "", who: "christie" },
    { id: "p6", costId: "f8", amount: 320, at: d(-6) + "T10:00:00Z", method: "Virement", ref: "Acompte", who: "sophie" },
  ].filter((p) => costs.some((c) => c.id === p.costId));
  // voyage de groupe : Golf Club des Monts d'Or au K Club (16 golfeurs)
  const NAMES = ["Bernard Fayolle (capitaine)", "Hélène Fayolle", "Jean-Marc Perrin", "Sylvie Perrin", "Olivier Brun", "Pascale Giraud", "Didier Chatel", "Nathalie Rey", "François Mercier", "Laurent Vidal", "Christophe Arnaud", "Isabelle Faure", "Patrick Morel", "Véronique Blanc", "Alain Roux", "Gérard Masson"];
  const grp = tr["AGE-27-0156"], gTotal = grp ? Number(grp.total) : 21760;
  const ms = NAMES.map((n, i) => ({ id: `g${i + 1}`, tripId: "AGE-27-0156", name: n, email: `${norm(n.split(" (")[0]).replace(/ /g, ".")}@exemple.fr`, phone: "", golfer: true, share: 0, room: i < 8 ? `Double ${Math.floor(i / 2) + 1}` : `Twin ${Math.floor((i - 8) / 2) + 1}`, idx: String(8 + ((i * 7) % 20)), notes: i === 0 ? "Organisateur, interlocuteur unique" : "", pos: i }));
  splitShares(gTotal, ms).forEach((s, i) => (ms[i].share = s));
  const members = grp || !trips.length ? ms : [];
  const gpays = members.length ? [0, 1, 2, 3, 4, 6, 9].map((i, k) => ({ id: `gp${k + 1}`, memberId: ms[i].id, tripId: "AGE-27-0156", amount: Math.round(ms[i].share * 0.3), method: "Virement", at: d(-10 + k) + "T09:00:00Z" })) : [];
  const Tk = (id, title, assignee, due, extra = {}) => ({ id, title, notes: extra.notes || "", assignee, tripId: extra.tripId || null, clientId: extra.clientId || null, supplierId: extra.supplierId || null, due, remindAt: extra.remindAt || null, priority: extra.priority || "normale", status: extra.status || "a_faire", kind: extra.kind || "manuel", createdBy: extra.by || "sophie", createdAt: d(-3) + "T08:00:00Z", doneAt: extra.status === "fait" ? d(-1) + "T16:00:00Z" : null, doneBy: extra.status === "fait" ? assignee : null });
  const tasks = [
    Tk("t1", "Rappeler le capitaine des Monts d'Or pour la liste des chambres", "steve", d(1), { tripId: "AGE-27-0156", priority: "haute", remindAt: d(1) + "T09:00:00Z" }),
    Tk("t2", "Demander à Penina la grille " + (y + 1), "sophie", d(12), { supplierId: "s-penina" }),
    Tk("t3", "Envoyer les bons d'échange à Claire Martin", "stephane", d(5), { tripId: "AGE-27-0142", clientId: "c1" }),
    Tk("t4", "Confirmer les départs Monte Rei avant 10 h", "stephane", d(2), { supplierId: "s-monterei", tripId: "AGE-27-0142", priority: "haute" }),
    Tk("t5", "Relire le contrat Anahita (clause d'annulation)", "christie", d(-1), { supplierId: "s-anahita", priority: "haute" }),
    Tk("t6", "Payer l'acompte PickAlbatros", "christie", d(9), { tripId: "AGE-27-0149", supplierId: "s-albatros", kind: "auto" }),
    Tk("t7", "Préparer la facture du groupe K Club", "steve", d(-2), { tripId: "AGE-27-0156", status: "fait" }),
  ];
  // CRM fournisseurs : contacts et fil des échanges, visites et tests
  const DIR = { "s-penina": ["Miguel Sousa", "Directeur général"], "s-anahita": ["Laurent Dubois", "General manager"], "s-kclub": ["Michael Davitt", "Director of golf"], "s-wnavarino": ["Nikos Andreou", "Directeur commercial"], "s-albatros": ["Youssef Benali", "Directeur"], "s-deauville": ["Sophie Lemaire", "Directrice"], "s-termegarda": ["Marco Bianchi", "General manager"], "s-druids": ["Ciarán Murphy", "General manager"], "s-monterei": ["Ana Rodrigues", "Golf director"] };
  const contacts = [];
  suppliers.forEach((s) => {
    contacts.push({ id: `ct-${s.id}-1`, supplierId: s.id, name: s.contact.name, role: s.contact.role, email: s.contact.email, phone: s.contact.phone, mobile: "", lang: "", main: true, notes: "", pos: 0 });
    if (DIR[s.id]) contacts.push({ id: `ct-${s.id}-2`, supplierId: s.id, name: DIR[s.id][0], role: DIR[s.id][1], email: "", phone: s.contact.phone, mobile: "+00 6 00 00 00 00", lang: "", main: false, notes: "À appeler pour les gestes commerciaux et les surclassements", pos: 1 });
  });
  const E = (id, supplierId, kind, at, who, title, body, extra = {}) => ({ id, supplierId, contactId: extra.contactId || null, kind, at, who, title, body, rating: extra.rating ?? null, photos: extra.photos || [], nextDate: extra.nextDate || null });
  const events = [
    E("ev1", "s-penina", "visite", d(-62), "stephane", "Visite de repérage, saison " + Y, "Chambres rénovées côté Championship, très réussies. Le restaurant de plage reste fermé en hiver. Practice refait. Demander les chambres 3xx pour la vue golf.", { rating: 5, photos: ["penina"], nextDate: d(300), contactId: "ct-s-penina-2" }),
    E("ev2", "s-penina", "email", d(-40), "sophie", "Réception de la grille " + Y, "Hausse de 7 à 8 % sur les chambres, forfait green fee agence à 34 €. Allotement de 6 chambres accepté pour fin janvier.", { contactId: "ct-s-penina-1" }),
    E("ev3", "s-anahita", "test", d(-150), "sophie", "Séjour test (4 nuits)", "Accueil parfait, suites junior spacieuses. Parcours Ernie Els en excellent état. Navette golf à 10 min d'attente au retour : à signaler aux clients.", { rating: 4, photos: ["anahita", "maurice"], nextDate: d(20), contactId: "ct-s-anahita-1" }),
    E("ev4", "s-kclub", "appel", d(-22), "steve", "Groupe des Monts d'Or : 8 chambres", "Aoife confirme l'allotement de 8 chambres pour avril, release à 45 jours. Dîner de gala possible dans le Legends Room.", { contactId: "ct-s-kclub-1" }),
    E("ev5", "s-wnavarino", "salon", d(-35), "stephane", "Rencontre à l'IGTM", "Rencontre avec Nikos : nouvelle grille en hausse de 8 %, offre « 7 = 6 » possible en octobre pour nos clients.", { contactId: "ct-s-wnavarino-2", nextDate: d(45) }),
    E("ev6", "s-albatros", "visite", d(-400), "christie", "Visite d'inspection", "Hôtel correct, chambres un peu datées côté jardin. Bon rapport qualité-prix pour les groupes.", { rating: 3, nextDate: d(10) }),
    E("ev7", "s-druids", "rdv", d(-8), "stephane", "Visio avec Sean Kelly", "Point sur les tarifs été et les départs du matin. Il envoie le contrat signé d'ici vendredi.", { contactId: "ct-s-druids-1" }),
  ];
  // demandes de réservation envoyées aux hôtels et aux golfs
  const bookings = [];
  const B = (id, tripId, supplierId, status, extra = {}) => {
    const trip = trips.find((t) => t.id === tripId), sup = suppliers.find((s) => s.id === supplierId);
    if (!trip || !sup) return;
    const contact = contacts.find((c) => c.supplierId === supplierId && c.main);
    const tm = members.filter((m) => m.tripId === tripId);
    const m = bookingMail({ trip, client: extra.client, sup, contact, members: tm, sender: { name: extra.senderName } });
    bookings.push({ id, tripId, supplierId, contactId: contact ? contact.id : null, status, lang: m.lang, emailTo: contact ? contact.email : "", subject: m.subject, body: m.body, details: m.details, optionUntil: extra.optionUntil || null, confRef: extra.confRef || null, answer: extra.answer || null, sentAt: extra.sent ? extra.sent + "T09:30:00.000Z" : null, answeredAt: extra.answered ? extra.answered + "T15:10:00.000Z" : null, remindOn: extra.remindOn || null, who: extra.who || "sophie", createdAt: (extra.sent || d(0)) + "T09:00:00.000Z" });
  };
  B("b1", "AGE-27-0142", "s-penina", "confirmee", { client: { first: "Claire", last: "Martin" }, sent: d(-38), answered: d(-37), confRef: "PEN-48213", answer: "Chambre double vue golf confirmée au tarif contrat, 7 nuits.", senderName: "Sophie" });
  B("b2", "AGE-27-0142", "s-monterei", "envoyee", { client: { first: "Claire", last: "Martin" }, sent: d(-3), remindOn: d(-1), who: "stephane", senderName: "Stéphane" });
  B("b3", "AGE-27-0156", "s-kclub", "option", { client: { first: "Golf Club", last: "des Monts d'Or" }, sent: d(-20), answered: d(-19), optionUntil: d(6), answer: "8 chambres en option, release à 45 jours.", who: "steve", senderName: "Steve" });
  B("b4", "AGE-27-0149", "s-albatros", "a_envoyer", { client: { first: "Thomas", last: "Leroy" }, who: "christie", senderName: "Christie" });
  B("b5", "AGE-27-0128", "s-wnavarino", "confirmee", { client: { first: "Isabelle", last: "Bernard" }, sent: d(-60), answered: d(-58), confRef: "WCN-77105", answer: "Confirmé, vue mer offerte.", senderName: "Sophie" });
  return { suppliers, contracts, rates, allotments, history, costs, spays, members, gpays, tasks, contacts, events, bookings };
}

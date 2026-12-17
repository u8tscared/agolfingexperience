// Lecture des pages de Mars (ASP.NET WebForms, Mach Associates) : fonctions pures sur un Document.
// Marche avec le DOM d'un navigateur (DOMParser) et avec linkedom côté serveur : on n'utilise que
// querySelector(All), children, getAttribute, textContent (pas de table.rows, select.options…).

export const clean = (s) => String(s ?? "").replace(/\u00a0/g, " ").replace(/[ \t\r\f\v]+/g, " ").replace(/ *\n[\s\n]*/g, "\n").trim();
const kids = (el, re) => [...(el?.children ?? [])].filter((c) => re.test(c.tagName));
export const rowsOf = (table) => kids(table, /^(TR|THEAD|TBODY|TFOOT)$/i).flatMap((c) => /^TR$/i.test(c.tagName) ? [c] : kids(c, /^TR$/i));
export const cellsOf = (tr) => kids(tr, /^(TD|TH)$/i);
const optionsOf = (sel) => [...sel.querySelectorAll("option")];
const selected = (sel) => { const o = optionsOf(sel); return o.find((x) => x.hasAttribute("selected")) ?? null; };
export const num = (s) => { if (s === null || s === undefined || s === "") return null; const v = parseFloat(String(s).replace(/,/g, "").replace(/[^\d.\-]/g, "")); return Number.isFinite(v) ? v : null; };
// 17/12/2026 → 2026-12-17 ; « 13 Mar 27 » → 2027-03-13
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
export const isoDate = (s) => {
  const v = String(s ?? "").trim();
  let m = /(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?!\d)/.exec(v);
  if (m) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = /^(\d{1,2}) ([A-Za-z]{3}) (\d{2,4})$/.exec(v);
  if (m && MON[m[2].toLowerCase()]) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${String(MON[m[2].toLowerCase()]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return v || null;
};
export const frDate = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? "").trim()); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso ?? ""); };

// Valeur affichée d'un champ (liste, zone de texte, case à cocher, saisie) ou d'un libellé
// Mars encode deux fois le texte des zones de saisie (« &#233; ») : on le décode
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const decode = (s) => String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? all));
export function fieldValue(el) {
  const tag = el.tagName.toUpperCase();
  if (tag === "SELECT") { const o = selected(el); return o ? clean(o.textContent) : ""; }
  if (tag === "TEXTAREA") return clean(decode(el.textContent));
  if (tag === "INPUT") { const t = (el.getAttribute("type") || "text").toLowerCase(); return t === "checkbox" || t === "radio" ? (el.hasAttribute("checked") ? "oui" : "non") : clean(el.getAttribute("value") ?? ""); }
  return clean(el.textContent);
}
// Tous les champs et libellés identifiés de la page : { suffixe d'identifiant: valeur }
export function fieldsById(root, { prefix = "", skipEmpty = true } = {}) {
  const o = {};
  for (const el of root.querySelectorAll("input[id], select[id], textarea[id], span[id]")) {
    const id = el.getAttribute("id");
    if (/^__/.test(id) || (prefix && !id.includes(prefix))) continue;
    const t = (el.getAttribute("type") || "").toLowerCase();
    if (["hidden", "submit", "button", "image"].includes(t) || /Validator/i.test(id)) continue;
    const v = fieldValue(el);
    if (skipEmpty && !v) continue;
    o[id.split("_").pop()] = v;
  }
  return o;
}
// Champs ASP.NET à renvoyer pour rejouer une page (recherche, rapport, ouverture d'une ligne)
export function formState(doc) {
  const f = [];
  for (const i of doc.querySelectorAll("input")) {
    const t = (i.getAttribute("type") || "text").toLowerCase(), n = i.getAttribute("name");
    if (!n || ["submit", "button", "image", "reset", "file"].includes(t)) continue;
    if ((t === "checkbox" || t === "radio") && !i.hasAttribute("checked")) continue;
    f.push([n, i.getAttribute("value") ?? (t === "checkbox" ? "on" : "")]);
  }
  for (const s of doc.querySelectorAll("select")) {
    const n = s.getAttribute("name"); if (!n) continue;
    // liste à choix multiples : toutes les options cochées (sinon on perdrait des voyageurs d'une ligne)
    if (s.hasAttribute("multiple")) { for (const o of optionsOf(s)) if (o.hasAttribute("selected")) f.push([n, o.getAttribute("value") ?? clean(o.textContent)]); continue; }
    const o = selected(s); if (o) f.push([n, o.getAttribute("value") ?? clean(o.textContent)]);
  }
  for (const t of doc.querySelectorAll("textarea")) if (t.getAttribute("name")) f.push([t.getAttribute("name"), t.textContent ?? ""]);
  return f;
}
export const names = (doc) => [...doc.querySelectorAll("[name]")].map((e) => e.getAttribute("name"));
export const nameEnding = (doc, suffix) => names(doc).find((n) => n.endsWith(suffix));
export function selectOptions(doc, suffix) {
  const s = [...doc.querySelectorAll("select")].find((x) => (x.getAttribute("name") || "").endsWith(suffix));
  return s ? optionsOf(s).map((o) => ({ value: o.getAttribute("value") ?? clean(o.textContent), text: clean(o.textContent) })) : [];
}
// Grille de données (DataGrid / GridView) : première ligne = en-têtes. Lignes de pagination et lignes vides écartées.
export function grid(table, { keepEmpty = false } = {}) {
  if (!table) return null;
  const rows = rowsOf(table).map((r) => cellsOf(r).map((c) => clean(c.textContent)));
  if (!rows.length) return { head: [], rows: [] };
  const head = rows[0].map((h, i) => h || `col${i + 1}`);
  const body = rows.slice(1).filter((r) => (keepEmpty || r.some(Boolean)) && !(r.length === 1 && /^(Page\b|[\d\s.]+$)/.test(r[0])) && !/^Page \d/.test(r.join(" ").trim()));
  return { head, rows: body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""]))) };
}
export const gridById = (doc, suffix, opt) => grid([...doc.querySelectorAll("table[id]")].find((t) => t.getAttribute("id").endsWith(suffix)), opt);
// Libellé « Booking Ref: » suivi de sa valeur dans l'élément voisin
export function labelled(doc, label) {
  const e = [...doc.querySelectorAll("div, span, td, label")].find((x) => !x.children.length && clean(x.textContent) === label);
  const n = e?.nextElementSibling;
  return n ? clean(n.textContent) : null;
}
// Cibles __doPostBack des liens d'une grille dont la cible se termine par `suffix`
export function postbackTargets(root, suffix) {
  const out = [];
  for (const a of root.querySelectorAll("a")) {
    const h = (a.getAttribute("href") || "") + " " + (a.getAttribute("onclick") || "");
    const m = /__doPostBack\('([^']+)'/.exec(h) || /PostBackOptions\("([^"]+)"/.exec(h);
    if (m && m[1].endsWith(suffix)) out.push(m[1]);
  }
  return out;
}
export const isLogonPage = (doc) => !!doc.querySelector("input[name='txtPassword']");

// ---------- pages précises ----------
const ITYPES = { Flight: "vol", Transfer: "transfert", Hotel: "hôtel", Golf: "golf", "Car Hire": "location de voiture", Ferry: "ferry", Rail: "train", Misc: "divers", Package: "package" };
export function booking(docs) {
  const { admin, itin, pricing, notes, tasks, accom } = docs;
  const a = fieldsById(admin, { prefix: "AdminTabPanel" });
  const ti = fieldsById(admin, { prefix: "lblTourInfo" });
  const head = { reference: labelled(admin, "Booking Ref:"), statut: labelled(admin, "Status:"), type: labelled(admin, "Type:"), client_principal: labelled(admin, "Booker:") };
  const out = {
    ...head,
    circuit: { code: ti.lblTourInfoTourCode, titre: ti.lblTourInfoTitle, responsable: ti.lblTourInfoTourAdmin, toms: fieldsById(admin).lblIsToms },
    admin: {
      marque: a.ddlBrand, devise: a.lblCurrency, vendeur: a.lblSalesPerson, gestionnaire: a.lblSalesAdmin, cree_par: a.lblCreator,
      statut: a.lblBookingStatus, expiration_option: a.txtExpiryDate ? isoDate(a.txtExpiryDate) : undefined, tarification: a.ddlPricing,
      provenance: a.ddlAdverts, langue: a.ddlLanguage, type_traitement: a.ddlBookingProcessingTypes, adresse: a.lblAddress, billetterie: a.ddlTicketingStatus,
    },
  };
  if (itin) {
    const t = [...itin.querySelectorAll("table[id]")].find((x) => x.getAttribute("id").endsWith("dgItinerary"));
    out.itineraire = t ? rowsOf(t).slice(1).map((r, i) => {
      const c = cellsOf(r); if (c.length < 6) return null;
      const img = c[3].querySelector("img"); const kind = img ? (img.getAttribute("title") || img.getAttribute("alt") || "") : "";
      const desc = clean(c[3].textContent); if (!desc && !clean(c[1].textContent)) return null;
      return { ligne: i + 1, type: ITYPES[kind] ?? (kind || undefined), date: isoDate(clean(c[1].textContent)), description: desc, debut: clean(c[4].textContent) || undefined, fin: clean(c[5].textContent) || undefined, clients: clean(c[2].textContent) || undefined };
    }).filter(Boolean) : [];
  }
  if (pricing) out.prix = prices(pricing);
  if (accom) { const g = gridById(accom, "dgAccommodation"); if (g?.rows.length) out.hebergement = g.rows.map((r) => ({ groupe: r.Group, clients: r.Customers, hebergement: r.Accommodation, arrivee: isoDate(r.Arrival), depart: isoDate(r.Departure), nuits: r.Nights })); }
  if (tasks) { const g = gridById(tasks, "dgBQI"); if (g) out.taches = g.rows.filter((r) => r.Description || r.Type).map((r) => ({ type: r.Type, pour: r["Assigned To"], priorite: r.Priority, echeance: isoDate(r["Due Date"]), description: r.Description, montant: r.Amount || undefined, par: r["Setup By"], le: isoDate(r.Date) })); }
  if (notes) {
    const t = [...notes.querySelectorAll("table[id]")].find((x) => x.getAttribute("id").endsWith("gvNotes"));
    out.notes = t ? rowsOf(t).slice(1).map((r) => {
      const c = cellsOf(r); if (c.length < 2) return null;
      const d = clean(c[0].textContent); const m = /(\d{2}\/\d{2}\/\d{4})(?: (\d{2}:\d{2}))?/.exec(d);
      return { type: clean(d.replace(/\d{2}\/\d{2}\/\d{4}.*/s, "")), le: m ? `${isoDate(m[1])}${m[2] ? " " + m[2] : ""}` : d, texte: clean(c[1].textContent) };
    }).filter((x) => x && x.texte) : [];
  }
  return out;
}
export function prices(doc) {
  const t = [...doc.querySelectorAll("table[id]")].find((x) => x.getAttribute("id").endsWith("dgPricing"));
  const o = { lignes: [] };
  if (!t) return o;
  for (const r of rowsOf(t)) {
    const c = cellsOf(r).map((x) => clean(x.textContent));
    const label = c[0] ?? "";
    if (/^Description/.test(label)) { o.mode = /Manual/i.test(label) ? "manuel" : /Auto/i.test(label) ? "automatique" : label; continue; }
    if (c.length >= 4 && num(c[1]) !== null && num(c[3]) !== null && !/^(Sub-Total|Mark Up|Per Person|Booking Price|Receipts|Balance)/.test(label)) { o.lignes.push({ description: label, quantite: num(c[1]), montant: num(c[2]), total: num(c[3]) }); continue; }
    const cur = (/\[([A-Z]{3})\]/.exec(label) || [])[1]; if (cur) o.devise = cur;
    const val = num(c[1]);
    if (/^Sub-Total/.test(label)) o.sous_total = val;
    else if (/^Mark Up/.test(label)) { o.majoration_pct = num(label.replace(/^Mark Up %/, "")); o.majoration = val; }
    else if (/^Per Person/.test(label)) o.prix_par_personne = val;
    else if (/^Booking Price/.test(label)) {
      o.prix_total = val;
      const m = /Supplier Cost: ([\d,.\-]+), Margin: ([\d,.\-]+), PP Margin: ([\d,.\-]+)/.exec(label);
      if (m) { o.cout_fournisseurs = num(m[1]); o.marge = num(m[2]); o.marge_par_personne = num(m[3]); o.marge_pct = o.prix_total ? Math.round((o.marge / o.prix_total) * 1000) / 10 : null; }
    } else if (/^Receipts/.test(label)) o.encaisse = val;
    else if (/^Balance Due/.test(label)) o.reste_du = val;
  }
  const pp = [...doc.querySelectorAll("table")].find((x) => { const r = rowsOf(x)[0]; return r && /^Label\s*Due Date/.test(clean(r.textContent).replace(/\n/g, " ")); });
  const g = pp && grid(pp);
  if (g?.rows.length) o.echeancier = g.rows.map((r) => ({ libelle: r.Label, echeance: isoDate(r["Due Date"]), montant: num(r.Amount), reste: num(r["Amount Due"]), statut: r.Status, type: r.Type }));
  return o;
}
// Formulaire d'une ligne d'itinéraire ouverte (lecture seule : on n'enregistre jamais)
export function itineraryItem(doc) {
  const f = fieldsById(doc, { prefix: "Itinerary", skipEmpty: true });
  const g = gridById(doc, "dgPrices");
  // la grille des chambres n'a pas de ligne d'en-tête : on prend la 1re cellule de chaque ligne
  const rt = [...doc.querySelectorAll("table[id]")].find((t) => /dgRooms$/.test(t.getAttribute("id")));
  const rooms = rt ? rowsOf(rt).map((tr) => clean(cellsOf(tr)[0]?.textContent)).filter((x) => x && !/^Add Room/i.test(x)) : [];
  return {
    type: f.ddlItineraryType, description: f.txtItineraryDescription ?? f.tbItineraryDescription, hotel: f.tbMarsHotelLinkage, date: isoDate(f.tbItineraryDate), depart: isoDate(f.tbItineraryDepartureDate),
    categorie: f.ddlItineraryInvoiceItemCategory, fournisseur: f.ddlItinerarySupplier, devise_fournisseur: f.ddlSupplierCurrency, ref_fournisseur: f.txtSupplierReference,
    chambres: rooms,
    lignes_de_prix: g?.rows.filter((r) => r.Description).map((r) => ({ description: r.Description, cout_fournisseur: num(r["Supplier Cost"]), cout: num(r.Cost), prix: num(r.Price) })),
    voucher: f.txtVoucherComment, champs: f,
  };
}

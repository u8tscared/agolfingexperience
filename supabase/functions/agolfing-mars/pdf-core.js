// PDF de devis / pro forma à la charte AGE (style « Grand Hôtel » : marine #042662, Marcellus en capitales espacées,
// Golos Text pour le texte et les chiffres, pas d'italique). Module sans dépendance d'import : pdf-lib et fontkit
// sont injectés (Deno : npm:, tests Node : node_modules).
const NAVY = [4 / 255, 38 / 255, 98 / 255];
const GREY = [0.42, 0.45, 0.52];
const LINE = [0.86, 0.88, 0.92];
const FONT_URLS = {
  title: "https://raw.githubusercontent.com/google/fonts/main/ofl/marcellus/Marcellus-Regular.ttf",
  text: "https://raw.githubusercontent.com/google/fonts/main/ofl/golostext/GolosText%5Bwght%5D.ttf",
};
let fontCache = null;
async function fontBytes(fetchFn) {
  if (fontCache) return fontCache;
  const get = async (u) => { const r = await fetchFn(u); if (!r.ok) throw new Error(`Police introuvable (${r.status})`); return new Uint8Array(await r.arrayBuffer()); };
  fontCache = { title: await get(FONT_URLS.title), text: await get(FONT_URLS.text) };
  return fontCache;
}

const LEGAL = {
  SARL: ["A Golfing Experience SARL · 68 ter rue Chazière · 69004 Lyon · France · +33 (0)4 78 39 48 20 · contact@agolfingexperience.com",
    "SARL au capital de 20 000 € · RCS Lyon 523 557 221 · Siret 523 557 221 00018 · APE 7990Z · TVA FR 48523557221 · Licence IM069100107"],
  LTD: ["A Golfing Experience Ltd · Registered in England and Wales, company no. 07091913",
    "www.agolfingexperience.co.uk"],
};
const T = {
  fr: { devis: "DEVIS", proforma: "FACTURE PRO FORMA", ref: "Référence", date: "Date", client: "Client", sejour: "Votre séjour",
    depart: "Départ", retour: "Retour", itin: "Itinéraire", prix: "Prix", desc: "Prestation", qte: "Qté", pu: "Prix unitaire", total: "Total",
    totalSejour: "Total du séjour", pp: "soit par personne", valid: "Devis valable jusqu'au", paye: "Déjà réglé", reste: "Reste à payer",
    groups: { vol: "Vols", transfert: "Transferts", "hôtel": "Hébergement", golf: "Golf", voiture: "Location de voiture", autre: "Prestations" },
    note: "Prix sous réserve de disponibilité au moment de la réservation.", tagline: "VOYAGES DE GOLF SUR MESURE · DEPUIS PLUS DE 30 ANS" },
  en: { devis: "QUOTATION", proforma: "PRO FORMA INVOICE", ref: "Reference", date: "Date", client: "Client", sejour: "Your trip",
    depart: "Departure", retour: "Return", itin: "Itinerary", prix: "Price", desc: "Service", qte: "Qty", pu: "Unit price", total: "Total",
    totalSejour: "Total price", pp: "per person", valid: "Quotation valid until", paye: "Already paid", reste: "Balance due",
    groups: { vol: "Flights", transfert: "Transfers", "hôtel": "Accommodation", golf: "Golf", voiture: "Car hire", autre: "Services" },
    note: "Prices subject to availability at the time of booking.", tagline: "TAILOR-MADE GOLF HOLIDAYS · FOR OVER 30 YEARS" },
};
const fmtDate = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? ""); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso ?? ""); };
function money(n, devise, lang) {
  const v = Number(n ?? 0);
  const s = v.toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\u202f|\u00a0/g, " ");
  const sym = devise === "GBP" ? "£" : devise === "USD" ? "$" : "€";
  return lang === "en" ? `${sym}${s}` : `${s} ${sym}`;
}
// Golos / Marcellus ne couvrent pas tout : on remplace ce qui ne s'affiche pas
const safe = (s) => String(s ?? "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2026/g, "...").replace(/[\u2013\u2014]/g, "-").replace(/\t/g, " ").replace(/\r/g, "");

export async function buildPdf({ PDFLib, fontkit, fetchFn }, d, kind) {
  const { PDFDocument, rgb } = PDFLib;
  const lang = /english|anglais/i.test(d.admin?.langue ?? "") ? "en" : "fr";
  const t = T[lang];
  const ltd = /ltd/i.test(d.admin?.marque ?? "");
  const devise = d.prix?.devise ?? d.admin?.devise ?? "EUR";
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const fb = await fontBytes(fetchFn);
  const FT = await pdf.embedFont(fb.title, { subset: true });
  const FX = await pdf.embedFont(fb.text, { subset: true });
  pdf.setTitle(`${kind === "proforma" ? t.proforma : t.devis} ${d.reference}`);
  pdf.setAuthor(ltd ? "A Golfing Experience Ltd" : "A Golfing Experience SARL");
  const W = 595.28, H = 841.89, M = 48;
  const col = (c) => rgb(c[0], c[1], c[2]);
  let page, y;
  // capitales espacées dessinées lettre par lettre (pdf-lib n'a pas d'interlettrage)
  const TRACK = 0.22;
  const spaced = (s) => ({ sp: safe(s).toUpperCase() });
  const width = (s, f, z) => typeof s === "object" ? [...s.sp].reduce((a, c) => a + f.widthOfTextAtSize(c, z) + z * TRACK, -z * TRACK) : f.widthOfTextAtSize(safe(s), z);
  const text = (s, x, yy, o = {}) => {
    const size = o.size ?? 9.5, font = o.font ?? FX, color = col(o.color ?? [0.13, 0.15, 0.2]);
    if (typeof s === "object") { let cx = x; for (const c of s.sp) { if (c !== " ") page.drawText(c, { x: cx, y: yy, size, font, color }); cx += font.widthOfTextAtSize(c, size) + size * TRACK; } return; }
    page.drawText(safe(s), { x, y: yy, size, font, color });
  };
  const wrap = (s, f, z, maxW) => {
    const out = [];
    for (const para of safe(s).split("\n")) {
      let line = "";
      for (const w of para.split(/\s+/).filter(Boolean)) {
        const cand = line ? line + " " + w : w;
        if (f.widthOfTextAtSize(cand, z) <= maxW) line = cand;
        else { if (line) out.push(line); line = w; while (f.widthOfTextAtSize(line, z) > maxW && line.length > 1) { let k = line.length - 1; while (k > 1 && f.widthOfTextAtSize(line.slice(0, k), z) > maxW) k--; out.push(line.slice(0, k)); line = line.slice(k); } }
      }
      out.push(line);
    }
    return out;
  };
  const footer = () => {
    page.drawLine({ start: { x: M, y: 58 }, end: { x: W - M, y: 58 }, thickness: 0.5, color: col(LINE) });
    const L = ltd ? LEGAL.LTD : LEGAL.SARL;
    L.forEach((l, i) => { const z = 6.6; text(l, (W - width(l, FX, z)) / 2, 44 - i * 10, { size: z, color: GREY }); });
  };
  const newPage = (first) => {
    page = pdf.addPage([W, H]);
    if (first) {
      page.drawRectangle({ x: 0, y: H - 128, width: W, height: 128, color: col(NAVY) });
      text(spaced("A Golfing Experience"), M, H - 62, { font: FT, size: 17, color: [1, 1, 1] });
      text(t.tagline, M, H - 82, { size: 6.8, color: [0.78, 0.83, 0.92] });
      const title = kind === "proforma" ? t.proforma : t.devis;
      const tz = 15;
      text(spaced(title), W - M - width(spaced(title), FT, tz), H - 62, { font: FT, size: tz, color: [1, 1, 1] });
      const sub = `${t.ref} ${d.reference}  ·  ${t.date} ${fmtDate(new Date().toISOString())}`;
      text(sub, W - M - width(sub, FX, 8.5), H - 82, { size: 8.5, color: [0.85, 0.89, 0.95] });
      y = H - 128 - 36;
    } else {
      page.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: col(NAVY) });
      text(`${kind === "proforma" ? t.proforma : t.devis} ${d.reference}`, M, H - 34, { size: 8, color: GREY });
      y = H - 60;
    }
    footer();
  };
  const need = (h) => { if (y - h < 80) newPage(false); };
  const label = (s) => { need(30); text(spaced(`— ${s}`), M, y, { font: FT, size: 9, color: NAVY }); y -= 8; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: col(NAVY) }); y -= 16; };

  newPage(true);
  // Client et séjour
  const it = (d.itineraire ?? []).filter((x) => x.description || x.date);
  const dates = it.map((x) => x.date).filter(Boolean).sort();
  const colW = (W - 2 * M - 24) / 2;
  text(spaced(`— ${t.client}`), M, y, { font: FT, size: 9, color: NAVY });
  text(spaced(`— ${t.sejour}`), M + colW + 24, y, { font: FT, size: 9, color: NAVY });
  y -= 18;
  text(d.client_principal ?? "", M, y, { size: 12 });
  if (dates.length) {
    text(`${t.depart} : ${fmtDate(dates[0])}`, M + colW + 24, y, { size: 10 });
    text(`${t.retour} : ${fmtDate(dates[dates.length - 1])}`, M + colW + 24, y - 15, { size: 10 });
  }
  y -= 44;

  // Itinéraire regroupé par type
  if (it.length) {
    label(t.itin);
    const order = ["vol", "transfert", "hôtel", "golf", "voiture", "autre"];
    const groups = new Map(order.map((k) => [k, []]));
    const guess = (x) => { const s = `${x.description ?? ""}`.toLowerCase();
      if (/\btransf/.test(s)) return "transfert"; if (/\bvols?\b|flight/.test(s)) return "vol";
      if (/h[oô]tel|nuits?\b|nights?\b|resort|pension/.test(s)) return "hôtel"; if (/golf|d[ée]part [àa] \d|green ?fee|tee/.test(s)) return "golf";
      if (/voiture|location|car hire/.test(s)) return "voiture"; return "autre"; };
    for (const x of it) { const k = order.includes(x.type) && x.type !== "autre" ? x.type : guess(x); groups.get(k).push(x); }
    for (const [k, rows] of groups) {
      if (!rows.length) continue;
      need(36);
      text(t.groups[k].toUpperCase(), M, y, { size: 7.5, color: GREY }); y -= 14;
      for (const x of rows) {
        const hours = [x.debut, x.fin].filter(Boolean).join(" - ");
        const lines = wrap(x.description ?? "", FX, 9.5, W - 2 * M - 160);
        need(lines.length * 13 + 6);
        text(fmtDate(x.date), M, y, { size: 9.5, color: NAVY });
        lines.forEach((l, i) => text(l, M + 78, y - i * 13, { size: 9.5 }));
        if (hours) text(hours, W - M - width(hours, FX, 9.5), y, { size: 9.5, color: GREY });
        y -= lines.length * 13 + 6;
      }
      y -= 6;
    }
    y -= 6;
  }

  // Prix
  const p = d.prix ?? {};
  label(t.prix);
  const cQ = W - M - 170, cU = W - M - 120, cT = W - M;
  text(t.desc.toUpperCase(), M, y, { size: 7.5, color: GREY });
  text(t.qte.toUpperCase(), cQ - width(t.qte.toUpperCase(), FX, 7.5), y, { size: 7.5, color: GREY });
  text(t.pu.toUpperCase(), cU + 10, y, { size: 7.5, color: GREY });
  text(t.total.toUpperCase(), cT - width(t.total.toUpperCase(), FX, 7.5), y, { size: 7.5, color: GREY });
  y -= 15;
  for (const l of p.lignes ?? []) {
    const lines = wrap(l.description ?? "", FX, 9.5, cQ - M - 30);
    need(lines.length * 13 + 8);
    lines.forEach((s, i) => text(s, M, y - i * 13, { size: 9.5 }));
    const q = String(l.quantite ?? ""), u = money(l.montant, devise, lang), tt = money(l.total, devise, lang);
    text(q, cQ - width(q, FX, 9.5), y, { size: 9.5 });
    text(u, cU + 10, y, { size: 9.5 });
    text(tt, cT - width(tt, FX, 9.5), y, { size: 9.5 });
    y -= lines.length * 13 + 8;
  }
  need(90);
  page.drawLine({ start: { x: W / 2, y: y + 2 }, end: { x: W - M, y: y + 2 }, thickness: 0.5, color: col(LINE) });
  y -= 18;
  const total = p.prix_total ?? p.sous_total ?? 0;
  const tl = spaced(t.totalSejour), tv = money(total, devise, lang);
  text(tl, cT - width(tv, FX, 13) - 18 - width(tl, FT, 9), y, { font: FT, size: 9, color: NAVY });
  text(tv, cT - width(tv, FX, 13), y - 1, { size: 13, color: NAVY });
  y -= 16;
  if (p.prix_par_personne) { const s = `${t.pp} ${money(p.prix_par_personne, devise, lang)}`; text(s, cT - width(s, FX, 8.5), y, { size: 8.5, color: GREY }); y -= 14; }
  if (kind === "proforma") {
    for (const [k, v] of [[t.paye, p.encaisse], [t.reste, p.reste_du]]) { const s = money(v, devise, lang); text(k, W / 2, y, { size: 9.5 }); text(s, cT - width(s, FX, 9.5), y, { size: 9.5 }); y -= 14; }
  } else if (d.admin?.expiration_option) {
    y -= 4; text(`${t.valid} ${fmtDate(d.admin.expiration_option)}.`, M, y, { size: 9, color: GREY }); y -= 13;
  }
  y -= 6;
  for (const l of wrap(t.note, FX, 8, W - 2 * M)) { need(12); text(l, M, y, { size: 8, color: GREY }); y -= 11; }
  return await pdf.save();
}

/* AGE Studio — Gestion : fournisseurs et contrats, marges et TVA, paiements fournisseurs,
   groupes, tâches de l'équipe, export comptable.
   Les règles (marge, TVA sur la marge, rappels, export) viennent de gestion-core.mjs,
   partagé avec le serveur MCP : le Studio et Claude calculent exactement la même chose.
   Démo : données locales (localStorage « age.gestion.demo »). Réel : API du serveur MCP. */
import * as GC from './gestion-core.mjs?v=1612g4';

(function boot(n = 0) {
  if (window.STUDIO && window.AGE) return init(window.STUDIO);
  if (n < 200) setTimeout(() => boot(n + 1), 50);
})();

function init(S) {
const { A, $, ic, esc, eur, toast, sheet, closeAll, member, mono, team, openTrip, plural } = S;
const { fmtD, iso, today, addDays } = A.util;

/* ---------- petits outils ---------- */
const r2 = (n) => Math.round(n * 100) / 100;
const nf = (n) => Math.round(n).toLocaleString('fr-FR');
const money = (n, cls = '') => `<span class="fig ${cls}" data-v="${Math.round(n)}"><span class="nv">${nf(n)}</span><span class="cu">€</span></span>`;
const pd = (s) => GC.parse(String(s).slice(0, 10));
const fd = (s) => (s ? fmtD(String(s).slice(0, 10)) : '—');
const MO = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MOL = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const fds = (s) => { if (!s) return '—'; const d = pd(s); return `${d.getDate()} ${MO[d.getMonth()]}`; };
const T0 = () => iso(today());
const daysTo = (s) => Math.round((pd(s) - today()) / 864e5);
const when = (s) => { const n = daysTo(s); return n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 0 ? `dans ${n} j` : `il y a ${-n} j`; };
const pc = (x) => `${String(Math.round(x * 10) / 10).replace('.', ',')} %`;
const cname = (c) => (c ? `${c.first} ${c.last}` : 'Client');
const tclient = (t) => cname(t && A.client(t.clientId));
const dname = (d) => (A.DEST[d] || {}).n || d || '';
const me = () => S.me() || { id: '', n: '' };
const SIGNED = ['signe', 'acompte', 'solde', 'voyage', 'termine'];
const KIC = { hotel: 'gsup', golf: 'flag', dmc: 'pin', transport: 'plane', autre: 'more' };

/* ---------- données : démo locale ou base réelle ---------- */
const API = 'https://sdeaihcpcqbqxrrbrxmx.supabase.co/functions/v1/agolfing-mcp/api';
const KEYS = ['suppliers', 'contracts', 'rates', 'allotments', 'history', 'costs', 'spays', 'members', 'gpays', 'tasks', 'contacts', 'events', 'bookings'];
const DKEY = 'age.gestion.demo';
const liveKey = () => { try { return localStorage.getItem('age.live.key') || ''; } catch (e) { return ''; } };
const isLive = () => !!(A.live && (A.live.on || A.live.wanted));
const fix = (g) => { const o = {}; KEYS.forEach((k) => (o[k] = Array.isArray(g && g[k]) ? g[k] : [])); return o; };

let GD = null;
function demo() {
  if (GD) return GD;
  try { const s = localStorage.getItem(DKEY); if (s) GD = fix(JSON.parse(s)); } catch (e) { GD = null; }
  if (!GD || !GD.suppliers.length || !GD.contacts.length || !GD.bookings.length) { GD = fix(GC.gestionSeed(A.st().trips)); saveDemo(); }
  return GD;
}
function saveDemo() { try { localStorage.setItem(DKEY, JSON.stringify(GD)); } catch (e) { /* stockage plein : la démo reste en mémoire */ } }
function resetDemo() { GD = fix(GC.gestionSeed(A.st().trips)); saveDemo(); }

const L = { g: null, state: 'idle', err: '', p: null };
const rer = () => { clearTimeout(rer.t); rer.t = setTimeout(() => S.render(), 0); };
function loadLive() {
  if (L.p) return L.p;
  const k = liveKey();
  if (!k) { L.state = 'error'; L.err = 'nokey'; rer(); return Promise.resolve(); }
  L.state = 'loading';
  if (!L.g) rer();
  L.p = (async () => {
    try {
      const r = await fetch(`${API}/gestion?key=${encodeURIComponent(k)}`, { cache: 'no-store' });
      let j = null; try { j = await r.json(); } catch (e) { j = null; }
      if (!r.ok || !j || j.ok === false || j.error) throw new Error((j && j.error) || `le serveur a répondu ${r.status}`);
      L.g = fix(j.suppliers ? j : j.result || j); L.state = 'ok'; L.err = '';
    } catch (e) { L.state = 'error'; const m = (e && e.message) || String(e); L.err = /failed to fetch|networkerror|load failed/i.test(m) ? 'connexion impossible' : m; }
    finally { L.p = null; rer(); }
  })();
  return L.p;
}
/* G() : les données de gestion à afficher, ou null pendant le premier chargement */
function G() {
  if (!isLive()) return demo();
  if (!L.g && L.state === 'idle') loadLive();
  return L.g;
}
/* un changement fait ailleurs (Studio, site, Claude via MCP) : on recharge, avec un délai anti-rebond */
let deb = null;
A.on(() => { if (!isLive()) return; clearTimeout(deb); deb = setTimeout(() => { if (L.state !== 'error' || L.g) loadLive(); }, 800); });

/* ---------- actions : mêmes outils que le serveur MCP ---------- */
const nid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const nowISO = () => new Date().toISOString();
const restOf = (g, c) => r2(Number(c.amount) - GC.costPaid(c, g.spays));
const paidM = (g, m) => r2(g.gpays.filter((p) => p.memberId === m.id).reduce((s, p) => s + Number(p.amount), 0));
const LOCAL = {
  creer_tache(g, a) {
    if (!a.titre) throw new Error('Donnez un titre à la tâche');
    const tr = a.voyage && A.trip(a.voyage);
    const t = { id: nid('t'), title: a.titre, notes: a.notes || '', assignee: a.pour || me().id, tripId: a.voyage || null, clientId: tr ? tr.clientId : null, supplierId: a.fournisseur || null, due: a.echeance || T0(), remindAt: null, priority: a.priorite || 'normale', status: 'a_faire', kind: a.kind || 'manuel', key: a.key || null, createdBy: me().id, createdAt: nowISO(), doneAt: null, doneBy: null };
    g.tasks.push(t); return t;
  },
  modifier_tache(g, a) {
    const t = g.tasks.find((x) => x.id === a.tache); if (!t) throw new Error('Tâche introuvable');
    if (a.fait != null) { t.status = a.fait ? 'fait' : 'a_faire'; t.doneAt = a.fait ? nowISO() : null; t.doneBy = a.fait ? me().id : null; }
    if (a.echeance) t.due = a.echeance; if (a.pour) t.assignee = a.pour; if (a.titre) t.title = a.titre; if (a.notes != null) t.notes = a.notes;
    return t;
  },
  payer_fournisseur(g, a) {
    const c = g.costs.find((x) => x.id === a.cout); if (!c) throw new Error('Coût introuvable');
    const m = a.montant != null && a.montant !== '' ? Number(a.montant) : restOf(g, c);
    if (!(m > 0)) throw new Error('Rien à payer sur cette ligne');
    const p = { id: nid('p'), costId: c.id, amount: r2(m), at: nowISO(), method: a.moyen || 'Virement', ref: a.ref || '', who: me().id };
    g.spays.push(p); return p;
  },
  paiement_participant(g, a) {
    const m = g.members.find((x) => x.id === a.participant && (!a.voyage || x.tripId === a.voyage)); if (!m) throw new Error('Participant introuvable');
    const amt = Number(a.montant); if (!(amt > 0)) throw new Error('Indiquez un montant');
    const p = { id: nid('gp'), memberId: m.id, tripId: m.tripId, amount: r2(amt), method: a.moyen || 'Virement', at: nowISO() };
    g.gpays.push(p); return p;
  },
  modifier_allotement(g, a) {
    const x = g.allotments.find((y) => y.id === a.allotement); if (!x) throw new Error('Allotement introuvable');
    if (a.chambres != null) x.rooms = Math.max(0, Number(a.chambres));
    if (a.utilisees != null) x.used = Math.max(0, Math.min(x.rooms, Number(a.utilisees)));
    return x;
  },
  noter_echange(g, a) {
    if (!a.titre) throw new Error("Donnez un titre à l'échange");
    const e = { id: nid('ev'), supplierId: a.fournisseur, contactId: a.contact || null, kind: a.type || 'note', at: a.date || T0(), who: me().id, title: a.titre, body: a.compte_rendu || '', rating: a.note ? Number(a.note) : null, photos: a.photos || [], nextDate: a.prochaine_date || null };
    g.events.unshift(e);
    if (e.nextDate) LOCAL.creer_tache(g, { titre: `${['visite', 'test'].includes(e.kind) ? 'Prochaine visite' : 'Relancer'} ${(g.suppliers.find((x) => x.id === e.supplierId) || {}).name || ''}`, notes: e.title, pour: me().id, echeance: e.nextDate, fournisseur: e.supplierId, kind: 'auto', key: `visite:${e.id}` });
    return e;
  },
  demander_reservation(g, a) {
    const t = A.trip(a.voyage); if (!t) throw new Error('Dossier introuvable');
    const sup = a.fournisseur ? supOf(g, a.fournisseur) : GC.supplierForHotel(g.suppliers, t.hotel, t.offerId);
    if (!sup) throw new Error(`Aucune fiche fournisseur pour « ${t.hotel} »`);
    const C = g.contacts.filter((c) => c.supplierId === sup.id), contact = C.find((c) => c.main && c.email) || C.find((c) => c.email) || C[0];
    const m = GC.bookingMail({ trip: t, client: A.client(t.clientId), sup, contact, requests: a.demandes, members: g.members.filter((x) => x.tripId === t.id), sender: { name: me().n } });
    const b = { id: nid('b'), tripId: t.id, supplierId: sup.id, contactId: contact ? contact.id : null, status: 'a_envoyer', lang: m.lang, emailTo: (contact && contact.email) || '', subject: m.subject, body: m.body, details: m.details, optionUntil: null, confRef: null, answer: null, sentAt: null, answeredAt: null, remindOn: null, who: me().id, createdAt: nowISO() };
    g.bookings.unshift(b); return { demande: b.id };
  },
  suivi_reservation(g, a) {
    const b = g.bookings.find((x) => x.id === a.demande); if (!b) throw new Error('Demande introuvable');
    const st = a.statut;
    if (st === 'option' && !a.option_jusqu_au) throw new Error("Indiquez la date limite de l'option");
    if (st === 'confirmee' && !a.numero_confirmation && !b.confRef) throw new Error("Indiquez le numéro de confirmation de l'hôtel");
    b.status = st;
    if (st === 'envoyee') { b.sentAt = b.sentAt || nowISO(); b.remindOn = a.relancer_le || iso(addDays(today(), 2)); }
    if (['option', 'confirmee', 'refusee'].includes(st)) { b.answeredAt = nowISO(); b.remindOn = null; }
    if (st === 'option') b.optionUntil = a.option_jusqu_au;
    if (st === 'confirmee') { b.confRef = a.numero_confirmation || b.confRef; g.costs.filter((c) => c.tripId === b.tripId && c.supplierId === b.supplierId && c.estimated).forEach((c) => { c.estimated = false; c.ref = c.ref || b.confRef; }); }
    if (a.reponse) b.answer = a.reponse;
    g.events.unshift({ id: nid('ev'), supplierId: b.supplierId, contactId: b.contactId, kind: 'email', at: T0(), who: me().id, title: `Réservation ${b.tripId} : ${GC.BSTATUS[st].toLowerCase()}${b.confRef && st === 'confirmee' ? ` (n° ${b.confRef})` : ''}`, body: a.reponse || '', rating: null, photos: [], nextDate: null });
    return b;
  },
  generer_rappels(g, a) {
    const D = GC.deadlines(g, A.st().trips, { days: a.jours || 30 }); let n = 0;
    D.forEach((d) => {
      if (g.tasks.some((t) => t.key === d.key || (t.kind === 'auto' && t.title === d.title))) return;
      const tr = d.tripId && A.trip(d.tripId);
      LOCAL.creer_tache(g, { titre: d.title, notes: d.detail || '', pour: (tr && tr.advisor) || me().id, echeance: d.date, voyage: d.tripId || null, fournisseur: d.supplierId || null, priorite: d.late || d.kind === 'release' ? 'haute' : 'normale', kind: 'auto', key: d.key });
      n++;
    });
    return { crees: n, echeances: D.length };
  },
};
async function run(name, args, ok, btn) {
  if (btn) btn.disabled = true;
  try {
    let res;
    if (isLive()) {
      const r = await fetch(`${API}/tool?key=${encodeURIComponent(liveKey())}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, arguments: args, who: me().id }) });
      let j = null; try { j = await r.json(); } catch (e) { j = null; }
      if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || `le serveur a répondu ${r.status}`);
      res = j.result;
      await loadLive();
    } else {
      res = LOCAL[name](demo(), args); saveDemo(); S.render();
    }
    toast(typeof ok === 'function' ? ok(res) : ok);
    return res || true;
  } catch (e) {
    toast(`Impossible : ${/failed to fetch|networkerror|load failed/i.test(String((e && e.message) || e)) ? "le serveur ne répond pas" : (e && e.message) || e}`, 'x');
    if (btn && btn.isConnected) btn.disabled = false;
    return null;
  }
}
const closeSheet = () => { $('#sheet').classList.remove('on'); if (!$('#dr').classList.contains('on')) $('#scrim').classList.remove('on'); };

/* ---------- briques d'affichage ---------- */
const sh = (lbl, title, body, foot, wide) => `<div class="${wide ? 'g-wide' : 'g-sh'}"><div class="sh-h"><div><span class="lbl">${lbl}</span><h3>${title}</h3></div><button type="button" class="btn g ib" data-close aria-label="Fermer">${ic('x', 's')}</button></div><div class="sh-b">${body}</div>${foot ? `<div class="sh-f">${foot}</div>` : ''}</div>`;
const empty = (i, t) => `<div class="empty">${ic(i)}${t}</div>`;
const bar = (v, max, tone = '') => `<span class="gbar ${tone}"><i style="width:${Math.max(0, Math.min(100, max ? (v / max) * 100 : 0))}%"></i></span>`;
const kpi = (icon, lbl, val, p, extra = '', dk = false) => `<div class="kpi ${dk ? 'dk' : ''}"><span class="kic">${ic(icon)}</span><span class="lbl">${lbl}</span>${val}<p>${p}</p>${extra}</div>`;
const tone = (taux) => (taux < 12 ? 'r' : taux < 20 ? 'w' : 'ok');
const loading = () => `<section class="card g-state"><span class="g-spin" aria-hidden="true"></span><div><b>Chargement…</b><p>Lecture des fournisseurs, coûts, groupes et tâches de l'agence.</p></div></section>`;
const failed = () => `<section class="card g-state err">${ic('galert')}<div><b>${L.err === 'nokey' ? 'La clé de la version réelle manque dans ce navigateur.' : 'Les données de gestion ne se chargent pas.'}</b><p>${L.err === 'nokey' ? "Ouvrez le lien <code>?live=…</code> de l'agence, ou revenez à la démonstration." : `Le serveur de l'agence n'a pas répondu correctement (${esc(L.err)}). Rien n'a été modifié.`}</p></div><button class="btn s" data-gretry>${ic('refresh', 's')}Réessayer</button></section>`;
const page = (fn) => () => {
  const g = G();
  if (!g) return L.state === 'error' ? failed() : loading();
  try { return `<div class="gpage">${isLive() && L.state === 'error' ? failed() : ''}${fn(g)}</div>`; } catch (e) { console.error('[gestion]', e); return `<section class="card g-state err">${ic('galert')}<div><b>Cette page n'a pas pu s'afficher.</b><p>${esc(e.message || e)}</p></div></section>`; }
};
const supOf = (g, id) => g.suppliers.find((s) => s.id === id);
const supName = (g, c) => (c.supplierId && supOf(g, c.supplierId) ? supOf(g, c.supplierId).name : c.label);
const tripLink = (id, txt) => { const t = A.trip(id); return t ? `<button type="button" class="glk" data-gtrip="${esc(id)}">${ic('trips', 's')}${esc(txt || `${tclient(t)} · ${id}`)}</button>` : `<span class="glk off">${esc(id)}</span>`; };

/* ======================================================================
   1. FOURNISSEURS
   ====================================================================== */
let supSel = null, supK = 'all', supQ = '';
const CONSIGNE = "Voici le contrat d'un de nos fournisseurs (PDF, mail ou page web joints). Enregistre ce contrat dans AGE Studio : crée ou mets à jour la fiche du fournisseur (coordonnées, contact, conditions de paiement), enregistre le contrat (saison, dates de validité, source, conditions d'annulation et de paiement, délai de release), les tarifs nets par prestation et par période avec le prix public, les allotements, et l'historique des prix si des tarifs changent. Marque l'ancien contrat comme remplacé. Ensuite, montre-moi les variations de prix et propose les nouveaux prix des offres du site liées à ce fournisseur, sans rien publier avant mon accord.";
const relOf = (a) => GC.iso(GC.addDays(GC.parse(a.from), -(a.releaseDays || 0)));
function supInfo(g, s) {
  const K = g.contracts.filter((k) => k.supplierId === s.id);
  const act = K.filter((k) => k.status === 'actif').sort((a, b) => (a.to < b.to ? 1 : -1))[0] || null;
  const actIds = new Set(K.filter((k) => k.status === 'actif').map((k) => k.id));
  const R = g.rates.filter((r) => r.supplierId === s.id && (!r.contractId || actIds.has(r.contractId) || !K.length));
  const rels = g.allotments.filter((a) => a.supplierId === s.id && a.used < a.rooms).map((a) => ({ a, d: relOf(a) })).filter((x) => x.d >= T0()).sort((a, b) => (a.d < b.d ? -1 : 1));
  const due = g.costs.filter((c) => c.supplierId === s.id).reduce((t, c) => t + Math.max(0, restOf(g, c)), 0);
  const exp = act && act.to ? daysTo(act.to) : null;
  return { K, act, R, rel: rels[0] || null, due, exp };
}
function supAlerts(g, s, I) {
  const P = [];
  if (!I.act) P.push(`<span class="pill r">Aucun contrat actif</span>`);
  else if (I.exp != null && I.exp < 0) P.push(`<span class="pill r">Contrat expiré</span>`);
  else if (I.exp != null && I.exp <= 60) P.push(`<span class="pill w">Contrat : fin ${when(I.act.to)}</span>`);
  if (I.rel && daysTo(I.rel.d) <= 21) P.push(`<span class="pill w">Release ${when(I.rel.d)}</span>`);
  const late = g.costs.some((c) => c.supplierId === s.id && c.due && c.due < T0() && restOf(g, c) > 0.5);
  if (late) P.push(`<span class="pill r">Paiement en retard</span>`);
  else if (I.due > 0.5) P.push(`<span class="pill n">${eur(I.due)} à payer</span>`);
  return P.join('');
}
const supCard = (g, s) => {
  const I = supInfo(g, s);
  return `<button class="gsc" data-gsup="${esc(s.id)}"><div class="gs-top"><span class="gs-ic k-${esc(s.kind)}">${ic(KIC[s.kind] || 'more')}</span><div><span class="gs-k">${esc(GC.KINDS[s.kind] || 'Fournisseur')}${s.stars ? ` · ${s.stars} étoiles` : ''}</span><h4>${esc(s.name)}</h4><p>${esc(s.place || dname(s.dest))}</p></div></div>
  <dl class="gs-st"><div><dt>Tarifs</dt><dd>${I.R.length}</dd></div><div><dt>Contrat</dt><dd>${I.act ? `${esc(I.act.season)}<small>jusqu'au ${fd(I.act.to)}</small>` : '<span class="mute">—</span>'}</dd></div><div><dt>Release</dt><dd>${I.rel ? `${fds(I.rel.d)}<small>${when(I.rel.d)}</small>` : '<span class="mute">—</span>'}</dd></div></dl>
  <div class="gs-al">${supAlerts(g, s, I) || '<span class="pill ok">À jour</span>'}</div></button>`;
};
const dropCard = () => `<section class="gdrop"><span class="gdrop-ic">${ic('upload')}</span><div class="gdrop-t"><span class="lbl">Déposer un contrat</span><h3>Un nouveau contrat fournisseur ?</h3><p>Glissez le PDF ou le mail du fournisseur dans Claude et dites <b>« enregistre ce contrat »</b>. Claude crée ou met à jour la fiche, les tarifs nets, les allotements et l'historique des prix, et propose les nouveaux prix des offres.</p></div>
  <div class="gdrop-a"><ol class="gdrop-s"><li>Joignez le PDF, le mail ou le lien</li><li>Dites « enregistre ce contrat »</li><li>Vérifiez la fiche ici</li></ol><button class="btn" data-copy="${esc(CONSIGNE)}" data-copymsg="Consigne copiée : collez-la dans Claude avec le contrat">${ic('copy', 's')}Copier la consigne pour Claude</button></div></section>`;

function supList(g) {
  const n = GC.norm(supQ), C = { all: g.suppliers.length };
  g.suppliers.forEach((s) => (C[s.kind] = (C[s.kind] || 0) + 1));
  const Ls = g.suppliers.filter((s) => (supK === 'all' || s.kind === supK) && (!n || GC.norm(`${s.name} ${s.place} ${dname(s.dest)} ${s.country} ${(s.contact || {}).name || ''}`).includes(n)))
    .sort((a, b) => (a.kind === b.kind ? (a.name < b.name ? -1 : 1) : a.kind === 'hotel' ? -1 : b.kind === 'hotel' ? 1 : a.kind < b.kind ? -1 : 1));
  const kinds = [['all', 'Tous'], ...Object.entries(GC.KINDS).filter(([k]) => C[k])];
  return `${dropCard()}
  <div class="bar"><div class="chips">${kinds.map(([k, l]) => `<button class="chip" data-gsk="${k}" aria-pressed="${supK === k}">${esc(l)} <span class="cn">${C[k] || 0}</span></button>`).join('')}</div><span class="sp"></span><label class="srch">${ic('search', 's')}<input id="gsq" data-k="gsq" placeholder="Rechercher un fournisseur" value="${esc(supQ)}" aria-label="Rechercher un fournisseur"></label></div>
  <div class="gsl">${Ls.map((s) => supCard(g, s)).join('') || `<div class="card" style="grid-column:1/-1">${empty('gsup', 'Aucun fournisseur ne correspond.')}</div>`}</div>`;
}

/* historique des prix : un petit graphique en escalier par prestation */
function stepSVG(pts) {
  const W = 320, H = 92, px = 10, pr = 46;
  const t0 = pts[0].t, t1 = Math.max(Date.now(), pts[pts.length - 1].t), span = Math.max(1, t1 - t0);
  const vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), rg = Math.max(1, hi - lo);
  const X = (t) => px + ((t - t0) / span) * (W - px - pr), Y = (v) => H - 20 - ((v - lo) / rg) * (H - 44);
  let d = `M${X(pts[0].t).toFixed(1)} ${Y(pts[0].v).toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) d += ` H${X(pts[i].t).toFixed(1)} V${Y(pts[i].v).toFixed(1)}`;
  d += ` H${X(t1).toFixed(1)}`;
  const last = pts[pts.length - 1];
  return `<svg class="gstep" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du tarif net"><line x1="${px}" x2="${W - pr}" y1="${H - 8}" y2="${H - 8}" stroke="#e3e8f0"/>
   <path d="${d}" fill="none" stroke="#1652a8" stroke-width="2" stroke-linejoin="round"/>
   ${pts.map((p, i) => `<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="3" fill="${i === pts.length - 1 ? '#042662' : '#fff'}" stroke="#1652a8" stroke-width="1.5"/>${i < pts.length - 1 ? `<text x="${X(p.t).toFixed(1)}" y="${(Y(p.v) - 8).toFixed(1)}" text-anchor="${i === 0 ? 'start' : 'middle'}" font-size="10.5" fill="#5d6b88" font-family="Lato,Arial">${nf(p.v)}</text>` : ''}<text x="${X(p.t).toFixed(1)}" y="${H - 0}" text-anchor="${i === 0 ? 'start' : 'middle'}" font-size="9.5" fill="#8a96ae" font-family="Lato,Arial">${new Date(p.t).getFullYear()}</text>`).join('')}
   <text x="${W - pr + 6}" y="${(Y(last.v) + 4).toFixed(1)}" font-size="13" font-weight="700" fill="#042662" font-family="Lato,Arial">${nf(last.v)} €</text></svg>`;
}
function historyHTML(g, s) {
  const H = g.history.filter((h) => h.supplierId === s.id), grp = {};
  H.forEach((h) => { const k = `${h.product}|${h.period || ''}`; (grp[k] = grp[k] || []).push(h); });
  const keys = Object.keys(grp);
  if (!keys.length) return empty('trend', "Pas encore d'historique : il se remplit à chaque nouveau contrat enregistré.");
  return `<div class="ghist">${keys.map((k) => {
    const L2 = grp[k].sort((a, b) => (a.at < b.at ? -1 : 1)), pts = [];
    L2.forEach((h, i) => { const t = new Date(h.at).getTime(); if (i === 0 && h.oldNet != null) pts.push({ t: t - 365 * 864e5, v: Number(h.oldNet) }); pts.push({ t, v: Number(h.newNet) }); });
    const ch = L2.filter((h) => h.oldNet != null);
    const [prod, per] = k.split('|');
    return `<div class="gh"><div class="gh-h"><b>${esc(prod)}</b>${per ? `<span>${esc(per)}</span>` : ''}</div>${pts.length > 1 ? stepSVG(pts) : ''}
     <ul class="gh-v">${ch.map((h) => { const v = h.oldNet ? ((h.newNet - h.oldNet) / h.oldNet) * 100 : 0; return `<li><span>${new Date(h.at).getFullYear()}</span><span>${nf(h.oldNet)} → <b>${nf(h.newNet)} €</b></span><span class="pill ${v > 0 ? 'w' : 'ok'} n">${v > 0 ? '+' : ''}${pc(v)}</span></li>`; }).join('') || `<li><span>${new Date(L2[0].at).getFullYear()}</span><span>Premier tarif : <b>${nf(L2[0].newNet)} €</b></span><span></span></li>`}</ul></div>`;
  }).join('')}</div>`;
}
function offersHTML(g, s) {
  const O = A.st().offers.filter((o) => { const x = GC.supplierForHotel(g.suppliers, o.name, o.id); return x && x.id === s.id; });
  if (!O.length) return empty('offers', "Aucune offre du site n'est liée à ce fournisseur.");
  return O.map((o) => {
    const r = GC.suggestOfferPrice(o, g), P = r ? r.periodes || [r] : [];
    return `<div class="gof"><div class="gof-h"><div><b>${esc(o.name)}</b><span>${o.nights} nuits · ${esc(o.golf || '')} · ${o.published ? 'en ligne' : 'brouillon'}</span></div><div class="r"><small>Prix actuel</small>${money(o.price)}</div></div>
     ${P.length ? `<table class="gtb sm"><thead><tr><th>Période</th><th class="r">Coût par golfeur</th><th class="r">Prix suggéré</th><th class="r">Écart</th></tr></thead><tbody>${P.map((p) => `<tr><td data-l="Période" class="w">${p.du ? `${fds(p.du)} → ${p.au ? fds(p.au) : '…'}` : 'Prochains départs'}<span class="sub">${esc(p.tarif || '')}${p.net ? `, net ${nf(p.net)} €` : ''}</span></td><td class="r" data-l="Coût / golfeur">${eur(p.cout_par_golfeur)}</td><td class="r" data-l="Suggéré"><b>${eur(p.prix_suggere)}</b></td><td class="r" data-l="Écart">${p.ecart == null ? '—' : `<span class="pill ${p.ecart > 3 ? 'w' : p.ecart < -3 ? 'b' : 'ok'} n">${p.ecart > 0 ? '+' : ''}${pc(p.ecart)}</span>`}</td></tr>`).join('')}</tbody></table>
     <p class="gof-n">Marge cible ${Math.round((r.marge_cible ?? 0.25) * 100)} %, chambre double, prix arrondi à 5 €. ${P.some((p) => p.ecart > 3) ? "Le prix affiché sur le site est sous le prix conseillé." : ''}</p>` : `<p class="gof-n">Pas de tarif en vigueur pour calculer un prix conseillé.</p>`}</div>`;
  }).join('');
}
function supDetail(g, s) {
  const I = supInfo(g, s), c = s.contact || {};
  const K = I.K.slice().sort((a, b) => (a.status === b.status ? (a.from < b.from ? 1 : -1) : a.status === 'actif' ? -1 : 1));
  const KN = Object.fromEntries(I.K.map((k) => [k.id, k]));
  const R = I.R.slice().sort((a, b) => (a.product === b.product ? (a.from < b.from ? -1 : 1) : a.product < b.product ? -1 : 1));
  const AL = g.allotments.filter((a) => a.supplierId === s.id).sort((a, b) => (a.from < b.from ? -1 : 1));
  const CS = g.costs.filter((x) => x.supplierId === s.id), trips = [...new Set(CS.map((x) => x.tripId))];
  const due = CS.map((x) => ({ c: x, r: restOf(g, x) })).filter((x) => x.r > 0.5).sort((a, b) => ((a.c.due || '9') < (b.c.due || '9') ? -1 : 1));
  const SRC = { pdf: ['PDF', 'file'], email: ['Email', 'mail'], web: ['Web', 'globe'] };
  return `<section class="gs-hero card"><div class="gs-top"><span class="gs-ic lg k-${esc(s.kind)}">${ic(KIC[s.kind] || 'more')}</span><div><span class="gs-k">${esc(GC.KINDS[s.kind] || 'Fournisseur')}${s.stars ? ` · ${s.stars} étoiles` : ''} · ${esc(dname(s.dest))}</span><h2>${esc(s.name)}</h2><p>${esc([s.place, s.country].filter(Boolean).join(', '))}</p></div><div class="gs-al">${supAlerts(g, s, I)}</div></div>
   <div class="gs-cols"><div><span class="lbl m">Contact</span><b>${esc(c.name || '—')}</b>${c.role ? `<span>${esc(c.role)}</span>` : ''}<span class="gs-lk">${c.email ? `<a href="mailto:${esc(c.email)}">${ic('mail', 's')}${esc(c.email)}</a>` : ''}${c.phone ? `<a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${ic('phone', 's')}${esc(c.phone)}</a>` : ''}${s.website ? `<a href="${esc(s.website)}" target="_blank" rel="noopener">${ic('ext', 's')}Site web</a>` : ''}</span></div>
   <div><span class="lbl m">Conditions de paiement</span><p>${esc(s.terms || '—')}</p></div><div><span class="lbl m">Notes</span><p>${esc(s.notes || '—')}</p></div></div></section>

  ${crmHTML(g, s)}

  <section class="card"><div class="card-h"><div><span class="lbl">Contrat ${I.act ? 'en vigueur' : ''}</span><h3>Tarifs nets</h3></div><span class="mute">${plural(R.length, 'tarif')}</span></div>
   ${R.length ? `<div class="gsc-x"><table class="gtb"><thead><tr><th>Prestation</th><th>Unité</th><th>Période</th><th class="r">Net</th><th class="r">Prix public</th><th class="r">Marge brute possible</th></tr></thead><tbody>${R.map((r) => { const mg = r.rack ? r.rack - r.net : null; return `<tr><td class="w" data-l="Prestation"><b>${esc(r.product)}</b><span class="sub">${esc([r.board, r.minNights ? `${r.minNights} nuits minimum` : ''].filter(Boolean).join(' · '))}</span></td><td data-l="Unité">${esc(GC.UNITS[r.unit] || r.unit)}</td><td data-l="Période">${fds(r.from)} → ${fds(r.to)}</td><td class="r" data-l="Net"><b>${eur(r.net)}</b></td><td class="r" data-l="Prix public">${r.rack ? eur(r.rack) : '—'}</td><td class="r" data-l="Marge possible">${mg != null ? `${eur(mg)} <span class="mute">(${pc((mg / r.rack) * 100)})</span>` : '—'}</td></tr>`; }).join('')}</tbody></table></div>` : empty('euro', 'Aucun tarif dans le contrat en vigueur.')}</section>

  <div class="gg2 eq">
   <section class="card"><div class="card-h"><div><span class="lbl">Contrats</span><h3>Saisons</h3></div></div>
    ${K.map((k) => { const src = SRC[k.source] || ['Autre', 'file']; return `<div class="gk ${k.status === 'actif' ? '' : 'old'}"><span class="gk-ic">${ic(src[1])}</span><div><b>${esc(k.season)}</b><span>Du ${fd(k.from)} au ${fd(k.to)}</span><span class="gk-s">${esc(src[0])} · ${esc(k.sourceRef || '')}</span>${k.cancellation && k.status === 'actif' ? `<span class="gk-s">Annulation : ${esc(k.cancellation)}</span>` : ''}</div><span class="pill ${k.status === 'actif' ? (k.to && daysTo(k.to) <= 60 ? 'w' : 'ok') : 'n'}">${k.status === 'actif' ? (k.to && daysTo(k.to) < 0 ? 'Expiré' : 'Actif') : 'Remplacé'}</span></div>`; }).join('') || empty('contract', 'Aucun contrat enregistré.')}</section>
   <section class="card"><div class="card-h"><div><span class="lbl">Allotements</span><h3>Chambres bloquées</h3></div></div>
    ${AL.map((a) => { const rel = relOf(a), dr = daysTo(rel), warn = a.used < a.rooms && dr >= 0 && dr <= 21; return `<div class="ga"><div class="ga-h"><div><b>${esc(a.product)}</b><span>Du ${fds(a.from)} au ${fd(a.to)}</span></div><div class="ga-n"><button class="btn g ib xs" data-gal="${esc(a.id)}" data-d="-1" aria-label="Une chambre utilisée de moins" ${a.used <= 0 ? 'disabled' : ''}>${ic('minus', 's')}</button><b>${a.used}<small>/${a.rooms}</small></b><button class="btn g ib xs" data-gal="${esc(a.id)}" data-d="1" aria-label="Une chambre utilisée de plus" ${a.used >= a.rooms ? 'disabled' : ''}>${ic('plus', 's')}</button></div></div>${bar(a.used, a.rooms, a.used >= a.rooms ? 'ok' : '')}<p class="ga-r ${warn ? 'w' : dr < 0 ? 'past' : ''}">${ic(warn ? 'galert' : 'clock', 's')}Release le ${fd(rel)} (${a.releaseDays} j avant l'arrivée), ${dr < 0 ? 'passée' : when(rel)}${a.used >= a.rooms ? ' · complet' : ` · ${plural(a.rooms - a.used, 'chambre')} à confirmer ou rendre`}</p></div>`; }).join('') || empty('cal', 'Aucun allotement.')}</section>
  </div>

  <div class="gg2 eq">
   <section class="card"><div class="card-h"><div><span class="lbl">Historique</span><h3>Évolution des prix nets</h3></div></div>${historyHTML(g, s)}</section>
   <section class="card"><div class="card-h"><div><span class="lbl">Site</span><h3>Offres liées</h3></div></div>${offersHTML(g, s)}</section>
  </div>

  <div class="gg2 eq">
   <section class="card"><div class="card-h"><div><span class="lbl">Dossiers</span><h3>Voyages avec ${esc(s.name)}</h3></div><span class="mute">${plural(trips.length, 'dossier')}</span></div>
    ${trips.map((id) => { const t = A.trip(id), C2 = CS.filter((x) => x.tripId === id), tot = C2.reduce((a, x) => a + GC.costEur(x), 0); return `<div class="task"><span class="ti">${ic('trips')}</span><div><b>${esc(t ? tclient(t) : id)}</b><span>${esc(id)}${t ? ` · départ ${fd(t.start)} · ${esc(A.SL[t.status] || '')}` : ''}</span></div><span class="gamt">${eur(tot)}</span>${t ? `<button class="btn g s" data-gtrip="${esc(id)}">Ouvrir</button>` : ''}</div>`; }).join('') || empty('trips', "Aucun dossier n'utilise encore ce fournisseur.")}</section>
   <section class="card"><div class="card-h"><div><span class="lbl">Paiements</span><h3>À payer</h3></div>${due.length ? money(due.reduce((a, x) => a + x.r, 0)) : ''}</div>
    ${due.map((x) => payRow(g, x.c, x.r, true)).join('') || empty('check', 'Rien à payer à ce fournisseur.')}</section>
  </div>`;
}
/* CRM fournisseur : les personnes à joindre et le fil des échanges, visites et tests */
const EVK = { appel: ['Appel', 'phone'], email: ['Email', 'mail'], rdv: ['Rendez-vous', 'clock'], visite: ['Visite', 'pin'], test: ['Séjour test', 'star'], salon: ['Salon', 'team'], note: ['Note', 'pen'] };
const stars = (n) => (n ? `<span class="gstars" aria-label="${n} sur 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>` : '');
const phImg = (p) => (/^(https?:|data:)/.test(p) ? p : `img/${p}.webp`);
function crmHTML(g, s) {
  const C = g.contacts.filter((c) => c.supplierId === s.id).sort((a, b) => (a.main === b.main ? a.pos - b.pos : a.main ? -1 : 1));
  const E = g.events.filter((e) => e.supplierId === s.id).sort((a, b) => (a.at < b.at ? 1 : -1));
  const nxt = E.find((e) => e.nextDate && e.nextDate >= T0());
  return `<div class="gg2 eq">
   <section class="card"><div class="card-h"><div><span class="lbl">CRM fournisseur</span><h3>Qui appeler</h3></div><span class="mute">${plural(C.length, 'contact')}</span></div>
    ${C.map((c) => `<div class="gct"><span class="gct-av">${esc((c.name || '?').split(' ').map((x) => x[0]).slice(0, 2).join(''))}</span><div><b>${esc(c.name)}${c.main ? ' <span class="pill ok">Principal</span>' : ''}</b><span>${esc(c.role || '')}</span>${c.notes ? `<span class="gct-n">${esc(c.notes)}</span>` : ''}</div><div class="gct-l">${c.phone ? `<a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${ic('phone', 's')}${esc(c.phone)}</a>` : ''}${c.mobile ? `<a href="tel:${esc(c.mobile.replace(/\s/g, ''))}">${ic('phone', 's')}${esc(c.mobile)}</a>` : ''}${c.email ? `<a href="mailto:${esc(c.email)}">${ic('mail', 's')}${esc(c.email)}</a>` : ''}</div></div>`).join('') || empty('clients', 'Aucun contact : demandez à Claude « ajoute le directeur de cet hôtel ».')}
   </section>
   <section class="card"><div class="card-h"><div><span class="lbl">Échanges, visites et tests</span><h3>Le fil</h3></div><button class="btn s" data-gev="${esc(s.id)}">${ic('plus', 's')}Noter</button></div>
    ${nxt ? `<p class="gev-next">${ic('clock', 's')}Prochaine ${nxt.kind === 'visite' || nxt.kind === 'test' ? 'visite' : 'relance'} : <b>${fd(nxt.nextDate)}</b> (${when(nxt.nextDate)})</p>` : ''}
    <ol class="gev">${E.slice(0, 8).map((e) => { const k = EVK[e.kind] || EVK.note, m = e.who && member(e.who), c = e.contactId && C.find((x) => x.id === e.contactId); return `<li><span class="gev-ic">${ic(k[1], 's')}</span><div><div class="gev-h"><b>${esc(e.title)}</b>${stars(e.rating)}</div><span class="gev-m">${esc(k[0])} · ${fd(e.at)}${m ? ` · ${esc(m.n)}` : ''}${c ? ` · avec ${esc(c.name)}` : ''}</span>${e.body ? `<p>${esc(e.body)}</p>` : ''}${(e.photos || []).length ? `<div class="gev-ph">${e.photos.slice(0, 4).map((p) => `<img src="${esc(phImg(p))}" alt="" loading="lazy">`).join('')}</div>` : ''}</div></li>`; }).join('') || `<li class="none">${empty('pen', 'Rien de noté pour l\'instant.')}</li>`}</ol>
   </section></div>`;
}
function evSheet(g, sid) {
  const s = supOf(g, sid); if (!s) return;
  const C = g.contacts.filter((c) => c.supplierId === sid);
  sheet(`<form id="gf-ev" data-sup="${esc(sid)}">${sh('CRM fournisseur', `Noter un échange <em>avec ${esc(s.name)}</em>`, `<div class="frm">
   <label class="f"><span>Type</span><select class="inp" name="ty">${Object.entries(EVK).map(([k, v]) => `<option value="${k}" ${k === 'visite' ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
   <label class="f"><span>Date</span><input class="inp" type="date" name="dt" value="${T0()}"></label>
   <label class="f full"><span>Titre</span><input class="inp" name="ti" placeholder="Visite d'inspection, appel avec le directeur…" required></label>
   <label class="f full"><span>Compte rendu</span><textarea class="inp" name="cr" rows="4" placeholder="Ce qui a été vu ou dit"></textarea></label>
   <label class="f"><span>Note (visite, test)</span><select class="inp" name="no"><option value="">—</option>${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select></label>
   <label class="f"><span>Avec</span><select class="inp" name="co"><option value="">—</option>${C.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
   <label class="f"><span>Prochaine visite ou relance</span><input class="inp" type="date" name="nx"></label></div>`,
   `<button type="button" class="btn g" data-close>Annuler</button><button class="btn" type="submit">${ic('check', 's')}Enregistrer</button>`)}</form>`);
}
/* une ligne « à payer » */
function payRow(g, c, r, noSup) {
  const t = A.trip(c.tripId), late = c.due && c.due < T0();
  return `<div class="task gpr"><span class="ti ${late ? 'r' : c.due && daysTo(c.due) <= 7 ? 'w' : ''}">${ic(late ? 'galert' : 'gbill')}</span><div><b>${esc(noSup ? c.label : supName(g, c))}</b><span>${noSup ? '' : `${esc(c.label)} · `}${t ? `${esc(tclient(t))}, ` : ''}${esc(c.tripId)}${c.due ? ` · échéance ${fd(c.due)} (${when(c.due)})` : ''}${c.estimated ? ' · montant estimé' : ''}</span></div><span class="gamt">${eur(r)}${r < Number(c.amount) - 0.5 ? `<small>sur ${eur(c.amount)}</small>` : ''}</span><button class="btn s" data-gpay="${esc(c.id)}">Payer</button></div>`;
}
function paySheet(g, id) {
  const c = g.costs.find((x) => x.id === id); if (!c) return;
  const r = restOf(g, c), t = A.trip(c.tripId), paid = GC.costPaid(c, g.spays);
  sheet(`<form id="gf-pay" data-cost="${esc(c.id)}">${sh('Paiement fournisseur', `Payer ${esc(supName(g, c))}`,
    `<div class="gsum"><div><span>Prestation</span><b>${esc(c.label)}</b></div><div><span>Dossier</span><b>${esc(t ? tclient(t) : '')} · ${esc(c.tripId)}</b></div><div><span>Montant</span><b>${eur(c.amount)}</b></div><div><span>Déjà payé</span><b>${eur(paid)}</b></div><div><span>Reste dû</span><b>${eur(r)}</b></div><div><span>Échéance</span><b>${c.due ? fd(c.due) : '—'}</b></div></div>
     <div class="gfm"><label class="field"><span>Montant payé (€)</span><input class="inp n" name="m" type="number" step="0.01" min="0.01" value="${r}" required></label><label class="field"><span>Moyen</span><select class="inp" name="w">${['Virement', 'Carte', 'Prélèvement', 'Chèque'].map((x) => `<option>${x}</option>`).join('')}</select></label><label class="field full"><span>Référence (facultatif)</span><input class="inp" name="ref" placeholder="N° de facture, libellé du virement" value="${esc(c.ref || '')}"></label></div>
     <p class="note">${ic('lock', 's')}<span>${isLive() ? "Le paiement est enregistré dans la base de l'agence : le Studio et Claude le voient aussitôt." : "Démonstration : le paiement est seulement noté, aucun virement n'est émis."}</span></p>`,
    `<button type="button" class="btn g" data-close>Annuler</button><button class="btn">${ic('check', 's')}Enregistrer le paiement</button>`)}</form>`);
}

/* ======================================================================
   2. MARGES
   ====================================================================== */
function tripMargin(g, t) {
  const C = g.costs.filter((c) => c.tripId === t.id);
  let couts, est = false, lines;
  if (C.length) {
    couts = C.reduce((s, c) => s + GC.costEur(c), 0); est = C.some((c) => c.estimated) ? 'part' : false;
    lines = C.map((c) => ({ c, label: c.label, sup: supName(g, c), amount: GC.costEur(c), paid: GC.costPaid(c, g.spays), rest: restOf(g, c), due: c.due, estimated: c.estimated }));
  } else {
    const E = GC.estimateCosts(t, t.invoiceLines && t.invoiceLines.length ? t.invoiceLines : A.quote(t).lines, g, A.DEST);
    couts = E.reduce((s, x) => s + x.amount, 0); est = 'full';
    lines = E.map((x) => ({ label: x.label, sup: x.supplierId ? (supOf(g, x.supplierId) || {}).name : '', amount: x.amount, detail: x.detail, estimated: true }));
  }
  return { t, m: GC.marge(Number(t.total), couts, t.dest), est, lines };
}
const marginRows = (g) => A.st().trips.filter((t) => SIGNED.includes(t.status)).sort((a, b) => (a.start < b.start ? -1 : 1)).map((t) => tripMargin(g, t));
/* ---------- briques visuelles partagées (refonte 16/12) ---------- */
const offersOf = () => (A.st().offers || []);
function supImg(s) {
  if (!s) return '';
  const O = offersOf(), n = GC.norm(s.name);
  const o = O.find((x) => (s.offerIds || []).includes(x.id)) || O.find((x) => GC.norm(x.name) === n);
  return o && o.img ? A.img(o.img) : '';
}
const thumb = (src, icon, cls = '') => `<span class="gx-th ${cls}">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ic(icon || 'gsup')}</span>`;
const tripImg = (t) => (t && t.img ? A.img(t.img) : '');
const nights = (t) => t && t.nights ? `${t.nights} nuit${t.nights > 1 ? 's' : ''}` : '';
const dRange = (a, n) => { if (!a) return ''; const e = iso(addDays(pd(a), n || 0)); return `${fds(a)} → ${fds(e)}`; };
const dateTile = (s, toneC = '') => { if (!s) return `<span class="gx-dt ${toneC}"><b>—</b><small>sans date</small></span>`; const d = pd(s); return `<span class="gx-dt ${toneC}"><b>${d.getDate()}</b><small>${MO[d.getMonth()]}</small></span>`; };
const pct1 = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
/* la couleur reste dans le bleu de la marque ; le rouge ne sert qu'aux alertes réelles */
const low12 = (taux) => (taux < 12 ? 'r' : '');
const fact = (lbl, val, sub, cls = '') => `<div class="gx-f ${cls}"><span>${lbl}</span><b>${val}</b><small>${sub}</small></div>`;

/* ======================================================================
   2. MARGES (refonte)
   ====================================================================== */
function margins(g) {
  const R = marginRows(g), v = R.reduce((a, x) => a + x.m.vente, 0), c = R.reduce((a, x) => a + x.m.couts, 0), b = R.reduce((a, x) => a + x.m.brute, 0), tva = R.reduce((a, x) => a + x.m.tva, 0);
  const low = R.filter((x) => x.m.taux < 12), nEst = R.filter((x) => x.est).length, taux = v ? (b / v) * 100 : 0;
  const horsUE = R.filter((x) => x.m.zone !== 'UE').reduce((a, x) => a + x.m.vente, 0);
  const w = (n) => (v ? Math.max(0, (n / v) * 100) : 0);
  const byD = {}; R.forEach((x) => { const k = x.t.dest; (byD[k] = byD[k] || { v: 0, b: 0, n: 0 }); byD[k].v += x.m.vente; byD[k].b += x.m.brute; byD[k].n++; });
  const D = Object.entries(byD).sort((a, z) => z[1].b - a[1].b);
  const GMAX = 40, OBJ = 20, gw = (x) => Math.max(0, Math.min(100, (x / GMAX) * 100));
  return `<section class="card gx-top">
   <div class="gx-top-m"><span class="lbl">Marge brute des voyages signés</span>${money(b, 'xl')}
    <p>sur <b>${eur(v)}</b> de ventes TTC · ${plural(R.length, 'dossier')}</p>
    <div class="gx-stack" role="img" aria-label="Répartition des ventes"><i class="c" style="width:${w(c)}%"></i><i class="m" style="width:${w(b - tva)}%"></i><i class="t" style="width:${w(tva)}%"></i></div>
    <div class="gx-leg"><span><i class="c"></i>Coûts fournisseurs <b>${eur(c)}</b></span><span><i class="m"></i>Marge nette de TVA <b>${eur(b - tva)}</b></span><span><i class="t"></i>TVA sur la marge <b>${eur(tva)}</b></span></div></div>
   <div class="gx-top-s"><span class="lbl">Taux de marge moyen</span><b class="gx-rate">${pct1(taux)}<small>%</small></b>
    <p>${taux >= OBJ ? `${pct1(taux - OBJ)} point${taux - OBJ >= 2 ? 's' : ''} au-dessus de l'objectif` : `${pct1(OBJ - taux)} point${OBJ - taux >= 2 ? 's' : ''} sous l'objectif`}</p>
    <div class="gx-gauge" role="img" aria-label="Taux moyen ${pct1(taux)} %, objectif ${OBJ} %"><i style="width:${gw(taux)}%"></i><em style="left:${gw(OBJ)}%"></em></div>
    <div class="gx-gauge-l"><span>0</span><span style="left:${gw(OBJ)}%">Objectif ${OBJ} %</span><span>${GMAX} %</span></div></div>
   <div class="gx-facts">
    ${fact('Ventes TTC', eur(v), plural(R.length, 'dossier signé', 'dossiers signés'))}
    ${fact('Coûts fournisseurs', eur(c), nEst ? `${plural(nEst, 'dossier')} en partie estimé${nEst > 1 ? 's' : ''}` : 'Tous saisis')}
    ${fact('TVA à reverser', eur(tva), "Voyages dans l'UE, 20/120 de la marge")}
    ${fact('Hors UE, exonéré', eur(horsUE), 'de ventes sans TVA sur la marge')}
   </div>
  </section>
  ${low.length ? `<div class="gx-alert"><i aria-hidden="true"></i><div><b>${plural(low.length, 'dossier')} sous 12 % de marge</b><span>${low.map((x) => `${esc(tclient(x.t))} (${pc(x.m.taux)})`).join(', ')}. Vérifiez les coûts saisis ou le prix de vente.</span></div>${low.length === 1 ? `<button type="button" class="btn g s" data-gmt="${esc(low[0].t.id)}">Voir le dossier</button>` : ''}</div>` : ''}
  <div class="gx-2">
   <section class="card gx-list"><div class="card-h"><div><span class="lbl">Par dossier</span><h3>Marge de chaque voyage</h3></div><span class="mute sm">Touchez un dossier pour le détail des coûts</span></div>
    ${R.length ? `<div class="gx-t" role="table"><div class="gx-tr gx-thd" role="row"><span>Dossier</span><span class="c-n c-v">Vente</span><span class="c-n c-c">Coûts</span><span class="c-n">Marge</span><span class="c-n c-x">Taux</span></div>
    ${R.map((x) => { const tn = low12(x.m.taux); return `<button type="button" class="gx-tr" role="row" data-gmt="${esc(x.t.id)}">
     <span class="gx-who">${thumb(tripImg(x.t), 'trips', 'sm')}<span class="gx-main"><b>${esc(tclient(x.t))}</b><span>${esc(x.t.hotel)} · ${esc(x.t.id)}</span><small>Départ ${fds(x.t.start)} · ${esc(A.SL[x.t.status] || '')}${x.est ? ` · ${x.est === 'full' ? 'coûts estimés' : 'coûts en partie estimés'}` : ''}</small></span></span>
     <span class="c-n c-v">${eur(x.m.vente)}</span><span class="c-n c-c">${eur(x.m.couts)}</span>
     <span class="c-n c-m"><b>${eur(x.m.brute)}</b><small>${x.m.tva ? `TVA ${eur(x.m.tva)}` : 'TVA exonérée'}</small></span>
     <span class="c-n c-x ${tn}"><b>${pc(x.m.taux)}</b><span class="gx-bar sm"><i class="${tn}" style="width:${gw(x.m.taux)}%"></i></span></span></button>`; }).join('')}</div>` : empty('gpct', "Aucun dossier signé pour l'instant.")}
    <p class="g-foot">${ic('clock', 's')}Sans coût saisi, la marge est estimée d'après les tarifs nets des contrats, à défaut à 80 % du prix de vente. Elle se confirme quand la facture du fournisseur est enregistrée.</p></section>
   <div class="gcol">
    <section class="card"><div class="card-h"><div><span class="lbl">Par destination</span><h3>Où l'agence gagne</h3></div></div>
     ${D.map(([k, o]) => { const tx = o.v ? (o.b / o.v) * 100 : 0, tn = low12(tx); return `<div class="gx-dest"><div class="gx-dest-h"><b>${esc(dname(k))}</b><span>${eur(o.b)}<em class="${tn}">${pc(tx)}</em></span></div><span class="gx-bar"><i class="${tn}" style="width:${gw(tx)}%"></i></span><small>${plural(o.n, 'dossier')} · ${eur(o.v)} de ventes</small></div>`; }).join('') || empty('pin', 'Aucune destination.')}</section>
    <section class="card gx-note"><span class="lbl">TVA sur la marge</span><p>Pour les voyages dans l'Union européenne, l'agence reverse 20/120 de sa marge TTC. Hors UE (Maurice, Maroc, Égypte, Canaries…) la marge est exonérée. Le détail par période est dans Comptabilité.</p><button class="btn g s" data-ggo="compta">${ic('gcalc', 's')}Ouvrir la comptabilité</button></section>
   </div>
  </div>`;
}

/* ======================================================================
   3. PAIEMENTS FOURNISSEURS (refonte)
   ====================================================================== */
function spay(g) {
  const D = g.costs.map((c) => ({ c, r: restOf(g, c), p: GC.costPaid(c, g.spays) })).filter((x) => x.r > 0.5), t0 = T0(), w = iso(addDays(today(), 7)), m = iso(addDays(today(), 30));
  const B = [['late', 'En retard', 'r', (x) => x.c.due && x.c.due < t0], ['week', 'Sous 7 jours', 'u', (x) => x.c.due && x.c.due >= t0 && x.c.due <= w], ['month', 'Sous 30 jours', '', (x) => x.c.due && x.c.due > w && x.c.due <= m], ['later', 'Plus tard', '', (x) => !x.c.due || x.c.due > m]];
  const sum = (L2) => L2.reduce((a, x) => a + x.r, 0), parts = B.map((b) => ({ b, L: D.filter(b[3]).sort((a, z) => ((a.c.due || '9') < (z.c.due || '9') ? -1 : 1)) }));
  const tot = sum(D), P = g.spays.slice().sort((a, b) => (a.at < b.at ? 1 : -1));
  // échéancier sur 10 semaines
  const W = Array.from({ length: 10 }, (_, i) => { const a = iso(addDays(today(), i * 7)), z = iso(addDays(today(), i * 7 + 6)); return { a, z, v: sum(D.filter((x) => x.c.due && (i === 0 ? x.c.due <= z : x.c.due >= a && x.c.due <= z))) }; });
  const wMax = Math.max(1, ...W.map((x) => x.v));
  const next = D.filter((x) => x.c.due).sort((a, z) => (a.c.due < z.c.due ? -1 : 1))[0];
  const bySup = {}; D.forEach((x) => { const k = x.c.supplierId || `x:${x.c.label}`; (bySup[k] = bySup[k] || { s: x.c.supplierId && supOf(g, x.c.supplierId), label: x.c.label, v: 0, n: 0 }); bySup[k].v += x.r; bySup[k].n++; });
  const S2 = Object.values(bySup).sort((a, z) => z.v - a.v), sMax = Math.max(1, ...S2.map((x) => x.v));
  const row = (x, tn) => { const t = A.trip(x.c.tripId), s = x.c.supplierId && supOf(g, x.c.supplierId), tot2 = Number(x.c.amount), pp = tot2 ? Math.min(100, (x.p / tot2) * 100) : 0, soon = tn === 'r' || tn === 'u';
    return `<div class="gx-row gx-prow">${dateTile(x.c.due, tn === 'r' ? 'r' : '')}${thumb(supImg(s), s ? KIC[s.kind] : 'gbill', 'sm')}
     <span class="gx-main"><b>${esc(s ? s.name : x.c.label)}</b><span>${esc(s ? x.c.label : 'Sans fiche fournisseur')}${t ? ` · ${esc(tclient(t))}` : ''}</span>
      ${x.p > 0 ? `<span class="gx-pp"><span class="gx-bar sm"><i style="width:${pp}%"></i></span><small>payé ${eur(x.p)} sur ${eur(tot2)}</small></span>` : `<small class="${tn === 'r' ? 'r' : ''}">${x.c.due ? `Échéance ${when(x.c.due)}` : 'Sans échéance'}${x.c.estimated ? ' · montant estimé' : ''}</small>`}</span>
     <span class="gx-amt"><b>${eur(x.r)}</b><small>${esc(x.c.tripId)}${x.c.currency && x.c.currency !== 'EUR' ? ` · ${esc(x.c.currency)}` : ''}</small></span><button class="btn ${soon ? '' : 'g'} s" data-gpay="${esc(x.c.id)}">Payer</button></div>`; };
  return `<section class="card gx-top">
   <div class="gx-top-m"><span class="lbl">À payer aux fournisseurs</span>${money(tot, 'xl')}
    <p>${plural(D.length, 'facture ouverte', 'factures ouvertes')} chez ${plural(S2.length, 'fournisseur')}${next ? ` · prochaine échéance le <b>${fds(next.c.due)}</b>` : ''}</p></div>
   <div class="gx-top-s gx-weeks"><span class="lbl">Échéancier sur 10 semaines</span>
    <div class="gx-wk" role="img" aria-label="Montants à payer par semaine">${W.map((x, i) => `<span class="gx-w ${x.v ? '' : 'z'}" title="${fds(x.a)} au ${fds(x.z)} : ${eur(x.v)}">${x.v ? `<em>${nf(x.v)}</em>` : ''}<i style="height:${x.v ? Math.max(8, (x.v / wMax) * 100) : 0}%"></i><small>${i === 0 ? 'auj.' : fds(x.a)}</small></span>`).join('')}</div></div>
   <div class="gx-facts">${parts.map((p) => fact(p.b[1], eur(sum(p.L)), p.L.length ? plural(p.L.length, 'facture') : 'Rien à payer', p.b[2] === 'r' && p.L.length ? 'r' : '')).join('')}</div>
  </section>
  <div class="gx-2">
   <section class="card gx-list"><div class="card-h"><div><span class="lbl">Échéancier</span><h3>Ce qu'il faut payer</h3></div><span class="mute sm">Classé par échéance</span></div>
    ${parts.filter((p) => p.L.length).map((p) => `<div class="gx-sec"><div class="gx-sec-h ${p.b[2] === 'r' ? 'r' : ''}"><span>${p.b[1]}</span><b>${eur(sum(p.L))}</b></div>${p.L.map((x) => row(x, p.b[2])).join('')}</div>`).join('') || empty('check', 'Tout est payé. Aucune facture fournisseur ouverte.')}
   </section>
   <div class="gcol">
    <section class="card"><div class="card-h"><div><span class="lbl">Par fournisseur</span><h3>Reste à payer</h3></div></div>
     ${S2.slice(0, 8).map((x) => `<button type="button" class="gx-sup" ${x.s ? `data-gsupgo="${esc(x.s.id)}"` : 'disabled'}>${thumb(supImg(x.s), x.s ? KIC[x.s.kind] : 'gbill', 'xs')}<span class="gx-sup-b"><span class="gx-sup-h"><b>${esc(x.s ? x.s.name : x.label)}</b><span>${eur(x.v)}</span></span><span class="gx-bar sm"><i style="width:${(x.v / sMax) * 100}%"></i></span></span></button>`).join('') || empty('check', 'Rien à payer.')}</section>
    <section class="card"><div class="card-h"><div><span class="lbl">Historique</span><h3>Derniers paiements</h3></div><span class="mute sm">${plural(P.length, 'paiement')}</span></div>
     <ol class="gx-tl">${P.slice(0, 10).map((p) => { const c = g.costs.find((x) => x.id === p.costId) || {}, mb = member(p.who); return `<li><div><b>${esc(c.id ? supName(g, c) : 'Paiement')}</b><span>${fd(p.at)} · ${esc(p.method || '')}${c.tripId ? ` · ${esc(c.tripId)}` : ''}${mb ? ` · ${esc(mb.n)}` : ''}</span></div><em>${eur(p.amount)}</em></li>`; }).join('') || `<li class="mute">Aucun paiement enregistré.</li>`}</ol></section>
   </div>
  </div>`;
}

/* ======================================================================
   DEMANDES AUX HÔTELS (refonte)
   ====================================================================== */
const BTONE = { a_envoyer: 'w', envoyee: 'b', option: 'w', confirmee: 'ok', refusee: 'r', annulee: '' };
const BSTEPS = ['a_envoyer', 'envoyee', 'option', 'confirmee'];
let bkF = 'all';
const bPill = (b, late) => `<span class="pill ${late ? 'r' : BTONE[b.status] || ''} n">${late ? 'À relancer' : esc(GC.BSTATUS[b.status] || b.status)}</span>`;
function bkCard(g, b, late) {
  const s = supOf(g, b.supplierId) || {}, t = A.trip(b.tripId), dt = b.details || {}, ct = b.contactId && g.contacts.find((c) => c.id === b.contactId);
  const off = b.status === 'refusee' || b.status === 'annulee', step = Math.max(0, BSTEPS.indexOf(off ? 'envoyee' : b.status));
  const act = b.status === 'a_envoyer' ? ['send', 'Envoyer la demande'] : late ? ['mail', 'Relancer l\'hôtel'] : b.status === 'envoyee' ? ['check', 'Noter la réponse'] : b.status === 'option' ? ['check', 'Confirmer l\'option'] : ['mail', 'Voir la demande'];
  const info = b.status === 'confirmee' ? `Confirmation n° <b>${esc(b.confRef || '—')}</b>` : b.status === 'option' ? `Option jusqu'au <b>${fd(b.optionUntil)}</b>, ${when(b.optionUntil)}` : b.status === 'envoyee' ? `Envoyée ${b.sentAt ? when(String(b.sentAt).slice(0, 10)) : ''}${late ? ', <b>sans réponse</b>' : ''}` : b.status === 'a_envoyer' ? `Mail prêt pour <b>${esc(ct ? ct.name : b.emailTo || 'le contact')}</b>` : `<b>${esc(GC.BSTATUS[b.status])}</b>`;
  const img = supImg(s) || (s.kind === 'hotel' ? tripImg(t) : '');
  const facts = [dt.arrivee ? dRange(dt.arrivee, dt.nuits) : '', dt.chambres ? plural(dt.chambres, 'chambre') : '', dt.voyageurs ? plural(dt.voyageurs, 'voyageur') : '', dt.departs && dt.departs.length ? `${plural(dt.departs.length, 'départ')} de golf` : ''].filter(Boolean);
  return `<article class="gx-bk-c ${late ? 'late' : ''}"><button type="button" class="gx-bk-ph ${img ? '' : 'no'}" data-gbk="${esc(b.id)}" aria-label="Ouvrir la demande">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<span class="gx-bk-ic">${ic(KIC[s.kind] || 'gsup')}</span>`}</button>
   <div class="gx-bk-b"><div class="gx-bk-s"><span class="gx-stt ${late || off ? 'r' : ''}"><i></i>${late ? 'À relancer' : esc(GC.BSTATUS[b.status] || b.status)}</span><span class="gx-steps" aria-hidden="true">${BSTEPS.map((x, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</span></div>
    <h4>${esc(s.name || b.supplierId)}</h4><p>${esc(t ? tclient(t) : '')} · ${esc(b.tripId)}</p>
    <ul class="gx-bk-d">${facts.map((x) => `<li>${esc(x)}</li>`).join('')}<li>Mail en ${b.lang === 'en' ? 'anglais' : 'français'}</li></ul>
    <p class="gx-bk-i ${late || off ? 'r' : ''}">${info}</p>
    <div class="gx-bk-f"><button type="button" class="btn ${b.status === 'confirmee' || off ? 'g' : ''} s" data-gbk="${esc(b.id)}">${ic(act[0], 's')}${act[1]}</button>${t ? `<button type="button" class="btn g s ib" data-gtrip="${esc(t.id)}" aria-label="Ouvrir le dossier" title="Ouvrir le dossier">${ic('trips', 's')}</button>` : ''}</div></div></article>`;
}
function bookings(g) {
  const B = g.bookings.slice().sort((a, b) => ((a.createdAt || '') < (b.createdAt || '') ? 1 : -1));
  const AL = GC.bookingAlerts(g), late = new Set(AL.filter((x) => x.kind === 'relance').map((x) => x.b.id));
  const cnt = (st) => B.filter((b) => b.status === st).length;
  const F = { all: () => true, late: (b) => late.has(b.id), a_envoyer: (b) => b.status === 'a_envoyer', envoyee: (b) => b.status === 'envoyee', option: (b) => b.status === 'option', confirmee: (b) => b.status === 'confirmee' };
  const L2 = B.filter(F[bkF] || F.all).sort((a, z) => (late.has(z.id) - late.has(a.id)) || (BSTEPS.indexOf(a.status) - BSTEPS.indexOf(z.status)));
  const steps = [['a_envoyer', 'À envoyer', 'Mail prêt, pas encore parti'], ['envoyee', 'Envoyées', "En attente de la réponse de l'hôtel"], ['option', 'Options', "Option posée, à confirmer"], ['confirmee', 'Confirmées', 'Numéro de confirmation reçu']];
  return `<section class="card gx-pipe">${steps.map(([k, l, d], n) => `<button type="button" class="gx-st" data-gbf="${bkF === k ? 'all' : k}" aria-pressed="${bkF === k}"><span class="gx-st-n">${n + 1}</span><b>${cnt(k)}</b><span class="gx-st-b"><strong>${l}</strong><small>${k === 'envoyee' && late.size ? `<em>${late.size} à relancer</em>` : d}</small></span></button>`).join('')}</section>
  <div class="gx-2">
   <section class="gx-bk-col"><div class="gx-bk-h"><div class="chips"><button class="chip" data-gbf="all" aria-pressed="${bkF === 'all'}">Toutes · ${B.length}</button>${late.size ? `<button class="chip" data-gbf="late" aria-pressed="${bkF === 'late'}">À relancer · ${late.size}</button>` : ''}</div></div>
    <div class="gx-bk-grid">${L2.map((b) => bkCard(g, b, late.has(b.id))).join('') || `<section class="card">${empty('mail', 'Aucune demande dans cette étape.')}</section>`}</div></section>
   <div class="gcol">
    <section class="card gx-new"><span class="lbl">Nouvelle demande</span><h3>Réserver auprès d'un hôtel</h3><p>Le mail se prépare tout seul à partir du dossier : dates, chambres, noms des voyageurs, départs de golf, dans la langue du contact.</p><button class="btn" data-gnb>${ic('plus', 's')}Préparer une demande</button></section>
    <section class="card gx-cl"><div class="gx-cl-h"><span class="gx-cl-i">${S.brand ? S.brand('claude') : ic('spark')}</span><div><b>Avec Claude</b><span>Les mêmes actions depuis l'app Claude, avec Outlook et SharePoint</span></div></div>
     <ul>${['Prépare la demande du dossier Leroy pour l’hôtel et envoie-la depuis Outlook', 'Le Penina a répondu dans ma boîte mail : enregistre la confirmation', 'Quelles demandes aux hôtels faut-il relancer ?', 'Va chercher les nouveaux tarifs reçus par mail ou sur SharePoint et mets à jour les contrats'].map((x) => `<li>« ${x} »</li>`).join('')}</ul></section>
   </div>
  </div>`;
}

function marginSheet(g, id) {
  const t = A.trip(id); if (!t) return;
  const x = tripMargin(g, t), dueT = x.lines.reduce((a, l) => a + (l.rest > 0 ? l.rest : 0), 0);
  sheet(sh(`Dossier ${esc(t.id)}`, `${esc(tclient(t))}`,
    `<p class="mute" style="margin:-4px 0 16px">${esc(t.hotel)} · ${esc(dname(t.dest))} · départ ${fd(t.start)} · ${esc(A.SL[t.status] || '')}</p>
    <div class="gsum g4"><div><span>Vente TTC</span><b>${eur(x.m.vente)}</b></div><div><span>Coûts${x.est ? ' (estimés)' : ''}</span><b>${eur(x.m.couts)}</b></div><div><span>Marge</span><b class="t-${tone(x.m.taux)}">${eur(x.m.brute)} · ${pc(x.m.taux)}</b></div><div><span>TVA sur marge</span><b>${x.m.tva ? eur(x.m.tva) : 'exonérée'}</b></div></div>
    ${x.est === 'full' ? `<div class="callout gal sm">${ic('clock')}<div><b>Aucun coût saisi pour ce dossier</b><p>Estimation d'après les contrats. Les lignes réelles s'ajoutent quand Claude enregistre la facture du fournisseur.</p></div></div>` : ''}
    <div class="gcl">${x.lines.map((l) => `<div class="gcl-r"><div><b>${esc(l.label)}</b><span>${esc([l.sup && l.sup !== l.label ? l.sup : '', l.detail || '', l.due ? `échéance ${fd(l.due)}` : ''].filter(Boolean).join(' · '))}${l.estimated && !l.detail ? ' · estimé' : ''}</span></div><div class="gcl-a"><b>${eur(l.amount)}</b>${l.c ? `<span>${l.rest > 0.5 ? `payé ${eur(l.paid)} · <em class="t-w">reste ${eur(l.rest)}</em>` : '<em class="t-ok">payé</em>'}</span>` : '<span>estimé</span>'}</div>${l.c && l.rest > 0.5 ? `<button class="btn s" data-gpay="${esc(l.c.id)}">Payer</button>` : '<span></span>'}</div>`).join('') || empty('gbill', 'Aucune ligne de coût.')}</div>
    ${dueT > 0.5 ? `<p class="g-foot">${ic('wallet', 's')}Reste à payer aux fournisseurs : <b>${eur(dueT)}</b></p>` : ''}`,
    `<button type="button" class="btn g" data-close>Fermer</button><button type="button" class="btn" data-gtrip="${esc(t.id)}">${ic('trips', 's')}Ouvrir le dossier</button>`, true));
}

/* ======================================================================
   3. PAIEMENTS FOURNISSEURS
   ====================================================================== */
/* ======================================================================
   4. GROUPES
   ====================================================================== */
function groups(g) {
  const ids = [...new Set(g.members.map((m) => m.tripId))], T = ids.map((id) => A.trip(id)).filter(Boolean);
  if (!T.length) return `<section class="card">${empty('team', "Aucun voyage de groupe pour l'instant. Claude ajoute les participants d'un groupe à partir de la liste envoyée par l'organisateur.")}</section>`;
  return T.map((t) => {
    const M = g.members.filter((m) => m.tripId === t.id).sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0)), tot = M.reduce((a, m) => a + Number(m.share || 0), 0), enc = M.reduce((a, m) => a + paidM(g, m), 0), rest = Math.max(0, tot - enc), full = M.filter((m) => paidM(g, m) >= m.share - 0.5).length;
    return `<section class="card ggr"><div class="card-h"><div><span class="lbl">Groupe · ${plural(M.length, 'participant')}</span><h3>${esc(tclient(t))}</h3><p class="mute sm">${esc(t.hotel)} · ${esc(dname(t.dest))} · départ ${fd(t.start)} · ${esc(t.id)}</p></div><button class="btn g s" data-gtrip="${esc(t.id)}">${ic('trips', 's')}Dossier</button><button class="btn s" data-gpp="${esc(t.id)}">${ic('plus', 's')}Enregistrer un paiement</button></div>
     <div class="gsum g4"><div><span>Total du groupe</span><b>${eur(tot)}</b></div><div><span>Encaissé</span><b>${eur(enc)}</b></div><div><span>Reste à encaisser</span><b class="${rest > 0.5 ? 't-w' : 't-ok'}">${eur(rest)}</b></div><div><span>Parts réglées</span><b>${full} / ${M.length}</b></div></div>
     <div class="prog" style="margin:4px 0 18px"><i style="width:${tot ? Math.round((enc / tot) * 100) : 0}%"></i></div>
     <div class="gsc-x"><table class="gtb"><thead><tr><th>Participant</th><th>Golfeur</th><th>Chambre</th><th>Index</th><th class="r">Part</th><th class="r">Payé</th><th class="r">Reste</th><th></th></tr></thead><tbody>
     ${M.map((m) => { const p = paidM(g, m), r = Math.max(0, m.share - p); return `<tr class="cl" data-gpp="${esc(t.id)}" data-gmem="${esc(m.id)}" tabindex="0"><td class="w" data-l="Participant"><b>${esc(m.name)}</b>${m.notes ? `<span class="sub">${esc(m.notes)}</span>` : ''}</td><td data-l="Golfeur">${m.golfer === false ? 'Non' : 'Oui'}</td><td data-l="Chambre">${esc(m.room || '—')}</td><td data-l="Index">${esc(m.idx || '—')}</td><td class="r" data-l="Part">${eur(m.share)}</td><td class="r" data-l="Payé">${eur(p)}</td><td class="r" data-l="Reste">${r > 0.5 ? `<b class="t-w">${eur(r)}</b>` : '<span class="pill ok">Réglé</span>'}</td><td class="gtx" data-l="">${bar(p, m.share, r <= 0.5 ? 'ok' : '')}</td></tr>`; }).join('')}
     </tbody></table></div></section>`;
  }).join('');
}
function groupSheet(g, tripId, memId) {
  const t = A.trip(tripId), M = g.members.filter((m) => m.tripId === tripId).sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0)); if (!t || !M.length) return;
  const restM = (m) => Math.max(0, r2(m.share - paidM(g, m)));
  const sel = M.find((m) => m.id === memId) || M.find((m) => restM(m) > 0.5) || M[0];
  sheet(`<form id="gf-gp" data-trip="${esc(tripId)}">${sh(`Groupe · ${esc(tclient(t))}`, 'Enregistrer un paiement',
    `<div class="gfm"><label class="field full"><span>Participant</span><select class="inp" name="p" id="gf-gp-p">${M.map((m) => `<option value="${esc(m.id)}" data-rest="${restM(m)}" ${m.id === sel.id ? 'selected' : ''}>${esc(m.name)}${restM(m) > 0.5 ? ` · reste ${eur(restM(m))}` : ' · réglé'}</option>`).join('')}</select></label>
     <label class="field"><span>Montant (€)</span><input class="inp n" name="m" type="number" step="0.01" min="0.01" value="${restM(sel) || ''}" required></label><label class="field"><span>Moyen</span><select class="inp" name="w">${['Virement', 'Carte', 'Chèque', 'Espèces'].map((x) => `<option>${x}</option>`).join('')}</select></label></div>
     <p class="note">${ic('lock', 's')}<span>Le paiement s'ajoute à la part du participant. Le reste du groupe et les rappels se mettent à jour.</span></p>`,
    `<button type="button" class="btn g" data-close>Annuler</button><button class="btn">${ic('check', 's')}Enregistrer</button>`)}</form>`);
}

/* ======================================================================
   5. TÂCHES
   ====================================================================== */
let tkF = 'me';
const PRIO = { haute: 0, normale: 1, basse: 2 };
function taskRow(g, t) {
  const m = member(t.assignee), done = t.status === 'fait', s = t.supplierId && supOf(g, t.supplierId), late = !done && t.due < T0();
  return `<div class="gtk ${done ? 'done' : ''}"><button type="button" class="gck" data-gtk="${esc(t.id)}" aria-pressed="${done}" aria-label="${done ? 'Marquer comme à faire' : 'Marquer comme faite'}">${ic('check')}</button>
   <div class="gtk-b"><b>${esc(t.title)}</b><div class="gtk-m"><span class="${late ? 't-r' : ''}">${ic('cal', 's')}${done ? `Faite ${t.doneAt ? fds(t.doneAt) : ''}` : `${fds(t.due)} · ${when(t.due)}`}</span>${t.priority === 'haute' && !done ? '<span class="pill r n">Priorité haute</span>' : t.priority === 'basse' ? '<span class="pill n">Basse</span>' : ''}${t.kind === 'auto' ? '<span class="pill b n">Rappel auto</span>' : ''}${t.tripId ? tripLink(t.tripId) : ''}${s ? `<button type="button" class="glk" data-gsupgo="${esc(s.id)}">${ic(KIC[s.kind] || 'gsup', 's')}${esc(s.name)}</button>` : ''}</div>${t.notes && !done ? `<p>${esc(t.notes)}</p>` : ''}</div>${m ? mono(m, 'sm') : ''}</div>`;
}
function tasks(g) {
  const f = (t) => tkF === 'all' || t.assignee === (tkF === 'me' ? me().id : tkF);
  const L2 = g.tasks.filter(f), open = L2.filter((t) => t.status !== 'fait').sort((a, b) => (a.due === b.due ? (PRIO[a.priority] ?? 1) - (PRIO[b.priority] ?? 1) : a.due < b.due ? -1 : 1));
  const done = L2.filter((t) => t.status === 'fait').sort((a, b) => ((a.doneAt || '') < (b.doneAt || '') ? 1 : -1));
  const t0 = T0(), w = iso(addDays(today(), 7));
  const SEC = [['En retard', (t) => t.due < t0, 'r'], ["Aujourd'hui", (t) => t.due === t0, 'b'], ['Cette semaine', (t) => t.due > t0 && t.due <= w, ''], ['Plus tard', (t) => t.due > w, '']];
  const DL = GC.deadlines(g, A.st().trips, { days: 30 }), news = DL.filter((d) => !g.tasks.some((t) => t.key === d.key || (t.kind === 'auto' && t.title === d.title)));
  const who = tkF === 'me' ? 'vous' : tkF === 'all' ? "l'équipe" : (member(tkF) || {}).n;
  return `<div class="bar"><div class="chips"><button class="chip" data-gtf="me" aria-pressed="${tkF === 'me'}">${mono(me())}Moi</button><button class="chip" data-gtf="all" aria-pressed="${tkF === 'all'}">Toute l'équipe</button>${team().filter((m) => m.id !== me().id).map((m) => `<button class="chip" data-gtf="${esc(m.id)}" aria-pressed="${tkF === m.id}">${mono(m)}${esc(m.n)}</button>`).join('')}</div></div>
  <div class="gg2"><div class="gcol">
   ${SEC.map(([l, fn, tn]) => { const S2 = open.filter(fn); return S2.length ? `<section class="card gts"><div class="card-h"><div><span class="lbl ${tn ? `t-${tn}` : ''}">${plural(S2.length, 'tâche')}</span><h3>${l}</h3></div></div>${S2.map((t) => taskRow(g, t)).join('')}</section>` : ''; }).join('') || `<section class="card">${empty('check', `Rien à faire pour ${esc(who)}. Belle journée.`)}</section>`}
  </div><div class="gcol">
   <section class="card"><div class="card-h"><div><span class="lbl">Rappels automatiques</span><h3>Échéances à 30 jours</h3></div></div>
    <p class="mute sm" style="margin:-6px 0 12px">Releases d'allotement, paiements fournisseurs, contrats qui expirent et parts de groupe non réglées.</p>
    ${DL.slice(0, 6).map((d) => `<div class="gdl"><span class="gdl-d"><b>${pd(d.date).getDate()}</b><small>${MO[pd(d.date).getMonth()]}</small></span><div><b>${esc(d.title)}</b><span>${esc(d.detail || '')}</span></div></div>`).join('') || empty('cal', 'Aucune échéance dans les 30 jours.')}
    ${DL.length > 6 ? `<p class="mute sm" style="margin-top:10px">et ${plural(DL.length - 6, 'autre échéance')}.</p>` : ''}
    <button class="btn ${news.length ? '' : 'g'} s" style="margin-top:14px" data-ggen>${ic('bell', 's')}${news.length ? `Générer ${plural(news.length, 'rappel')}` : 'Générer les rappels'}</button></section>
   <section class="card"><div class="card-h"><div><span class="lbl">Faites</span><h3>Terminées</h3></div><span class="mute">${done.length}</span></div>${done.slice(0, 8).map((t) => taskRow(g, t)).join('') || empty('check', 'Aucune tâche terminée.')}</section>
  </div></div>`;
}
function taskSheet(g) {
  const T = A.st().trips.filter((t) => t.status !== 'termine').sort((a, b) => (a.start < b.start ? -1 : 1)), def = tkF !== 'me' && tkF !== 'all' ? tkF : me().id;
  sheet(`<form id="gf-task">${sh('Tâches', 'Nouvelle tâche',
    `<div class="gfm"><label class="field full"><span>Tâche</span><input class="inp" name="ti" required maxlength="200" placeholder="Ex. Confirmer les départs à Monte Rei"></label>
     <label class="field"><span>Pour</span><select class="inp" name="po">${team().map((m) => `<option value="${esc(m.id)}" ${m.id === def ? 'selected' : ''}>${esc(m.n)}${m.id === me().id ? ' (moi)' : ''}</option>`).join('')}</select></label>
     <label class="field"><span>Échéance</span><input class="inp" type="date" name="ec" required value="${iso(addDays(today(), 1))}"></label>
     <label class="field"><span>Priorité</span><select class="inp" name="pr"><option value="normale">Normale</option><option value="haute">Haute</option><option value="basse">Basse</option></select></label>
     <label class="field"><span>Dossier (facultatif)</span><select class="inp" name="vo"><option value="">Aucun</option>${T.map((t) => `<option value="${esc(t.id)}">${esc(tclient(t))} · ${esc(t.id)}</option>`).join('')}</select></label>
     <label class="field full"><span>Fournisseur (facultatif)</span><select class="inp" name="fo"><option value="">Aucun</option>${g.suppliers.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>
     <label class="field full"><span>Notes</span><textarea class="inp gta" name="no" rows="3" placeholder="Détails utiles"></textarea></label></div>`,
    `<button type="button" class="btn g" data-close>Annuler</button><button class="btn">${ic('plus', 's')}Créer la tâche</button>`)}</form>`);
}

/* ======================================================================
   6. COMPTABILITÉ
   ====================================================================== */
const cp = { k: 'annee', off: 0, from: '', to: '', y0: null };
function period() {
  const d = today(), y = d.getFullYear(), mth = d.getMonth();
  if (cp.y0 == null) { const C = {}; A.st().trips.filter((t) => SIGNED.includes(t.status)).forEach((t) => { const k = t.start.slice(0, 4); C[k] = (C[k] || 0) + 1; }); const best = Object.entries(C).sort((a, b) => b[1] - a[1])[0]; cp.y0 = best ? +best[0] : y; }
  const pad = (n) => String(n).padStart(2, '0'), last = (Y, M) => new Date(Y, M + 1, 0).getDate();
  if (cp.k === 'mois') { const x = new Date(y, mth + cp.off, 1), Y = x.getFullYear(), M = x.getMonth(); return { from: `${Y}-${pad(M + 1)}-01`, to: `${Y}-${pad(M + 1)}-${last(Y, M)}`, label: `${MOL[M][0].toUpperCase()}${MOL[M].slice(1)} ${Y}`, slug: `${Y}-${pad(M + 1)}` }; }
  if (cp.k === 'trim') { const q0 = Math.floor(mth / 3) + cp.off, Y = y + Math.floor(q0 / 4), q = ((q0 % 4) + 4) % 4; return { from: `${Y}-${pad(q * 3 + 1)}-01`, to: `${Y}-${pad(q * 3 + 3)}-${last(Y, q * 3 + 2)}`, label: `${q + 1}${q ? 'e' : 'er'} trimestre ${Y}`, slug: `${Y}-T${q + 1}` }; }
  if (cp.k === 'annee') { const Y = cp.y0 + cp.off; return { from: `${Y}-01-01`, to: `${Y}-12-31`, label: `Année ${Y}`, slug: `${Y}` }; }
  const f = cp.from || `${y}-01-01`, t = cp.to || `${y}-12-31`;
  return { from: f, to: t, label: `Du ${fd(f)} au ${fd(t)}`, slug: `${f}_${t}` };
}
const comptaRows = (g, P) => GC.exportRows(A.st().trips, A.st().clients, g, { from: P.from, to: P.to });
function compta(g) {
  const P = period(), R = comptaRows(g, P), S2 = (k) => R.reduce((a, r) => a + Number(r[k] || 0), 0);
  const ex = R.find((r) => r.zone === 'UE' && r.marge > 0);
  return `<div class="bar gcp"><div class="seg" role="group" aria-label="Période">${[['mois', 'Mois'], ['trim', 'Trimestre'], ['annee', 'Année'], ['perso', 'Du… au…']].map(([k, l]) => `<button data-gck="${k}" aria-pressed="${cp.k === k}">${l}</button>`).join('')}</div>
   ${cp.k === 'perso' ? `<label class="gdt"><span>Du</span><input class="inp" type="date" data-gcf="from" value="${P.from}"></label><label class="gdt"><span>au</span><input class="inp" type="date" data-gcf="to" value="${P.to}"></label>` : `<div class="gnav"><button class="btn g ib" data-gcp="-1" aria-label="Période précédente">${ic('left', 's')}</button><b>${esc(P.label)}</b><button class="btn g ib" data-gcp="1" aria-label="Période suivante">${ic('right', 's')}</button></div>`}</div>
  <section class="kpis">
   ${kpi('trend', 'Ventes TTC', money(S2('vente')), `<b>${plural(R.length, 'dossier')}</b> au départ sur la période`, '', true)}
   ${kpi('gbill', 'Coûts fournisseurs', money(S2('couts')), R.some((r) => r.couts_estimes) ? `<b>${plural(R.filter((r) => r.couts_estimes).length, 'dossier')}</b> à confirmer` : 'Tous confirmés')}
   ${kpi('gpct', 'Marge brute TTC', money(S2('marge')), `Marge HT : <b>${eur(S2('marge_ht'))}</b>`)}
   ${kpi('gcalc', 'TVA sur la marge', money(S2('tva')), 'Compte 445710, à déclarer')}
  </section>
  <section class="card"><div class="card-h"><div><span class="lbl">${esc(P.label)}</span><h3>Export comptable</h3></div><button class="btn g s" data-gdl="journal" ${R.length ? '' : 'disabled'}>${ic('download', 's')}Écritures comptables (CSV)</button><button class="btn s" data-gdl="csv" ${R.length ? '' : 'disabled'}>${ic('download', 's')}Télécharger le CSV</button></div>
   <div class="gsc-x"><table class="gtb gcpt"><thead><tr><th>Départ</th><th>Dossier</th><th>Zone</th><th class="r">Vente TTC</th><th class="r">Coûts</th><th class="r">Marge TTC</th><th class="r">TVA marge</th><th class="r">Marge HT</th><th class="r">Encaissé</th><th class="r">Payé fourn.</th><th>Statut</th></tr></thead><tbody>
   ${R.map((r) => `<tr><td data-l="Départ">${fd(r.depart)}</td><td class="w" data-l="Dossier"><b>${esc(r.client)}</b><span class="sub">${esc(r.ref)} · ${esc(dname(r.destination))}</span></td><td data-l="Zone"><span class="pill ${r.zone === 'UE' ? 'b' : 'n'}">${r.zone}</span></td><td class="r" data-l="Vente TTC">${eur(r.vente)}</td><td class="r" data-l="Coûts">${eur(r.couts)}${r.couts_estimes ? '<span class="sub"><span class="pill w n">à confirmer</span></span>' : ''}</td><td class="r" data-l="Marge TTC"><b>${eur(r.marge)}</b></td><td class="r" data-l="TVA marge">${r.tva ? eur(r.tva) : '<span class="mute">0 €</span>'}</td><td class="r" data-l="Marge HT">${eur(r.marge_ht)}</td><td class="r" data-l="Encaissé">${eur(r.encaisse)}</td><td class="r" data-l="Payé fourn.">${eur(r.paye_fournisseurs)}</td><td data-l="Statut">${esc(A.SL[r.statut] || r.statut)}</td></tr>`).join('') || `<tr><td colspan="11">${empty('gcalc', 'Aucun dossier signé au départ sur cette période.')}</td></tr>`}
   </tbody>${R.length ? `<tfoot><tr><td class="hm"></td><td class="w" data-l="">Total · ${plural(R.length, 'dossier')}</td><td class="hm"></td><td class="r" data-l="Vente TTC">${eur(S2('vente'))}</td><td class="r" data-l="Coûts">${eur(S2('couts'))}</td><td class="r" data-l="Marge TTC">${eur(S2('marge'))}</td><td class="r" data-l="TVA marge">${eur(S2('tva'))}</td><td class="r" data-l="Marge HT">${eur(S2('marge_ht'))}</td><td class="r" data-l="Encaissé">${eur(S2('encaisse'))}</td><td class="r" data-l="Payé fourn.">${eur(S2('paye_fournisseurs'))}</td><td class="hm"></td></tr></tfoot>` : ''}</table></div>
   <p class="g-foot">${ic('file', 's')}Le CSV s'ouvre dans Excel (séparateur point-virgule). Les écritures suivent le plan comptable général : 411 clients, 706 ventes, 445710 TVA collectée, 604 achats de prestations, 401 fournisseurs.</p></section>
  <div class="gg2 eq">
   <section class="card gtva"><div class="card-h"><div><span class="lbl">Régime des agences de voyages</span><h3>La TVA sur la marge</h3></div></div>
    <p>L'agence ne collecte pas la TVA sur le prix du voyage, seulement sur sa marge : le prix payé par le client moins ce que coûtent les prestations des fournisseurs.</p>
    <div class="gform"><div><span>Voyage dans l'Union européenne</span><b>TVA = marge TTC × 20 / 120</b></div><div><span>Voyage hors de l'Union (Maurice, Maroc, Égypte, Caraïbes, Canaries)</span><b>Marge exonérée de TVA</b></div></div>
    ${ex ? `<p class="mute sm">Exemple : ${esc(ex.client)}, ${eur(ex.vente)} de vente et ${eur(ex.couts)} de coûts. Marge ${eur(ex.marge)}, TVA ${eur(ex.marge)} × 20/120 = <b>${eur(ex.tva)}</b>, marge HT ${eur(ex.marge_ht)}.</p>` : ''}
    <p class="mute sm">Une marge négative ne donne pas de TVA. Les coûts « à confirmer » sont des estimations : remplacez-les par les factures avant de clôturer la période.</p></section>
   <section class="card"><div class="card-h"><div><span class="lbl">Contrôle</span><h3>Avant de transmettre</h3></div></div>
    ${[[R.filter((r) => r.couts_estimes).length, 'dossier', 'avec des coûts à confirmer', 'galert'], [R.filter((r) => r.encaisse < r.vente - 0.5).length, 'dossier', 'pas encore entièrement encaissé', 'wallet'], [R.filter((r) => r.paye_fournisseurs < r.couts - 0.5).length, 'dossier', 'avec des fournisseurs à payer', 'gbill']].map(([n, w, t, i]) => `<div class="task"><span class="ti ${n ? 'w' : 'b'}">${ic(n ? i : 'check')}</span><div><b>${n ? plural(n, w) : 'Aucun dossier'}</b><span>${t}</span></div></div>`).join('')}
    ${isLive() ? '' : `<button class="btn t s greset" data-greset>${ic('refresh', 's')}Remettre la démo à zéro</button>`}</section>
  </div>`;
}
function download(name, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(u); a.remove(); }, 1500);
}


/* ======================================================================
   DEMANDES DE RÉSERVATION AUX HÔTELS ET AUX GOLFS
   ====================================================================== */
function bkSheet(g, id) {
  const b = g.bookings.find((x) => x.id === id); if (!b) return;
  const s = supOf(g, b.supplierId) || {}, t = A.trip(b.tripId), open = !['confirmee', 'refusee', 'annulee'].includes(b.status);
  const lateB = GC.bookingAlerts(g).some((x) => x.kind === 'relance' && x.b.id === b.id);
  const rem = b.lang === 'fr' ? `Bonjour,\n\nNous revenons vers vous au sujet de notre demande de réservation ${b.tripId} (« ${b.subject} »). Pourriez-vous nous confirmer la disponibilité et votre numéro de confirmation ?\n\nMerci d'avance,\n${me().n}\nA Golfing Experience` : `Dear colleague,\n\nFollowing up on our booking request ${b.tripId} ("${b.subject}"). Could you please confirm availability and your confirmation number?\n\nMany thanks,\n${me().n}\nA Golfing Experience`;
  const mt = GC.mailto(b.emailTo, b.subject, b.body), mr = GC.mailto(b.emailTo, `${b.lang === 'fr' ? 'Relance' : 'Follow-up'} : ${b.subject}`, rem);
  const nx = b.status === 'a_envoyer' ? 'envoyee' : 'confirmee';
  sheet(`<form id="gf-bk" data-bk="${esc(b.id)}">${sh(`Demande ${esc(b.tripId)}${t ? ` · ${esc(tclient(t))}` : ''}`, `${esc(s.name || '')} <em>${esc((GC.BSTATUS[b.status] || '').toLowerCase())}</em>`,
   `<div class="gbk-m"><div class="gbk-r"><span>À</span><b>${esc(b.emailTo || 'adresse manquante : ajoutez le contact')}</b></div><div class="gbk-r"><span>Objet</span><b>${esc(b.subject)}</b></div><pre class="gbk-t">${esc(b.body)}</pre>
    ${b.answer ? `<p class="gbk-a">${ic('mail', 's')}<span><b>Réponse de l'hôtel</b> ${esc(b.answer)}</span></p>` : ''}${b.confRef ? `<p class="gbk-a ok">${ic('check', 's')}<span><b>Confirmation n° ${esc(b.confRef)}</b></span></p>` : ''}
    <div class="gbk-x">${b.status === 'a_envoyer' ? `<a class="btn g s" href="${esc(mt)}">${ic('mail', 's')}Ouvrir dans Outlook</a>` : ''}${lateB || b.status === 'envoyee' ? `<a class="btn g s" href="${esc(mr)}">${ic('mail', 's')}Relancer par mail</a>` : ''}<button type="button" class="btn g s" data-gbcp="${esc(b.id)}">${ic('copy', 's')}Copier le texte</button>${t ? `<button type="button" class="btn g s" data-gtrip="${esc(t.id)}">${ic('trips', 's')}Dossier</button>` : ''}</div></div>
    ${open ? `<div class="gfm" style="margin-top:18px"><label class="field"><span>Nouvelle étape</span><select class="inp" name="st">${['envoyee', 'option', 'confirmee', 'refusee', 'annulee'].map((k) => `<option value="${k}" ${k === nx ? 'selected' : ''}>${GC.BSTATUS[k]}</option>`).join('')}</select></label>
     <label class="field"><span>N° de confirmation</span><input class="inp" name="nc" placeholder="Si confirmée" value="${esc(b.confRef || '')}"></label>
     <label class="field"><span>Option jusqu'au</span><input class="inp" type="date" name="ou" value="${esc(b.optionUntil || '')}"></label>
     <label class="field full"><span>Réponse de l'hôtel (facultatif)</span><input class="inp" name="re" placeholder="Ex. chambre vue mer confirmée"></label></div>` : ''}`,
   open ? `<button type="button" class="btn g" data-close>Fermer</button><button class="btn">${ic('check', 's')}Enregistrer</button>` : `<button type="button" class="btn g" data-close>Fermer</button>`, true)}</form>`);
}
function nbSheet(g) {
  const T = A.st().trips.filter((t) => !['termine', 'annule'].includes(t.status)).sort((a, b) => (a.start < b.start ? -1 : 1));
  sheet(`<form id="gf-nb">${sh('Réservations fournisseurs', 'Préparer une demande',
   `<div class="gfm"><label class="field full"><span>Dossier</span><select class="inp" name="vo" required>${T.map((t) => `<option value="${esc(t.id)}">${esc(tclient(t))} · ${esc(t.hotel || '')} · ${fds(t.start)}</option>`).join('')}</select></label>
    <label class="field full"><span>Fournisseur</span><select class="inp" name="fo"><option value="">L'hôtel du dossier</option>${g.suppliers.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(GC.KINDS[s.kind] || '')})</option>`).join('')}</select></label>
    <label class="field full"><span>Demandes particulières</span><textarea class="inp gta" name="de" rows="3" placeholder="Vue mer, lits séparés, arrivée tardive…"></textarea></label></div>`,
   `<button type="button" class="btn g" data-close>Annuler</button><button class="btn">${ic('pen', 's')}Préparer le mail</button>`)}</form>`);
}

/* ======================================================================
   enregistrement des pages
   ====================================================================== */
const ICONS = {
  gsup: '<path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21M15 10h3.5a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19M7.5 8h4M7.5 12h4M7.5 16h4"/>',
  gpct: '<path d="M18.5 5.5l-13 13"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  gbill: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
  gtask: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12.2 2.8 2.8L16.5 9"/>',
  gcalc: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 6.5h7v3h-7zM8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01"/>',
  galert: '<path d="M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.5M12 17.2v.01"/>',
};
const MINE = ['suppliers', 'bookings', 'margins', 'spay', 'groups', 'tasks', 'compta'];
const bkDue = () => { const g = isLive() ? L.g : demo(); if (!g) return 0; return g.bookings.filter((b) => b.status === 'a_envoyer').length + GC.bookingAlerts(g).length; };
const myDue = () => { const g = isLive() ? L.g : demo(); if (!g) return 0; const t0 = T0(); return g.tasks.filter((t) => t.assignee === me().id && t.status !== 'fait' && t.due <= t0).length; };
const lateSp = () => { const g = isLive() ? L.g : demo(); if (!g) return 0; const t0 = T0(); return g.costs.filter((c) => c.due && c.due < t0 && restOf(g, c) > 0.5).length; };

S.register({ id: 'suppliers', label: 'Fournisseurs', icon: 'gsup', group: 'Gestion', kicker: 'Gestion', icons: ICONS,
  title: () => { const g = isLive() ? L.g : demo(), s = supSel && g && supOf(g, supSel); return s ? esc(s.name) : 'Fournisseurs'; },
  tact: () => (supSel ? `<button class="btn g" data-gsup="">${ic('back', 's')}Tous les fournisseurs</button>` : ''),
  view: page((g) => { const s = supSel && supOf(g, supSel); if (supSel && !s) supSel = null; return s ? supDetail(g, s) : supList(g); }) });
S.register({ id: 'bookings', label: 'Demandes hôtels', icon: 'mail', group: 'Gestion', kicker: 'Gestion', title: () => 'Demandes <em>aux hôtels</em>', view: page(bookings), count: bkDue,
  tact: () => (isLive() && !L.g) ? '' : `<button class="btn" data-gnb>${ic('plus', 's')}Nouvelle demande</button>` });
S.register({ id: 'margins', label: 'Marges', icon: 'gpct', group: 'Gestion', kicker: 'Gestion', title: () => 'Marges <em>et TVA</em>', view: page(margins) });
S.register({ id: 'spay', label: 'Paiements', icon: 'gbill', group: 'Gestion', kicker: 'Gestion', title: () => 'Paiements <em>fournisseurs</em>', view: page(spay), count: lateSp });
S.register({ id: 'groups', label: 'Groupes', icon: 'team', group: 'Gestion', kicker: 'Gestion', title: () => 'Voyages <em>de groupe</em>', view: page(groups) });
S.register({ id: 'tasks', label: 'Tâches', icon: 'gtask', group: 'Gestion', kicker: 'Gestion', title: () => "Tâches <em>de l'équipe</em>", view: page(tasks), count: myDue,
  tact: () => (isLive() && !L.g) ? '' : `<button class="btn g" data-ggen>${ic('bell', 's')}Générer les rappels</button><button class="btn" data-gnt>${ic('plus', 's')}Nouvelle tâche</button>` });
S.register({ id: 'compta', label: 'Comptabilité', icon: 'gcalc', group: 'Gestion', kicker: 'Gestion', title: () => 'Comptabilité', view: page(compta) });

/* ---------- événements (un seul gestionnaire de clics) ---------- */
const onMine = () => MINE.includes(S.view());
document.addEventListener('click', (e) => {
  if (!S.me()) return;
  const b = e.target.closest('[data-gev],[data-gsup],[data-gsk],[data-gsupgo],[data-gtrip],[data-gpay],[data-gmt],[data-gpp],[data-gtk],[data-gtf],[data-gnt],[data-ggen],[data-gck],[data-gcp],[data-gdl],[data-gal],[data-gretry],[data-greset],[data-greset-ok],[data-gbk],[data-gnb],[data-gbcp],[data-gbf],[data-ggo]');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.gtrip) { closeAll(); openTrip(d.gtrip); return; }
  if (d.gsupgo) { supSel = d.gsupgo; closeAll(); if (S.view() === 'suppliers') S.render(); else S.go('suppliers'); scrollTo(0, 0); return; }
  if (d.gretry !== undefined) { L.state = 'idle'; L.err = ''; loadLive(); return; }
  const g = isLive() ? L.g : demo(); if (!g) return;
  if (d.gev) { evSheet(g, d.gev); return; }
  if (d.gbk) { bkSheet(g, d.gbk); return; }
  if (d.gbf) { bkF = bkF === d.gbf && d.gbf !== 'all' ? 'all' : d.gbf; S.render(); return; }
  if (d.ggo) { S.go(d.ggo); scrollTo(0, 0); return; }
  if (d.gnb !== undefined) { nbSheet(g); return; }
  if (d.gbcp) { const x = g.bookings.find((y) => y.id === d.gbcp); if (x && navigator.clipboard) navigator.clipboard.writeText(`${x.subject}\n\n${x.body}`).then(() => toast('Texte copié', 'copy'), () => toast('Copie impossible', 'x')); return; }
  if (d.gpay) { paySheet(g, d.gpay); return; }
  if (d.gmt) { marginSheet(g, d.gmt); return; }
  if (d.gpp) { groupSheet(g, d.gpp, d.gmem); return; }
  if (d.gnt !== undefined) { taskSheet(g); return; }
  if (d.ggen !== undefined) { run('generer_rappels', { jours: 30 }, (r) => { const n = r && (r.crees ?? r.created ?? r.count); return n == null ? 'Rappels générés' : n ? `${plural(n, 'rappel créé', 'rappels créés')} dans les tâches` : 'Aucun nouveau rappel : tout est déjà prévu'; }, b); return; }
  if (d.gtk) { const t = g.tasks.find((x) => x.id === d.gtk); if (!t) return; const fait = t.status !== 'fait'; run('modifier_tache', { tache: t.id, fait }, fait ? 'Tâche faite' : 'Tâche remise à faire', b); return; }
  if (!onMine()) return;
  if (d.gsup !== undefined) { supSel = d.gsup || null; S.render(); scrollTo(0, 0); return; }
  if (d.gsk) { supK = d.gsk; S.render(); return; }
  if (d.gtf) { tkF = d.gtf; S.render(); return; }
  if (d.gck) { if (cp.k !== d.gck) { if (d.gck === 'perso') { const P = period(); cp.from = P.from; cp.to = P.to; } cp.k = d.gck; cp.off = 0; S.render(); } return; }
  if (d.gcp) { cp.off += Number(d.gcp); S.render(); return; }
  if (d.gdl) { const P = period(), R = comptaRows(g, P); if (!R.length) return; if (d.gdl === 'csv') { download(`AGE-ventes-${P.slug}.csv`, GC.toCSV(R)); toast('Export des ventes téléchargé', 'download'); } else { download(`AGE-ecritures-${P.slug}.csv`, GC.toJournal(R)); toast('Écritures comptables téléchargées', 'download'); } return; }
  if (d.gal) { const a = g.allotments.find((x) => x.id === d.gal); if (!a) return; const u = Math.max(0, Math.min(a.rooms, a.used + Number(d.d))); run('modifier_allotement', { allotement: a.id, utilisees: u }, `Allotement : ${u}/${a.rooms} chambres utilisées`, b); return; }
  if (d.greset !== undefined) { sheet(sh('Démonstration', 'Remettre la démo à zéro ?', '<p class="mute">Fournisseurs, coûts, paiements, groupes et tâches de démonstration reviennent à leur état de départ. Les dossiers et les clients ne changent pas.</p>', `<button type="button" class="btn g" data-close>Annuler</button><button type="button" class="btn" data-greset-ok>${ic('refresh', 's')}Remettre à zéro</button>`)); return; }
  if (d.gresetOk !== undefined) { resetDemo(); closeSheet(); supSel = null; S.render(); toast('Démonstration remise à zéro', 'refresh'); }
});
document.addEventListener('keydown', (e) => {
  const r = e.target.closest && e.target.closest('tr[data-gmt],tr[data-gpp]');
  if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); }
});
document.addEventListener('input', (e) => { if (e.target.id === 'gsq') { supQ = e.target.value; S.render(); } });
document.addEventListener('change', (e) => {
  const i = e.target;
  if (i.dataset && i.dataset.gcf) { if (i.value) { cp[i.dataset.gcf] = i.value; if (cp.from && cp.to && cp.from > cp.to) { const x = cp.from; cp.from = cp.to; cp.to = x; } S.render(); } return; }
  if (i.id === 'gf-gp-p') { const o = i.selectedOptions[0], f = i.form; if (o && f) f.m.value = Number(o.dataset.rest) || ''; }
});
document.addEventListener('submit', async (e) => {
  const f = e.target; if (!f.id || !f.id.startsWith('gf-')) return;
  e.preventDefault();
  const btn = f.querySelector('button:not([type=button])');
  if (f.id === 'gf-nb') {
    const args = { voyage: f.vo.value }; if (f.fo.value) args.fournisseur = f.fo.value; if (f.de.value.trim()) args.demandes = f.de.value.trim();
    const r = await run('demander_reservation', args, 'Demande préparée : relisez-la puis envoyez-la', btn);
    if (r) { closeSheet(); const g = isLive() ? L.g : demo(); if (S.view() !== 'bookings') S.go('bookings'); setTimeout(() => bkSheet(g, r.demande), 60); }
    return;
  }
  if (f.id === 'gf-bk') {
    const st = f.st.value, args = { demande: f.dataset.bk, statut: st };
    if (f.nc.value.trim()) args.numero_confirmation = f.nc.value.trim(); if (f.ou.value) args.option_jusqu_au = f.ou.value; if (f.re.value.trim()) args.reponse = f.re.value.trim();
    if (await run('suivi_reservation', args, st === 'confirmee' ? 'Réservation confirmée' : st === 'envoyee' ? 'Demande notée comme envoyée : relance dans 2 jours' : `Demande : ${GC.BSTATUS[st].toLowerCase()}`, btn)) closeSheet();
    return;
  }
  if (f.id === 'gf-ev') {
    const ti = f.ti.value.trim(); if (!ti) { toast('Donnez un titre', 'x'); return; }
    const args = { fournisseur: f.dataset.sup, type: f.ty.value, titre: ti, date: f.dt.value || undefined };
    if (f.cr.value.trim()) args.compte_rendu = f.cr.value.trim(); if (f.no.value) args.note = Number(f.no.value); if (f.co.value) args.contact = f.co.value; if (f.nx.value) args.prochaine_date = f.nx.value;
    if (await run('noter_echange', args, f.nx.value ? 'Échange noté, rappel créé' : 'Échange noté', btn)) closeSheet();
    return;
  }
  if (f.id === 'gf-pay') {
    const m = Number(f.m.value); if (!(m > 0)) { toast('Indiquez un montant', 'x'); return; }
    if (await run('payer_fournisseur', { cout: f.dataset.cost, montant: m, moyen: f.w.value, ref: f.ref.value.trim() || undefined }, `Paiement de ${eur(m)} enregistré`, btn)) closeSheet();
  } else if (f.id === 'gf-gp') {
    const m = Number(f.m.value); if (!(m > 0)) { toast('Indiquez un montant', 'x'); return; }
    const g = isLive() ? L.g : demo(), mb = g && g.members.find((x) => x.id === f.p.value);
    if (await run('paiement_participant', { voyage: f.dataset.trip, participant: f.p.value, montant: m, moyen: f.w.value }, `${eur(m)} enregistrés pour ${mb ? mb.name.replace(/ \(.*\)$/, '') : 'le participant'}`, btn)) closeSheet();
  } else if (f.id === 'gf-task') {
    const ti = f.ti.value.trim(); if (!ti) { toast('Donnez un titre à la tâche', 'x'); return; }
    const args = { titre: ti, pour: f.po.value, echeance: f.ec.value || iso(addDays(today(), 1)), priorite: f.pr.value };
    if (f.vo.value) args.voyage = f.vo.value; if (f.fo.value) args.fournisseur = f.fo.value; if (f.no.value.trim()) args.notes = f.no.value.trim();
    const who = member(args.pour);
    if (await run('creer_tache', args, who && who.id !== me().id ? `Tâche créée pour ${who.n}` : 'Tâche créée', btn)) closeSheet();
  }
});
}

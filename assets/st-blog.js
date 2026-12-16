/* AGE Studio — Le journal (blog SEO) : articles, score SEO, idées de sujets, éditeur.
   Les règles (score SEO, idées) viennent de blog-core.mjs, partagé avec le serveur MCP :
   le Studio et Claude notent les articles exactement de la même façon.
   Démo : articles locaux (localStorage « age.blog.demo », chargés depuis blog/articles.json).
   Réel : API du serveur MCP (/api/blog, /api/tool), les pages du site se régénèrent toutes seules. */
import * as BC from './blog-core.mjs?v=1612bj';

(function boot(n = 0) {
  if (window.STUDIO && window.AGE) return init(window.STUDIO);
  if (n < 200) setTimeout(() => boot(n + 1), 50);
})();

function init(S) {
const { A, $, ic, esc, toast, sheet, closeAll, plural } = S;
const API = 'https://sdeaihcpcqbqxrrbrxmx.supabase.co/functions/v1/agolfing-mcp/api';
const SITE = 'https://u8tscared.github.io/agolfingexperience/';
const DKEY = 'age.blog.demo';
const liveKey = () => { try { return localStorage.getItem('age.live.key') || ''; } catch (e) { return ''; } };
const isLive = () => !!(A.live && (A.live.on || A.live.wanted));
const MO = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const fd = (s) => { if (!s) return '—'; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return `${d} ${MO[m - 1]} ${y}`; };
const dn = (d) => (A.DEST[d] || {}).n || d;
const img = (s) => !s ? 'img/hero.webp' : /^https?:/.test(s) ? s : `img/${String(s).replace(/\.webp$/, '')}.webp`;
const url = (a) => (isLive() ? SITE : '') + `blog/${a.slug}/`;
const me = () => S.me() || { id: '', n: '' };

/* ---------- données ---------- */
let D = null, L = { arts: null, state: 'idle', err: '' };
async function loadDemo() {
  try { const s = localStorage.getItem(DKEY); if (s) { D = JSON.parse(s); return; } } catch (e) {}
  try { const j = await (await fetch('blog/articles.json?v=1612bj')).json(); D = j.articles; save(); } catch (e) { D = []; }
}
const save = () => { try { localStorage.setItem(DKEY, JSON.stringify(D)); } catch (e) {} };
async function loadLive() {
  if (L.state === 'loading') return; L.state = 'loading';
  try {
    const r = await fetch(`${API}/blog?all=1&key=${encodeURIComponent(liveKey())}`);
    const j = await r.json(); if (!r.ok || j.error) throw new Error(j.error || 'HTTP ' + r.status);
    L.arts = j.articles || []; L.state = 'ok';
  } catch (e) { L.state = 'err'; L.err = e.message; }
  if (S.view() === 'blog') S.render();
}
const arts = () => (isLive() ? L.arts : D) || [];
async function tool(name, args) {
  const r = await fetch(`${API}/tool?key=${encodeURIComponent(liveKey())}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, arguments: args, who: me().id }) });
  const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Erreur'); return j.result;
}

/* ---------- vue ---------- */
let F = 'all', Q = '', SORT = 'date';
const fig = (n, u = '') => `<span class="fig"><span class="nv">${n}</span>${u ? `<span class="cu">${u}</span>` : ''}</span>`;
const tone = (s) => (s >= 85 ? 'ok' : s >= 70 ? 'b' : 'w');
function view() {
  if (isLive() && !L.arts) { if (L.state === 'idle') loadLive(); return L.state === 'err' ? `<div class="card"><div class="empty">Journal injoignable : ${esc(L.err)} <button class="btn g" data-bl-retry>Réessayer</button></div></div>` : `<div class="card"><div class="empty">Chargement du journal…</div></div>`; }
  if (!isLive() && !D) { loadDemo().then(() => S.view() === 'blog' && S.render()); return `<div class="card"><div class="empty">Chargement du journal…</div></div>`; }
  const all = arts().map((a) => ({ a, au: BC.audit(a) }));
  const pub = all.filter((x) => x.a.status === 'publie'), drafts = all.length - pub.length;
  const avg = Math.round(all.reduce((t, x) => t + x.au.score, 0) / Math.max(1, all.length));
  const words = pub.reduce((t, x) => t + x.au.mots, 0), low = all.filter((x) => x.au.score < 75).length;
  const offers = (A.st().offers || []).map((o) => ({ id: o.id, name: o.name, dest: o.dest }));
  const ideas = BC.ideas(arts(), A.DEST, offers);
  const pick = ['saison', 'destination', 'sejour'].map((t) => ideas.find((i) => i.type === t)).filter(Boolean);
  const top = [...pick, ...ideas.filter((i) => !pick.includes(i))].slice(0, 4);
  let rows = all.filter((x) => F === 'all' || (F === 'pub' ? x.a.status === 'publie' : F === 'draft' ? x.a.status !== 'publie' : x.au.score < 75));
  if (Q) { const q = Q.toLowerCase(); rows = rows.filter((x) => (x.a.title + ' ' + (x.a.dest || []).map(dn).join(' ') + ' ' + (x.a.keyword || '')).toLowerCase().includes(q)); }
  rows.sort((p, q) => SORT === 'score' ? p.au.score - q.au.score : String(q.a.date).localeCompare(String(p.a.date)));
  const prompts = [
    top[0] ? `Écris et publie l'article « ${top[0].sujet} » dans le journal, avec des liens vers nos séjours.` : '',
    low ? `Améliore les ${Math.min(low, 5)} articles du journal qui ont le plus faible score SEO, sans changer les faits.` : 'Fais un audit SEO du journal et dis-moi quoi améliorer.',
    `Mets à jour l'article sur l'Algarve avec nos offres spéciales du moment.`,
  ].filter(Boolean);
  return `<div class="bl">
  <section class="kpis bl-k">
   <div class="kpi dk"><span class="lbl">Articles en ligne</span>${fig(pub.length)}<p>${drafts ? `${plural(drafts, 'brouillon')} en attente` : 'Aucun brouillon en attente'}</p></div>
   <div class="kpi"><span class="lbl">Score SEO moyen</span>${fig(avg, '/100')}<p>${low ? `<b>${plural(low, 'article')}</b> sous 75` : 'Tous les articles au-dessus de 75'}</p></div>
   <div class="kpi"><span class="lbl">Mots publiés</span>${fig(words.toLocaleString('fr-FR'))}<p>${plural(new Set(pub.flatMap((x) => x.a.dest || [])).size, 'destination')} couvertes</p></div>
   <div class="kpi"><span class="lbl">Liens vers les séjours</span>${fig(all.reduce((t, x) => t + x.au.liens_sejours, 0))}<p>depuis les articles vers les fiches</p></div>
  </section>
  <div class="bl-2">
   <section class="card bl-cl">
    <div class="card-h"><div><span class="lbl">Avec Claude</span><h3>Le journal <em>se rédige tout seul</em></h3></div></div>
    <p class="bl-p">Claude écrit, publie et met à jour les articles grâce au connecteur de l'agence. À chaque publication, les pages du site, le sitemap et le flux RSS se régénèrent. Demandez-lui par exemple :</p>
    <ul class="bl-pr">${prompts.map((p) => `<li><span>« ${esc(p)} »</span><button class="btn g ib" data-bl-copy="${esc(p)}" aria-label="Copier la demande">${ic('copy', 's')}</button></li>`).join('')}</ul>
   </section>
   <section class="card bl-id">
    <div class="card-h"><div><span class="lbl">À écrire ensuite</span><h3>Idées <em>d'articles</em></h3></div></div>
    ${top.length ? `<ul class="bl-ideas">${top.map((i) => `<li><div><b>${esc(i.sujet)}</b><span>${esc(i.pourquoi)}</span></div><button class="btn g" data-bl-idea="${esc(JSON.stringify(i))}">${ic('plus', 's')}Brouillon</button></li>`).join('')}</ul>` : '<div class="empty">Toutes les destinations et tous les mois sont couverts.</div>'}
   </section>
  </div>
  <section class="card bl-list">
   <div class="bl-bar">
    <div class="bl-tabs" role="tablist">${[['all', 'Tous', all.length], ['pub', 'En ligne', pub.length], ['draft', 'Brouillons', drafts], ['low', 'À améliorer', low]].map(([k, l, n]) => `<button role="tab" aria-selected="${F === k}" data-bl-f="${k}">${l} <small>${n}</small></button>`).join('')}</div>
    <input class="inp bl-q" type="search" placeholder="Rechercher un article, une destination…" value="${esc(Q)}" data-bl-q>
    <button class="btn g" data-bl-sort>${SORT === 'score' ? 'Trier par date' : 'Trier par score'}</button>
   </div>
   ${rows.length ? `<ul class="bl-rows">${rows.map(({ a, au }) => `<li class="bl-r">
     <span class="bl-th"><img src="${esc(img(a.cover))}" alt="" loading="lazy"></span>
     <div class="bl-t"><button class="bl-n" data-bl-ed="${esc(a.slug)}">${esc(a.title)}</button>
      <span>${esc(BC.CATS[a.category] || '')}${(a.dest || []).length ? ' · ' + esc((a.dest || []).slice(0, 3).map(dn).join(', ')) + ((a.dest || []).length > 3 ? '…' : '') : ''} · ${fd(a.date)}${a.updated && a.updated !== a.date ? ` · mis à jour le ${fd(a.updated)}` : ''} · ${au.mots} mots</span></div>
     <div class="bl-s ${tone(au.score)}" title="${esc(au.todo.join(' '))}"><b>${au.score}</b><span class="gbar"><i style="width:${au.score}%"></i></span></div>
     <span class="pill ${a.status === 'publie' ? 'b' : ''}">${a.status === 'publie' ? 'En ligne' : 'Brouillon'}</span>
     <div class="bl-a"><a class="btn g ib" href="${esc(url(a))}" target="_blank" rel="noopener" aria-label="Voir l'article">${ic('eye', 's')}</a><button class="btn g" data-bl-ed="${esc(a.slug)}">Modifier</button></div>
    </li>`).join('')}</ul>` : `<div class="empty">Aucun article.</div>`}
  </section></div>`;
}

/* ---------- éditeur ---------- */
let ED = null;
function editor(a) {
  ED = a ? { ...a } : { slug: '', title: '', description: '', category: 'destinations', dest: [], offers: [], keyword: '', body: '## \n\n## Questions fréquentes\n\n### \n', status: 'brouillon', _new: true };
  const e = ED, au = BC.audit(e);
  const DS = Object.entries(A.DEST).sort((x, y) => x[1].n.localeCompare(y[1].n, 'fr'));
  sheet(`<form id="bl-ed">${`<div class="g-wide bl-w"><div class="sh-h"><div><span class="lbl">Le journal${e._new ? ' · nouvel article' : ` · ${e.status === 'publie' ? 'en ligne' : 'brouillon'}`}</span><h3>${e._new ? 'Nouvel <em>article</em>' : esc(e.title)}</h3></div><button type="button" class="btn g ib" data-close aria-label="Fermer">${ic('x', 's')}</button></div>
  <div class="sh-b"><div class="bl-ew">
   <div class="frm">
    <label class="f full"><span>Titre <small data-bl-c="title">${e.title.length} car.</small></span><input class="inp" name="title" value="${esc(e.title)}" required></label>
    <label class="f full"><span>Description pour Google <small data-bl-c="description">${(e.description || '').length} car.</small></span><textarea class="inp" name="description" rows="2">${esc(e.description || '')}</textarea></label>
    <label class="f"><span>Expression clé</span><input class="inp" name="keyword" value="${esc(e.keyword || '')}" placeholder="golf algarve"></label>
    <label class="f"><span>Catégorie</span><select class="inp" name="category">${Object.entries(BC.CATS).map(([k, v]) => `<option value="${k}" ${k === e.category ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="f full"><span>Destinations</span><select class="inp" name="dest" multiple size="4">${DS.map(([k, v]) => `<option value="${k}" ${(e.dest || []).includes(k) ? 'selected' : ''}>${esc(v.n)}</option>`).join('')}</select></label>
    <label class="f full"><span>Texte (markdown : ## intertitre, [nom](hotel:id) vers un séjour, [titre](article:slug) vers un article)</span><textarea class="inp bl-body" name="body" rows="14">${esc(e.body || '')}</textarea></label>
   </div>
   <aside class="bl-au"><span class="lbl">Score SEO</span><div class="bl-sc ${tone(au.score)}" data-bl-score><b>${au.score}</b><small>/100</small></div><ul data-bl-todo>${todo(au)}</ul></aside>
  </div></div>
  <div class="sh-f">${e._new ? '' : `<button type="button" class="btn g bl-del" data-bl-del="${esc(e.slug)}">${ic('trash', 's')}Supprimer</button>`}<button type="button" class="btn g" data-close>Annuler</button>
   <button class="btn g" type="submit" name="go" value="draft">${e.status === 'publie' && !e._new ? 'Dépublier' : 'Enregistrer le brouillon'}</button><button class="btn" type="submit" name="go" value="pub">${ic('check', 's')}${e.status === 'publie' && !e._new ? 'Mettre à jour' : 'Publier'}</button></div></div>`}</form>`);
}
const todo = (au) => au.todo.length ? au.todo.map((t) => `<li>${esc(t)}</li>`).join('') : '<li class="ok">Rien à corriger : article prêt pour Google.</li>';
function readForm(f) {
  return { title: f.title.value.trim(), description: f.description.value.trim(), keyword: f.keyword.value.trim(), category: f.category.value, dest: [...f.dest.selectedOptions].map((o) => o.value), body: f.body.value };
}
document.addEventListener('input', (e) => {
  const f = e.target.closest('#bl-ed'); if (!f || !ED) return;
  const x = { ...ED, ...readForm(f) }, au = BC.audit(x);
  const sc = $('[data-bl-score]', f); sc.className = `bl-sc ${tone(au.score)}`; sc.querySelector('b').textContent = au.score;
  $('[data-bl-todo]', f).innerHTML = todo(au);
  ['title', 'description'].forEach((k) => { const c = $(`[data-bl-c="${k}"]`, f); c && (c.textContent = `${x[k].length} car.`); });
});
document.addEventListener('input', (e) => { if (e.target.matches('[data-bl-q]')) { Q = e.target.value; const p = e.target.selectionStart; S.render(); const i = $('[data-bl-q]'); if (i) { i.focus(); i.setSelectionRange(p, p); } } });
document.addEventListener('submit', async (e) => {
  const f = e.target; if (f.id !== 'bl-ed') return; e.preventDefault();
  const pub = (e.submitter && e.submitter.value) === 'pub', x = readForm(f);
  if (!x.title || !x.body.trim()) { toast('Il faut un titre et un texte', 'x'); return; }
  try {
    if (isLive()) {
      const args = { titre: x.title, description: x.description, mot_cle: x.keyword, categorie: x.category, destinations: x.dest, contenu: x.body, publier: pub };
      if (!ED._new) args.slug = ED.slug;
      await tool('rediger_article', args); L.arts = null; L.state = 'idle';
    } else {
      const t = new Date().toISOString().slice(0, 10);
      if (ED._new) { const slug = BC.slugify(x.title); if (D.some((a) => a.slug === slug)) { toast('Un article porte déjà ce titre', 'x'); return; } D.unshift({ ...x, slug, date: t, updated: t, offers: [], tags: [], author: me().n || "L'équipe A Golfing Experience", status: pub ? 'publie' : 'brouillon' }); }
      else { const a = D.find((y) => y.slug === ED.slug); Object.assign(a, x, { updated: t, status: pub ? 'publie' : 'brouillon' }); }
      save();
    }
    closeAll(); toast(pub ? (isLive() ? 'Article en ligne : le site se met à jour' : 'Article publié (démo)') : 'Brouillon enregistré'); S.render();
  } catch (err) { toast(err.message, 'x'); }
}, true);
document.addEventListener('click', async (e) => {
  if (!S.me()) return;
  const b = e.target.closest('[data-bl-ed],[data-bl-f],[data-bl-sort],[data-bl-copy],[data-bl-idea],[data-bl-new],[data-bl-del],[data-bl-retry],[data-bl-reset]'); if (!b) return;
  const d = b.dataset;
  if (d.blEd) { const a = arts().find((x) => x.slug === d.blEd); if (a) editor(a); return; }
  if (d.blF) { F = d.blF; S.render(); return; }
  if (d.blSort !== undefined) { SORT = SORT === 'score' ? 'date' : 'score'; S.render(); return; }
  if (d.blRetry !== undefined) { L.state = 'idle'; S.render(); return; }
  if (d.blNew !== undefined) { editor(null); return; }
  if (d.blCopy) { try { await navigator.clipboard.writeText(d.blCopy); toast('Demande copiée : collez-la dans Claude'); } catch (err) { toast('Copie impossible', 'x'); } return; }
  if (d.blIdea) { const i = JSON.parse(d.blIdea); editor(null); const f = $('#bl-ed'); f.title.value = i.sujet.replace(/^Guide golf : (.+)$/, 'Golf : $1, le guide complet').replace(/^Mettre en avant (.+)$/, '$1 : notre avis'); f.keyword.value = i.mot_cle || ''; if (i.type === 'saison') f.category.value = 'saisons'; if (i.destination) [...f.dest.options].forEach((o) => (o.selected = o.value === i.destination)); if (i.offre) f.body.value = `## \n\nVoir [la fiche](hotel:${i.offre}).\n\n## Questions fréquentes\n\n### \n`; f.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (d.blDel) {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.innerHTML = `${ic('trash', 's')}Confirmer la suppression`; return; }
    try {
      if (isLive()) { await tool('supprimer_article', { slug: d.blDel, confirmer: true }); L.arts = null; L.state = 'idle'; }
      else { D = D.filter((a) => a.slug !== d.blDel); save(); }
      closeAll(); toast('Article supprimé'); S.render();
    } catch (err) { toast(err.message, 'x'); }
  }
});
document.addEventListener('submit', (e) => { if (e.target.matches('[data-bl-q-form]')) e.preventDefault(); });

S.register({ id: 'blog', label: 'Le journal', icon: 'gblog', group: 'Site', kicker: 'Site',
  icons: { gblog: '<path d="M5 3.5h10.5L19 7v13.5H5z"/><path d="M15 3.5V7.5h4M8.5 11h7M8.5 14.5h7M8.5 18h4"/>', copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>', trash: '<path d="M4 6.5h16M9.5 6.5V4h5v2.5M6.5 6.5l1 14h9l1-14"/>' },
  title: () => 'Le journal <em>du site</em>',
  tact: () => `<a class="btn g" href="${isLive() ? SITE : ''}blog/" target="_blank" rel="noopener">${ic('eye', 's')}Voir le journal</a><button class="btn" data-bl-new>${ic('plus', 's')}Nouvel article</button>`,
  count: () => { const a = arts(); return a.filter((x) => x.status !== 'publie').length; },
  view });
A.on && A.on(() => { if (isLive() && S.view() === 'blog' && L.state === 'ok') { /* rechargement doux quand Claude écrit */ L.state = 'idle'; loadLive(); } });
}

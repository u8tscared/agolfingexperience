#!/usr/bin/env node
// Journal (blog SEO) d'A Golfing Experience : génère les pages statiques du blog.
//
//   node tools/build-blog.mjs              articles de blog/src/*.md
//   node tools/build-blog.mjs --api URL    + articles publiés en direct (Claude via le serveur MCP) : ils priment
//
// Produit : blog/index.html, blog/<slug>/index.html, blog/categorie/<c>/index.html,
// blog/destination/<d>/index.html, blog/articles.json, blog/feed.xml, sitemap.xml, robots.txt.
// Chaque article : balises title/description/canonical/Open Graph/Twitter, JSON-LD BlogPosting,
// BreadcrumbList et FAQPage (section « Questions fréquentes »), maillage vers les hôtels et destinations.
// Le Studio et le serveur MCP lisent blog/articles.json (articles d'origine) ; le serveur garde ensuite
// les articles dans la table age_entities (kind = 'article').

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "blog/config.json"), "utf8"));
const SITE = CFG.site.replace(/\/?$/, "/");
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };

/* ---------- catalogue (offres, destinations) lu dans assets/store.js ---------- */
function loadStore() {
  const ls = {};
  const ctx = {
    localStorage: { getItem: (k) => ls[k] ?? null, setItem: (k, v) => (ls[k] = v), removeItem: () => {} },
    document: { addEventListener() {}, querySelector() { return null; }, createElement() { return { style: {} }; } },
    addEventListener() {}, BroadcastChannel: class { postMessage() {} }, location: { search: "", hash: "", href: "" },
    console, setTimeout, clearTimeout, Date, Math, JSON, Intl,
  };
  ctx.window = ctx; ctx.self = ctx; ctx.sessionStorage = ctx.localStorage;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/store.js"), "utf8"), ctx);
  const A = ctx.AGE;
  return { offers: A.st().offers, DEST: A.DEST };
}
const { offers: OFFERS, DEST } = loadStore();
const offer = (id) => OFFERS.find((o) => o.id === id);
const imgUrl = (s, abs = false) => !s ? "" : /^https?:/.test(s) ? s : (abs ? SITE : "{R}") + "img/" + s.replace(/\.webp$/, "") + ".webp";

/* ---------- lecture des articles ---------- */
const CATS = CFG.categories; // { id: { n, t } }
const slugify = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function parseMd(file) {
  const raw = fs.readFileSync(file, "utf8").replace(/\r/g, "");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error("En-tête manquant : " + file);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const k = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!k) continue;
    let v = k[2].trim();
    if (/^\[.*\]$/.test(v)) v = JSON.parse(v);
    else v = v.replace(/^"(.*)"$/, "$1");
    meta[k[1]] = v;
  }
  return { slug: path.basename(file, ".md"), ...meta, body: m[2].trim() };
}
function norm(a) {
  const x = { ...a };
  x.slug = slugify(x.slug || x.title);
  x.dest = [].concat(x.dest || []).filter(Boolean);
  x.offers = [].concat(x.offers || []).filter(Boolean);
  x.tags = [].concat(x.tags || []).filter(Boolean);
  x.category = CATS[x.category] ? x.category : "destinations";
  x.status = x.status || "publie";
  x.date = String(x.date || new Date().toISOString()).slice(0, 10);
  x.updated = String(x.updated || x.date).slice(0, 10);
  x.author = x.author || "L'équipe A Golfing Experience";
  if (!x.cover) { const o = offer(x.offers[0]); x.cover = o ? o.img : (DEST[x.dest[0]] || {}).img || "hero"; }
  return x;
}
let ARTS = fs.readdirSync(path.join(ROOT, "blog/src")).filter((f) => f.endsWith(".md")).map((f) => norm(parseMd(path.join(ROOT, "blog/src", f))));
const ORIGIN = ARTS.map((a) => ({ ...a }));

const api = arg("--api");
if (api) {
  try {
    const r = await fetch(api);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json(), live = j.articles || [], gone = new Set((j.retires || []).map(slugify));
    const bySlug = new Map(ARTS.map((a) => [a.slug, a]));
    for (const l of live) bySlug.set(slugify(l.slug), norm(l));
    // un article supprimé ou dépublié en direct disparaît aussi des pages statiques
    ARTS = [...bySlug.values()].filter((a) => !gone.has(a.slug) || live.some((l) => slugify(l.slug) === a.slug));
    console.log(`API : ${live.length} articles en direct`);
  } catch (e) { console.warn("API injoignable, articles du dépôt seulement :", e.message); }
}
ARTS = ARTS.filter((a) => a.status === "publie").sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

/* ---------- markdown → HTML (sous-ensemble : titres, listes, citations, gras, italique, liens) ---------- */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function link(href) {
  let m;
  if ((m = href.match(/^hotel:(.+)$/))) return `{R}index.html#hotel-${m[1]}`;
  if ((m = href.match(/^article:(.+)$/))) return `{R}blog/${m[1]}/`;
  if ((m = href.match(/^dest:(.+)$/))) return `{R}blog/destination/${m[1]}/`;
  if (href === "devis") return "{R}index.html#devis";
  return href;
}
function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, h) => {
      const u = link(h.replace(/&amp;/g, "&"));
      const ext = /^https?:/.test(u);
      return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`;
    });
}
function md(src) {
  const out = [], toc = [], faq = [];
  const lines = src.split("\n");
  let i = 0, inFaq = false, q = null;
  const para = [];
  const flush = () => { if (para.length) { const t = para.join(" "); out.push(`<p>${inline(t)}</p>`); if (q) q.a.push(t); para.length = 0; } };
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if (!l.trim()) { flush(); i++; continue; }
    if ((m = l.match(/^(#{2,3})\s+(.*)$/))) {
      flush();
      const lvl = m[1].length, t = m[2].trim(), id = slugify(t);
      if (lvl === 2) { inFaq = /questions fr[ée]quentes/i.test(t); q = null; toc.push({ id, t }); }
      if (lvl === 3 && inFaq) { q = { q: t, a: [] }; faq.push(q); }
      out.push(`<h${lvl} id="${id}">${inline(t)}</h${lvl}>`);
      i++; continue;
    }
    if (/^>\s?/.test(l)) {
      flush(); const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote><p>${inline(buf.join(" "))}</p></blockquote>`); continue;
    }
    if (/^(-|\d+\.)\s+/.test(l)) {
      flush(); const ol = /^\d+\./.test(l), buf = [];
      while (i < lines.length && /^(-|\d+\.)\s+/.test(lines[i])) buf.push(lines[i++].replace(/^(-|\d+\.)\s+/, ""));
      if (q) q.a.push(buf.join(" ; "));
      out.push(`<${ol ? "ol" : "ul"}>${buf.map((b) => `<li>${inline(b)}</li>`).join("")}</${ol ? "ol" : "ul"}>`); continue;
    }
    para.push(l.trim()); i++;
  }
  flush();
  const strip = (s) => s.replace(/\*\*|\*/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  return { html: out.join("\n"), toc, faq: faq.map((f) => ({ q: strip(f.q), a: strip(f.a.join(" ")) })) };
}
const words = (s) => (s.match(/[\p{L}\p{N}’']+/gu) || []).length;

/* ---------- gabarits ---------- */
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const fdate = (s) => { const [y, m, d] = s.split("-").map(Number); return `${d} ${MOIS[m - 1]} ${y}`; };
const eur = (n) => Math.round(n).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " €";
const ARROW = `<svg class="arrow" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 7h12M8 2l5 5-5 5"/></svg>`;
const dn = (d) => (DEST[d] || {}).n || d;

function head({ R, title, desc, url, img, type = "website", ld = [], extra = "" }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:site_name" content="A Golfing Experience">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@GolfingExp">
<meta name="theme-color" content="#042662">
${extra}<link rel="alternate" type="application/rss+xml" title="Le journal A Golfing Experience" href="${SITE}blog/feed.xml">
<link rel="icon" href="${R}img/app-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&family=Taviraj:ital,wght@0,300;0,400;0,500;1,300&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${R}assets/blog.css?v=${CFG.v}">
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head>
<body>
<a class="skip" href="#main">Aller au contenu</a>
<header class="bh">
  <a class="bl" href="${R}index.html" aria-label="A Golfing Experience, accueil"><img src="${R}img/logo.png" alt="A Golfing Experience" width="170" height="44"></a>
  <nav aria-label="Principal">
    <a href="${R}index.html#offres">Offres</a><a href="${R}index.html#sejours">Séjours</a><a href="${R}index.html#destinations">Destinations</a><a href="${R}blog/" aria-current="${type === "article" ? "false" : "page"}">Le journal</a>
  </nav>
  <a class="bc" href="${R}index.html#devis">Devis express</a>
</header>
<main id="main">`;
}
function foot(R) {
  const cats = Object.entries(CATS).map(([k, c]) => `<li><a href="${R}blog/categorie/${k}/">${esc(c.n)}</a></li>`).join("");
  const dests = [...new Set(ARTS.flatMap((a) => a.dest))].sort((a, b) => dn(a).localeCompare(dn(b), "fr")).map((d) => `<li><a href="${R}blog/destination/${d}/">Golf ${esc(prep(d))}</a></li>`).join("");
  return `</main>
<section class="bcta">
  <div class="in">
    <p class="eyebrow">Sur mesure</p>
    <h2>Une destination en tête, <em>ou seulement des dates&nbsp;?</em></h2>
    <p>Un conseiller vous répond du lundi au vendredi, de 9h à 18h, et vous envoie un devis exact sous 24 heures.</p>
    <div class="ba"><a class="btn w" href="${R}index.html#devis">Demander un devis <i>${ARROW}</i></a><a class="btn o" href="tel:+33478394820">04 78 39 48 20</a></div>
  </div>
</section>
<footer class="bf">
  <div class="in">
    <div class="bfc">
      <div><img src="${R}img/logo-w.png" alt="A Golfing Experience" width="170" height="44" loading="lazy"><p>Voyages de golf sur mesure, depuis trente ans. Lyon et Buckinghamshire.</p></div>
      <div><h4>Le journal</h4><ul>${cats}</ul></div>
      <div><h4>Destinations</h4><ul class="c2">${dests}</ul></div>
    </div>
    <p class="bfl">© ${new Date().getFullYear()} A Golfing Experience · <a href="${R}index.html">Accueil</a> · <a href="${R}blog/feed.xml">Flux RSS</a></p>
  </div>
</footer>
</body>
</html>
`;
}
const prep = (d) => { const x = DEST[d]; if (!x) return d; const p = x.pre || "à"; return p.endsWith("'") ? `${p}${x.n}` : `${p} ${x.n}`; };

function card(a, R, big = false) {
  return `<article class="ac${big ? " big" : ""}"><a href="${R}blog/${a.slug}/">
  <figure><img src="${imgUrl(a.cover).replace("{R}", R)}" alt="" loading="lazy"></figure>
  <div><p class="k">${esc(CATS[a.category].n)}${a.dest[0] ? ` · ${esc(dn(a.dest[0]))}` : ""}</p><h3>${esc(a.title)}</h3>${big ? `<p class="d">${esc(a.description)}</p>` : ""}<p class="m"><time datetime="${a.date}">${fdate(a.date)}</time> · ${a.minutes} min de lecture</p></div>
</a></article>`;
}
function offerCard(o, R) {
  return `<a class="oc" href="${R}index.html#hotel-${o.id}"><figure><img src="${imgUrl(o.img).replace("{R}", R)}" alt="" loading="lazy"></figure><div><p class="k">${esc(dn(o.dest))}</p><h3>${esc(o.name)}</h3><p>${o.nights} nuits · ${esc(o.golf)} · ${esc(String(o.board).toLowerCase())}</p><p class="px">dès <b>${eur(o.price)}</b> / pers.</p></div></a>`;
}
const crumbsLd = (items) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: u })) });
const ORG = { "@type": "TravelAgency", name: "A Golfing Experience", url: SITE, telephone: "+33478394820", logo: SITE + "img/logo.png", address: { "@type": "PostalAddress", addressLocality: "Lyon", addressCountry: "FR" } };

/* ---------- génération ---------- */
const OUT = path.join(ROOT, "blog");
const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
// nettoie les anciennes pages générées (pas les sources ni la configuration)
for (const d of fs.readdirSync(OUT)) {
  const p = path.join(OUT, d);
  if (["src", "config.json"].includes(d)) continue;
  fs.rmSync(p, { recursive: true, force: true });
}

for (const a of ARTS) { const r = md(a.body); a.html = r.html; a.toc = r.toc; a.faq = r.faq; a.words = words(a.body); a.minutes = Math.max(2, Math.round(a.words / 220)); }

function related(a) {
  return ARTS.filter((b) => b !== a).map((b) => ({ b, s: b.dest.filter((d) => a.dest.includes(d)).length * 3 + (b.category === a.category ? 1 : 0) + b.tags.filter((t) => a.tags.includes(t)).length }))
    .sort((x, y) => y.s - x.s || y.b.date.localeCompare(x.b.date)).slice(0, 3).map((x) => x.b);
}

for (const a of ARTS) {
  const R = "../../", url = `${SITE}blog/${a.slug}/`;
  const cover = imgUrl(a.cover, true);
  const offs = [...new Set([...a.offers, ...OFFERS.filter((o) => a.dest.includes(o.dest)).map((o) => o.id)])].map(offer).filter(Boolean).slice(0, 4);
  const ld = [
    { "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description: a.description, image: [cover], datePublished: a.date, dateModified: a.updated,
      author: { "@type": "Organization", name: a.author, url: SITE }, publisher: ORG, mainEntityOfPage: url, inLanguage: "fr-FR", wordCount: a.words,
      articleSection: CATS[a.category].n, keywords: [a.keyword, ...a.tags].filter(Boolean).join(", "),
      about: a.dest.map((d) => ({ "@type": "Place", name: dn(d), address: { "@type": "PostalAddress", addressCountry: (DEST[d] || {}).country } })) },
    crumbsLd([["Accueil", SITE], ["Le journal", SITE + "blog/"], [CATS[a.category].n, `${SITE}blog/categorie/${a.category}/`], [a.title, url]]),
  ];
  if (a.faq.length) ld.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: a.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  const extra = `<meta property="article:published_time" content="${a.date}">\n<meta property="article:modified_time" content="${a.updated}">\n<meta property="article:section" content="${esc(CATS[a.category].n)}">\n`;
  const html = head({ R, title: `${a.seo_title || a.title} | A Golfing Experience`, desc: a.description, url, img: cover, type: "article", ld, extra }) + `
<article class="ar">
  <header class="ah">
    <nav class="cr" aria-label="Fil d'Ariane"><a href="${R}index.html">Accueil</a><span>/</span><a href="${R}blog/">Le journal</a><span>/</span><a href="${R}blog/categorie/${a.category}/">${esc(CATS[a.category].n)}</a></nav>
    <p class="eyebrow">${esc(CATS[a.category].n)}${a.dest.length ? " · " + a.dest.map((d) => `<a href="${R}blog/destination/${d}/">${esc(dn(d))}</a>`).join(", ") : ""}</p>
    <h1>${esc(a.title)}</h1>
    <p class="lead">${esc(a.description)}</p>
    <p class="m">Par ${esc(a.author)} · <time datetime="${a.date}">${fdate(a.date)}</time>${a.updated !== a.date ? ` · mis à jour le <time datetime="${a.updated}">${fdate(a.updated)}</time>` : ""} · ${a.minutes} min de lecture</p>
  </header>
  <figure class="acv"><img src="${imgUrl(a.cover).replace("{R}", R)}" alt="${esc(a.cover_alt || a.title)}" fetchpriority="high"></figure>
  <div class="ab">
    ${a.toc.length > 2 ? `<aside class="toc" aria-label="Sommaire"><p>Sommaire</p><ol>${a.toc.map((t) => `<li><a href="#${t.id}">${esc(t.t)}</a></li>`).join("")}</ol></aside>` : "<aside></aside>"}
    <div class="ax">
${a.html.replace(/\{R\}/g, R)}
    </div>
  </div>
</article>
${offs.length ? `<section class="so"><div class="in"><p class="eyebrow">Nos séjours ${a.dest.length === 1 ? esc(prep(a.dest[0])) : "liés à cet article"}</p><h2>Partir <em>avec nous</em></h2><div class="og">${offs.map((o) => offerCard(o, R)).join("")}</div></div></section>` : ""}
<section class="sr2"><div class="in"><p class="eyebrow">À lire aussi</p><div class="ag">${related(a).map((b) => card(b, R)).join("")}</div></div></section>
` + foot(R);
  write(path.join(OUT, a.slug, "index.html"), html);
}

function listPage({ R, url, title, h1, intro, list, eyebrow, active, offs = [], more = "" }) {
  const tabs = `<nav class="tabs" aria-label="Catégories"><a href="${R}blog/"${!active ? ' aria-current="page"' : ""}>Tous les articles</a>${Object.entries(CATS).map(([k, c]) => `<a href="${R}blog/categorie/${k}/"${active === k ? ' aria-current="page"' : ""}>${esc(c.n)}</a>`).join("")}</nav>`;
  const ld = [{ "@context": "https://schema.org", "@type": "CollectionPage", name: h1.replace(/<[^>]+>/g, ""), description: intro, url, publisher: ORG,
    mainEntity: { "@type": "ItemList", itemListElement: list.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}blog/${a.slug}/`, name: a.title })) } }];
  return head({ R, title, desc: intro, url, img: SITE + "img/hero.webp", ld }) + `
<section class="lh"><div class="in"><p class="eyebrow">${eyebrow}</p><h1>${h1}</h1><p class="lead">${esc(intro)}</p>${more}${tabs}</div></section>
<section class="ls"><div class="in"><div class="ag">${list.map((a, i) => card(a, R, !active && i === 0)).join("")}</div></div></section>
${offs.length ? `<section class="so"><div class="in"><p class="eyebrow">Nos séjours</p><h2>Partir <em>avec nous</em></h2><div class="og">${offs.map((o) => offerCard(o, R)).join("")}</div></div></section>` : ""}
` + foot(R);
}

write(path.join(OUT, "index.html"), listPage({ R: "../", url: SITE + "blog/", title: "Le journal du golf : destinations, conseils et idées de séjour | A Golfing Experience",
  h1: "Le journal <em>du golf</em>", eyebrow: "Le journal", intro: CFG.intro, list: ARTS }));
for (const [k, c] of Object.entries(CATS)) {
  const list = ARTS.filter((a) => a.category === k);
  write(path.join(OUT, "categorie", k, "index.html"), listPage({ R: "../../../", url: `${SITE}blog/categorie/${k}/`, title: `${c.n} : le journal du golf | A Golfing Experience`,
    h1: esc(c.n), eyebrow: "Le journal", intro: c.t, list, active: k }));
}
const DESTS = [...new Set(ARTS.flatMap((a) => a.dest))];
for (const d of DESTS) {
  const list = ARTS.filter((a) => a.dest.includes(d)), x = DEST[d] || {};
  write(path.join(OUT, "destination", d, "index.html"), listPage({ R: "../../../", url: `${SITE}blog/destination/${d}/`, title: `Golf ${prep(d)} : guides, parcours et séjours | A Golfing Experience`,
    h1: `Golf <em>${esc(prep(d))}</em>`, eyebrow: `${esc(x.country || "")} · Le journal`, intro: x.t || `Nos articles et nos séjours de golf ${prep(d)}.`, list, active: "-", offs: OFFERS.filter((o) => o.dest === d).slice(0, 8),
    more: `<p class="ba"><a class="btn" href="../../../index.html#destination-${d}">Nos séjours ${esc(prep(d))} <i>${ARROW}</i></a></p>` }));
}

/* ---------- données pour le Studio et le serveur MCP ---------- */
const pub = (a) => ({ slug: a.slug, title: a.title, seo_title: a.seo_title || "", description: a.description, category: a.category, dest: a.dest, offers: a.offers, tags: a.tags, keyword: a.keyword || "",
  cover: a.cover, author: a.author, date: a.date, updated: a.updated, status: a.status, body: a.body, words: a.words, minutes: a.minutes });
write(path.join(OUT, "articles.json"), JSON.stringify({ site: SITE, categories: CATS, articles: ARTS.map(pub), origin: ORIGIN.map((a) => a.slug) }, null, 1));

/* ---------- flux RSS, sitemap, robots ---------- */
const x = (s) => esc(s).replace(/&#39;/g, "'");
write(path.join(OUT, "feed.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Le journal A Golfing Experience</title><link>${SITE}blog/</link><language>fr-FR</language>
<description>${x(CFG.intro)}</description>
<atom:link href="${SITE}blog/feed.xml" rel="self" type="application/rss+xml"/>
${ARTS.slice(0, 30).map((a) => `<item><title>${x(a.title)}</title><link>${SITE}blog/${a.slug}/</link><guid>${SITE}blog/${a.slug}/</guid><pubDate>${new Date(a.date + "T08:00:00Z").toUTCString()}</pubDate><category>${x(CATS[a.category].n)}</category><description>${x(a.description)}</description></item>`).join("\n")}
</channel>
</rss>
`);
const last = ARTS.reduce((m, a) => (a.updated > m ? a.updated : m), "2026-01-01");
const urls = [[SITE, last, "1.0"], [SITE + "blog/", last, "0.8"],
  ...Object.keys(CATS).map((k) => [`${SITE}blog/categorie/${k}/`, last, "0.5"]),
  ...DESTS.map((d) => [`${SITE}blog/destination/${d}/`, last, "0.6"]),
  ...ARTS.map((a) => [`${SITE}blog/${a.slug}/`, a.updated, "0.7"])];
write(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d, p]) => `<url><loc>${u}</loc><lastmod>${d}</lastmod><priority>${p}</priority></url>`).join("\n")}
</urlset>
`);
write(path.join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /doc.html\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`${ARTS.length} articles, ${Object.keys(CATS).length} catégories, ${DESTS.length} destinations, ${urls.length} adresses dans le sitemap.`);

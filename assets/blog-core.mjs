// Le journal (blog SEO) : règles partagées entre AGE Studio (navigateur) et le serveur MCP (Deno).
// Score SEO d'un article, suggestions d'amélioration, idées de sujets non couverts.

export const CATS = {
  destinations: "Destinations",
  saisons: "Où jouer et quand",
  conseils: "Conseils de voyage",
  selections: "Nos sélections",
};
export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

export const slugify = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[’']/g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const nrm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const words = (s) => (String(s ?? "").match(/[\p{L}\p{N}’']+/gu) || []).length;

// structure d'un corps en markdown : titres, liens internes, FAQ
export function parse(body) {
  const b = String(body ?? "");
  const h2 = [...b.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim());
  const faqAt = b.search(/^##\s+questions fr[ée]quentes/im);
  const faq = faqAt < 0 ? [] : [...b.slice(faqAt).matchAll(/^###\s+(.+)$/gm)].map((m) => m[1].trim());
  const hotels = [...new Set([...b.matchAll(/\]\(hotel:([^)\s]+)\)/g)].map((m) => m[1]))];
  const articles = [...new Set([...b.matchAll(/\]\(article:([^)\s]+)\)/g)].map((m) => m[1]))];
  const first = (b.split(/\n\s*\n/).find((p) => p.trim() && !/^#/.test(p.trim())) || "");
  return { h2, faq, hotels, articles, first, words: words(b) };
}

// score sur 100 et liste des points à corriger, dans l'ordre d'impact
export function audit(a) {
  const p = parse(a.body);
  const t = String(a.seo_title || a.title || ""), d = String(a.description || ""), k = nrm(a.keyword).trim();
  const has = (s) => !!k && k.split(/\s+/).filter((w) => w.length > 2).every((w) => nrm(s).includes(w));
  const checks = [
    [10, t.length >= 30 && t.length <= 70, `Titre de ${t.length} caractères : viser 30 à 70.`],
    [10, d.length >= 110 && d.length <= 165, `Description de ${d.length} caractères : viser 120 à 160.`],
    [10, has(t), k ? `Mettre l'expression « ${a.keyword} » dans le titre.` : "Choisir une expression clé (mot_cle)."],
    [5, has(d), `Mettre l'expression clé dans la description.`],
    [5, has(p.first), `Placer l'expression clé dans le premier paragraphe.`],
    [5, p.h2.some(has), `Reprendre l'expression clé dans un intertitre (##).`],
    [15, p.words >= 500, `${p.words} mots : viser au moins 500 (idéal 700 à 1 200).`, p.words >= 350 ? 8 : 0],
    [10, p.h2.length >= 3, `Structurer avec au moins 3 intertitres (##).`],
    [10, p.hotels.length >= 2, `Ajouter des liens vers au moins 2 séjours du catalogue (lien hotel:identifiant).`, p.hotels.length === 1 ? 5 : 0],
    [10, p.articles.length >= 2, `Ajouter des liens vers au moins 2 autres articles (lien article:slug).`, p.articles.length === 1 ? 5 : 0],
    [10, p.faq.length >= 2, `Ajouter une section « Questions fréquentes » avec au moins 2 questions (###) : elle apparaît dans Google.`],
  ];
  let score = 0; const todo = [];
  for (const [pts, ok, msg, part] of checks) { if (ok) score += pts; else { score += part || 0; todo.push(msg); } }
  return { score, todo, mots: p.words, intertitres: p.h2.length, liens_sejours: p.hotels.length, liens_articles: p.articles.length, faq: p.faq.length };
}

// sujets à écrire : destinations et séjours du catalogue sans article, mois sans guide « où jouer »
export function ideas(articles, DEST, offers) {
  const pub = articles.filter((a) => a.status !== "supprime");
  const covered = new Set(pub.flatMap((a) => a.dest || []));
  const linked = new Set(pub.flatMap((a) => [...(a.offers || []), ...parse(a.body).hotels]));
  const out = [];
  for (const [id, d] of Object.entries(DEST || {})) if (!covered.has(id)) out.push({ type: "destination", sujet: `Guide golf : ${d.n}`, destination: id, pourquoi: "Destination du catalogue sans article : page sans contenu pour Google." });
  const months = new Set(pub.filter((a) => a.category === "saisons").map((a) => MOIS.findIndex((m) => nrm(a.title).includes(nrm(m)))));
  const m0 = new Date().getMonth();
  for (let j = 1; j <= 12; j++) { const i = (m0 + j) % 12; if (!months.has(i)) out.push({ type: "saison", sujet: `Où jouer au golf en ${MOIS[i]} ?`, mot_cle: `où jouer au golf en ${MOIS[i]}`, pourquoi: "Recherche saisonnière très fréquente, à publier un mois avant." }); }
  for (const o of offers || []) if (!linked.has(o.id)) out.push({ type: "sejour", sujet: `Mettre en avant ${o.name}`, offre: o.id, destination: o.dest, pourquoi: "Séjour du catalogue cité dans aucun article : aucun lien interne vers sa fiche." });
  return out;
}

// prochain mois à préparer (on publie un guide « où jouer » un mois avant)
export function nextMonth(d = new Date()) { return MOIS[(d.getMonth() + 1) % 12]; }

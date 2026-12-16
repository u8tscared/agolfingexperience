// Le journal (blog SEO) piloté par Claude : rédiger, mettre à jour, publier, auditer les articles du site.
// Stockage : table age_entities (kind = 'article', id = slug), créée au premier besoin comme dans site.ts.
// Au premier appel, les 30 articles d'origine sont chargés depuis blog/articles.json du dépôt.
// Les pages statiques (balises SEO, données structurées, sitemap) sont régénérées par
// tools/build-blog.mjs, qui lit GET /api/blog (public : articles publiés + slugs retirés).

import * as BC from "../../../assets/blog-core.mjs";

type Dep = {
  sql: any; log: (text: string, tripId: string | null, k?: string) => Promise<void>; me: () => { who: string | null; n: string };
  need: (v: unknown, what: string) => string; DEST: Record<string, any>; S: any; str: any; int: any; siteUrl: () => string;
};
const SEED_URL = "https://raw.githubusercontent.com/u8tscared/agolfingexperience/main/blog/articles.json";
const FIELDS = ["title", "seo_title", "description", "category", "dest", "offers", "tags", "keyword", "cover", "author", "date", "updated", "status", "body"];

export function makeBlog(d: Dep) {
  const { sql, log, me, need, S, str, int } = d;
  let ready: Promise<unknown> | null = null;
  const ensure = () => (ready ??= (async () => {
    await sql.unsafe(`
      create table if not exists age_entities (kind text not null, id text not null, data jsonb not null, pos int not null default 0, who text, updated_at timestamptz not null default now(), primary key (kind, id));
      alter table age_entities enable row level security;
      revoke all on age_entities from anon, authenticated;`);
    const seeded = await sql`select 1 from age_entities where kind = 'blog' and id = 'seed'`;
    if (!seeded.length) await seed();
  })().catch((e: any) => { ready = null; throw e; }));

  async function seed() {
    const r = await fetch(Deno.env.get("AGE_BLOG_SEED") ?? SEED_URL);
    if (!r.ok) throw new Error("Articles d'origine introuvables (" + r.status + ")");
    const j = await r.json();
    let pos = 0;
    for (const a of j.articles ?? []) {
      const x: any = {}; for (const k of FIELDS) if (a[k] !== undefined) x[k] = a[k];
      await sql`insert into age_entities (kind, id, data, pos, who) values ('article', ${a.slug}, ${sql.json(x)}, ${pos++}, 'site') on conflict do nothing`;
    }
    await sql`insert into age_entities (kind, id, data) values ('blog', 'seed', ${sql.json({ at: new Date().toISOString(), n: pos })}) on conflict do nothing`;
  }
  async function all() {
    await ensure();
    return (await sql`select id, data, who, updated_at from age_entities where kind = 'article' order by data->>'date' desc, id`)
      .map((r: any) => ({ slug: r.id, ...r.data, who: r.who, modifie_le: r.updated_at }));
  }
  async function one(slug: unknown) {
    const s = BC.slugify(need(slug, "l'article (slug ou titre)"));
    const list = await all();
    const a = list.find((x: any) => x.slug === s) ?? list.find((x: any) => BC.slugify(x.title) === s) ?? list.find((x: any) => x.slug.includes(s));
    if (!a) throw new Error(`Article « ${slug} » introuvable. Appelez articles_blog pour la liste.`);
    return a;
  }
  async function put(a: any) {
    const x: any = {}; for (const k of FIELDS) if (a[k] !== undefined) x[k] = a[k];
    await sql`insert into age_entities (kind, id, data, who) values ('article', ${a.slug}, ${sql.json(x)}, ${me().who})
      on conflict (kind, id) do update set data = excluded.data, who = excluded.who, updated_at = now()`;
    await sql`delete from age_entities where kind = 'blog' and id = ${"retire:" + a.slug}`;
  }
  const today = () => new Date().toISOString().slice(0, 10);
  const url = (slug: string) => `${d.siteUrl().replace(/\/?$/, "/")}blog/${slug}/`;
  const brief = (a: any) => { const au = BC.audit(a); return { slug: a.slug, titre: a.title, statut: a.status === "publie" ? "publié" : "brouillon", categorie: BC.CATS[a.category as keyof typeof BC.CATS] ?? a.category, destinations: a.dest ?? [], date: a.date, mis_a_jour: a.updated, score_seo: au.score, mots: au.mots, adresse: url(a.slug) }; };
  const arr = (v: any) => v === undefined ? undefined : (Array.isArray(v) ? v : String(v).split(",")).map((s: any) => String(s).trim()).filter(Boolean);

  // pour /api/blog (pages statiques, Studio)
  async function publicList(withDrafts = false) {
    const list = await all();
    const retires = (await sql`select id from age_entities where kind = 'blog' and id like 'retire:%'`).map((r: any) => r.id.slice(7));
    return { articles: list.filter((a: any) => withDrafts || a.status === "publie"), retires: [...retires, ...list.filter((a: any) => a.status !== "publie").map((a: any) => a.slug)] };
  }

  async function write(a: any, isNew: boolean) {
    const cur: any = isNew ? { status: "brouillon", date: today(), author: "L'équipe A Golfing Experience", dest: [], offers: [], tags: [] } : await one(a.slug);
    const x: any = { ...cur };
    if (isNew) x.slug = BC.slugify(a.slug || need(a.titre, "le titre"));
    const map: Record<string, string> = { titre: "title", titre_seo: "seo_title", description: "description", contenu: "body", categorie: "category", mot_cle: "keyword", image: "cover", auteur: "author" };
    for (const [k, f] of Object.entries(map)) if (a[k] !== undefined) x[f] = a[k];
    for (const [k, f] of [["destinations", "dest"], ["offres", "offers"], ["tags", "tags"]]) { const v = arr(a[k]); if (v) x[f] = v; }
    if (x.category && !(x.category in BC.CATS)) throw new Error(`Catégorie inconnue : ${x.category}. Choix : ${Object.keys(BC.CATS).join(", ")}.`);
    for (const dd of x.dest ?? []) if (!d.DEST[dd]) throw new Error(`Destination inconnue : ${dd}. Appelez destinations pour les identifiants.`);
    if (a.publier !== undefined) x.status = a.publier ? "publie" : "brouillon";
    if (!isNew) x.updated = today();
    else { x.updated = x.date; if ((await all()).some((y: any) => y.slug === x.slug)) throw new Error(`Un article « ${x.slug} » existe déjà : utilisez slug pour le modifier.`); }
    need(x.title, "le titre"); need(x.body, "le contenu");
    await put(x);
    await log(`${me().n} a ${isNew ? "rédigé" : "mis à jour"} l'article « ${x.title} »${x.status === "publie" ? " (publié)" : " (brouillon)"}`, null, "site");
    const au = BC.audit(x);
    return { ok: true, article: brief(x), score_seo: au.score, a_ameliorer: au.todo, note: x.status === "publie" ? "Publié : les pages du site, le sitemap et le flux RSS se régénèrent automatiquement (au plus tard dans l'heure)." : "Enregistré en brouillon : publier_article pour le mettre en ligne." };
  }

  const DESC_MD = "Contenu en markdown : ## intertitres, ### questions, listes, **gras**, liens. Liens internes : [Nom](hotel:identifiant_offre) vers une fiche séjour, [titre](article:slug) vers un autre article, [texte](dest:identifiant_destination) vers la page destination, [texte](devis) vers la demande de devis. Terminez par « ## Questions fréquentes » et 2 à 4 questions en ### : elles deviennent des données structurées FAQ pour Google.";

  const tools = [
    {
      name: "articles_blog", title: "Articles du journal (blog)", annotations: { readOnlyHint: true, openWorldHint: false },
      description: "Liste les articles du journal du site (blog SEO) avec statut, score SEO sur 100, nombre de mots et adresse ; ou lit un article complet (slug) avec son contenu markdown et les points SEO à améliorer. Filtres : statut, destination, categorie, recherche.",
      inputSchema: S({ slug: str("Pour lire un article en entier"), statut: str("", { enum: ["publie", "brouillon"] }), destination: str("Identifiant de destination, ex. algarve"), categorie: str("", { enum: Object.keys(BC.CATS) }), recherche: str("Mot du titre ou du contenu"), limite: int("Défaut 50") }),
      run: async (a: any) => {
        if (a.slug) { const x = await one(a.slug); const au = BC.audit(x); return { ...brief(x), titre_seo: x.seo_title || "", description: x.description, mot_cle: x.keyword, offres: x.offers, tags: x.tags, image: x.cover, auteur: x.author, contenu: x.body, audit: au }; }
        let list = await all();
        if (a.statut) list = list.filter((x: any) => x.status === a.statut);
        if (a.destination) list = list.filter((x: any) => (x.dest ?? []).includes(a.destination));
        if (a.categorie) list = list.filter((x: any) => x.category === a.categorie);
        if (a.recherche) { const q = String(a.recherche).toLowerCase(); list = list.filter((x: any) => (x.title + " " + x.body).toLowerCase().includes(q)); }
        const rows = list.slice(0, a.limite ?? 50).map(brief);
        const pub = list.filter((x: any) => x.status === "publie");
        return { total: list.length, publies: pub.length, score_moyen: Math.round(list.reduce((t: number, x: any) => t + BC.audit(x).score, 0) / Math.max(1, list.length)), articles: rows };
      },
    },
    {
      name: "rediger_article", title: "Rédiger ou mettre à jour un article", annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      description: "Crée un article du journal (sans slug existant) ou met à jour un article (slug). Écrivez pour des golfeurs francophones, avec des faits vérifiés (parcours, architectes, saisons), sans inventer de prix : les cartes de séjours avec leurs prix s'affichent seules sous l'article. Visez 700 à 1 200 mots, 3 intertitres ou plus, 2 liens hotel: et 2 liens article: au moins, et une FAQ. " + DESC_MD + " Nouvel article : brouillon par défaut, publier=true pour le mettre en ligne. Seuls les champs envoyés changent. Répond avec le score SEO et ce qu'il reste à améliorer.",
      inputSchema: S({
        slug: str("Article à modifier (absent = nouvel article, slug déduit du titre)"), titre: str("Titre H1, 30 à 70 caractères, avec l'expression clé"), titre_seo: str("Titre pour Google s'il doit différer du H1"),
        description: str("Méta-description, 120 à 160 caractères"), contenu: str(DESC_MD), categorie: str("", { enum: Object.keys(BC.CATS) }),
        destinations: { type: "array", items: { type: "string" }, description: "Identifiants de destination (ex. algarve, maroc)" }, offres: { type: "array", items: { type: "string" }, description: "Identifiants des séjours à mettre en avant sous l'article" },
        mot_cle: str("Expression clé visée, ex. golf algarve"), tags: { type: "array", items: { type: "string" } }, image: str("Photo de couverture : URL, ou nom d'image du site (ex. penina). Par défaut celle du premier séjour"), auteur: str(""), publier: { type: "boolean" },
      }),
      run: async (a: any) => write(a, !a.slug),
    },
    {
      name: "publier_article", title: "Publier ou dépublier un article", annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      description: "Met en ligne un brouillon (publier=true, par défaut) ou retire un article du site sans le supprimer (publier=false). Les pages, le sitemap et le flux RSS suivent automatiquement.",
      inputSchema: S({ slug: str(""), publier: { type: "boolean" } }, ["slug"]),
      run: async (a: any) => {
        const x = await one(a.slug); const on = a.publier !== false;
        x.status = on ? "publie" : "brouillon"; if (on && !x.date) x.date = today(); x.updated = today();
        await put(x); await log(`${me().n} a ${on ? "publié" : "dépublié"} l'article « ${x.title} »`, null, "site");
        return { ok: true, article: brief(x) };
      },
    },
    {
      name: "supprimer_article", title: "Supprimer un article", annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      description: "Supprime définitivement un article du journal. Demandez d'abord confirmation à la personne, puis rappelez avec confirmer=true. Préférez publier_article publier=false pour simplement le retirer.",
      inputSchema: S({ slug: str(""), confirmer: { type: "boolean" } }, ["slug"]),
      run: async (a: any) => {
        const x = await one(a.slug);
        if (a.confirmer !== true) return { a_confirmer: true, message: `Supprimer définitivement « ${x.title} » ? Rappelez avec confirmer=true après accord.` };
        await sql`delete from age_entities where kind = 'article' and id = ${x.slug}`;
        await sql`insert into age_entities (kind, id, data) values ('blog', ${"retire:" + x.slug}, ${sql.json({ at: new Date().toISOString(), title: x.title })}) on conflict do nothing`;
        await log(`${me().n} a supprimé l'article « ${x.title} »`, null, "site");
        return { ok: true, supprime: x.slug };
      },
    },
    {
      name: "audit_seo_blog", title: "Audit SEO du journal", annotations: { readOnlyHint: true, openWorldHint: false },
      description: "Audit SEO de tous les articles : score sur 100 par article, points à corriger (titre, description, expression clé, longueur, intertitres, liens internes vers les séjours et les autres articles, FAQ), articles les plus faibles en premier. Utilisez-le avant de mettre à jour les articles avec rediger_article.",
      inputSchema: S({ seuil: int("N'affiche que les articles sous ce score (défaut 100)") }),
      run: async (a: any) => {
        const list = await all();
        const rows = list.map((x: any) => ({ ...brief(x), a_ameliorer: BC.audit(x).todo })).filter((r: any) => r.score_seo < (a.seuil ?? 100)).sort((p: any, q: any) => p.score_seo - q.score_seo);
        return { articles: list.length, score_moyen: Math.round(list.reduce((t: number, x: any) => t + BC.audit(x).score, 0) / Math.max(1, list.length)), a_corriger: rows };
      },
    },
    {
      name: "idees_articles", title: "Idées d'articles à écrire", annotations: { readOnlyHint: true, openWorldHint: false },
      description: "Propose les prochains articles à écrire pour gagner des positions : destinations du catalogue sans article, mois sans guide « où jouer au golf en … » (à publier un mois avant), séjours cités dans aucun article. Ensuite : rediger_article.",
      inputSchema: S({ limite: int("Défaut 12") }),
      run: async (a: any) => {
        const list = await all();
        const offers = (await sql`select id, name, dest from age_offers order by id`.catch(() => [])) as any[];
        const ideas = BC.ideas(list, d.DEST, offers);
        // une idée de chaque type d'abord, puis le reste
        const first = ["saison", "destination", "sejour"].map((t) => ideas.find((i: any) => i.type === t)).filter(Boolean);
        const rest = ideas.filter((i: any) => !first.includes(i));
        return { mois_a_preparer: BC.nextMonth(), idees: [...first, ...rest].slice(0, a.limite ?? 12) };
      },
    },
  ];
  return { tools, publicList, ensure };
}

export const BLOG_INSTRUCTIONS = `
Journal (blog SEO) du site :
- articles_blog liste les articles et leur score SEO ; idees_articles propose les sujets manquants ; audit_seo_blog liste ce qu'il faut corriger.
- rediger_article crée (brouillon par défaut) ou met à jour un article en markdown, avec des liens internes hotel:identifiant et article:slug et une FAQ finale ; publier_article le met en ligne. Les pages, le sitemap et le flux RSS se régénèrent seuls.
- Faits vérifiés seulement (parcours, architectes, saisons, aéroports) ; ne pas écrire de prix dans le texte.`;

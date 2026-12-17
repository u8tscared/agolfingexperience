// AGE WordPress Connecteur : offres spéciales du site agolfingexperience.com.
// Sur leur WordPress (The7 + WPBakery + WPML + ACF + PublishPress Future), une offre spéciale est un « Séjour »
// (type de contenu `sejour`) : un séjour par hôtel et par période, une fiche par langue (FR en €, EN en £,
// fiches EN souvent non reliées à la FR dans WPML). Champs ACF du groupe « Séjours » :
//   ACF_sejour_select_hotel / ACF_sejour_select_golf (relations), ACF_sejour_price (texte « 1170€ » / « £865 »),
//   ACF_sejour_note_prix, ACF_sejour_date (« Séjour du 01/01/27 au 28/02/27 » / « Travel from 02/01/27 to 31/01/27 »),
//   afficher_sur_la_page_daccueil, afficher_sur_pages_pays_regions (vrai/faux).
// Titre = nom de l'hôtel + étoiles, extrait = accroche (« 7 nuits BB + Golf illimité »), contenu = liste à puces WPBakery,
// image mise en avant. Expiration : PublishPress Future repasse la fiche en brouillon à une date donnée.
// Passe par l'API REST WordPress (utilisateur dédié + mot de passe d'application, secrets WP_USER / WP_APP_PASSWORD).
// Écriture : verrouillée tant que WP_WRITE ≠ "on" ; toujours aperçu puis confirmer:true ; photo avant / après au journal.
// Une création se fait TOUJOURS en brouillon ; publier / dépublier / modifier une offre en ligne = action importante.

type Tool = { name: string; title: string; description: string; inputSchema: any; annotations?: any; run: (a: any) => Promise<any> };
const RO = { readOnlyHint: true, openWorldHint: true };
const WR = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
const IMP = { readOnlyHint: false, destructiveHint: true, openWorldHint: true };
const S = (props: Record<string, any>, required: string[] = []) => ({ type: "object", properties: props, required, additionalProperties: false });
const str = (description: string, extra: any = {}) => ({ type: "string", description, ...extra });
const int = (description: string) => ({ type: "integer", description });
const bool = (description: string) => ({ type: "boolean", description });
const ints = (description: string) => ({ type: "array", items: { type: "integer" }, description });
const strs = (description: string) => ({ type: "array", items: { type: "string" }, description });
const LANG = str("Langue de la fiche : fr (prix en €) ou en (prix en £)", { enum: ["fr", "en"] });

const env = (k: string) => (globalThis as any).Deno?.env.get(k) as string | undefined;
const BASE = () => (env("WP_BASE") ?? "https://www.agolfingexperience.com").replace(/\/+$/, "");

export const CHANGED = "⚠️ ATTENTION : le WordPress du site a changé";
const F = {
  hotel: "ACF_sejour_select_hotel", golf: "ACF_sejour_select_golf", prix: "ACF_sejour_price",
  note: "ACF_sejour_note_prix", dates: "ACF_sejour_date", accueil: "afficher_sur_la_page_daccueil", pays: "afficher_sur_pages_pays_regions",
};
const FIELDS = "id,title,status,slug,link,date,modified,excerpt,content,featured_media,acf,publishpress_future_action";

// ---------- API REST ----------
async function api(path: string, o: { method?: string; body?: unknown; query?: Record<string, string | number | undefined> } = {}) {
  const user = env("WP_USER"), pass = env("WP_APP_PASSWORD");
  if (!user || !pass) throw new Error("Connexion WordPress pas encore configurée (secrets WP_USER / WP_APP_PASSWORD à saisir par Marceau).");
  const u = new URL(`${BASE()}/wp-json/wp/v2/${path}`);
  for (const [k, v] of Object.entries(o.query ?? {})) if (v !== undefined && v !== "") u.searchParams.set(k, String(v));
  const r = await fetch(u, {
    method: o.method ?? "GET",
    headers: {
      Authorization: "Basic " + btoa(`${user}:${pass.replace(/\s+/g, "")}`),
      Accept: "application/json", "User-Agent": "AGE WordPress Connecteur (Claude)",
      ...(o.body ? { "Content-Type": "application/json" } : {}),
    },
    body: o.body ? JSON.stringify(o.body) : undefined,
  });
  const text = await r.text();
  let j: any; try { j = JSON.parse(text); } catch { j = null; }
  if (r.status === 401 || r.status === 403) throw new Error(`WordPress refuse l'accès (${r.status}${j?.code ? ` ${j.code}` : ""}) : vérifier l'utilisateur et le mot de passe d'application, et que les mots de passe d'application ne sont pas désactivés par Wordfence.`);
  if (!r.ok) throw new Error(`WordPress a répondu ${r.status} sur ${u.pathname}${j?.message ? ` : ${j.message}` : ""}`);
  if (j === null) throw new Error(`${CHANGED} : réponse non JSON sur ${u.pathname} (pare-feu ou page de maintenance ?).`);
  return { data: j, total: Number(r.headers.get("x-wp-total") ?? 0), pages: Number(r.headers.get("x-wp-totalpages") ?? 1) };
}
const raw = (v: any) => (v && typeof v === "object" && "raw" in v ? v.raw : v ?? "");
const plain = (html: string) => String(html ?? "").replace(/\[[^\]]*\]/g, " ").replace(/<\/li>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
const lines = (html: string) => plain(html).split("\n").map((s) => s.trim()).filter(Boolean);

function checkAcf(p: any) {
  if (!p.acf || Array.isArray(p.acf) || !(F.prix in p.acf)) {
    throw new Error(`Les champs ACF des séjours (prix, dates…) ne sont pas visibles dans l'API REST. Dans WordPress : ACF › Groupes de champs › « Séjours » › Réglages › cocher « Afficher dans l'API REST », puis enregistrer.`);
  }
}

// ---------- dates ----------
const pad = (n: number) => String(n).padStart(2, "0");
function toIso(d: string, m: string, y: string) { const yy = y.length === 2 ? 2000 + Number(y) : Number(y); return `${yy}-${pad(Number(m))}-${pad(Number(d))}`; }
function parseRange(t: string) {
  const m = [...String(t ?? "").matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/g)];
  return { debut: m[0] ? toIso(m[0][1], m[0][2], m[0][3]) : null, fin: m[1] ? toIso(m[1][1], m[1][2], m[1][3]) : m[0] ? toIso(m[0][1], m[0][2], m[0][3]) : null };
}
const short = (iso: string) => { const [y, m, d] = iso.split("-"); return `${d}/${m}/${y.slice(2)}`; };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dateText = (lang: string, debut: string, fin: string) => lang === "en" ? `Travel from ${short(debut)} to ${short(fin)}` : `Séjour du ${short(debut)} au ${short(fin)}`;
const priceText = (lang: string, v: string | number) => {
  const s = String(v).trim();
  if (/[€£]/.test(s)) return s;
  return lang === "en" ? `£${s}` : `${s}€`;
};
const NOTE = { fr: "** Offre valable selon disponibilités", en: "** Offer subject to availability.\nTerms and conditions apply" };
const today = () => new Date().toISOString().slice(0, 10);

// Contenu au format de leurs fiches (WPBakery, puces en 18 px)
function contentHtml(items: string[]) {
  const li = items.map((s) => `\t<li><span style="font-size: 18px;">${s.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span></li>`).join("\n");
  return `[vc_row css=".vc_custom_1708521747760{margin-top: 4% !important;}"][vc_column][vc_column_text css=""]\n<ul>\n${li}\n</ul>\n[/vc_column_text][/vc_column][/vc_row]`;
}

// ---------- lecture d'une fiche ----------
const ids = (v: any) => (Array.isArray(v) ? v.map((x) => (typeof x === "object" ? x.ID ?? x.id : Number(x))).filter(Boolean) : v ? [Number(v)] : []);
function offer(p: any, lang?: string) {
  const a = p.acf ?? {};
  const r = parseRange(a[F.dates]);
  const fut = p.publishpress_future_action;
  return {
    id: p.id, langue: lang ?? p.lang ?? undefined, titre: raw(p.title), statut: p.status, accroche: raw(p.excerpt),
    prix: a[F.prix] ?? null, dates: a[F.dates] ?? null, debut: r.debut, fin: r.fin,
    hotel: ids(a[F.hotel]), golfs: ids(a[F.golf]),
    page_accueil: !!a[F.accueil], pages_pays: !!a[F.pays],
    expiration: fut?.enabled ? { date: fut.date, action: fut.action === "change-status" ? `passe en ${fut.newStatus === "draft" ? "brouillon" : fut.newStatus}` : fut.action } : null,
    image: p.featured_media || null, lien: p.link, modifie: p.modified,
  };
}
function snapshot(p: any) {
  return {
    id: p.id, status: p.status, title: raw(p.title), excerpt: raw(p.excerpt), content: raw(p.content),
    featured_media: p.featured_media, acf: p.acf, publishpress_future_action: p.publishpress_future_action ?? null, link: p.link,
  };
}
async function getPost(id: number) {
  const { data } = await api(`sejour/${id}`, { query: { context: "edit", _fields: FIELDS } });
  if (data?.type && data.type !== "sejour") throw new Error(`La fiche ${id} n'est pas un séjour (offre spéciale).`);
  checkAcf(data);
  return data;
}
async function langOf(id: number): Promise<string | undefined> {
  for (const l of ["fr", "en"]) {
    const { data } = await api("sejour", { query: { include: id, lang: l, status: "publish,draft,future,pending,private", _fields: "id", context: "edit" } }).catch(() => ({ data: [] }));
    if (Array.isArray(data) && data.length) return l;
  }
  return undefined;
}
async function listAll(lang: string, q: Record<string, string | number | undefined>, max = 1000) {
  const out: any[] = [];
  for (let page = 1; page <= 20 && out.length < max; page++) {
    const { data, pages } = await api("sejour", { query: { context: "edit", per_page: 100, page, lang, _fields: FIELDS, ...q } });
    for (const p of data) { p.lang = lang; out.push(p); }
    if (page >= pages) break;
  }
  return out;
}

export function makeWp(ctx: {
  journal: { add: (e: any) => Promise<number>; update: (id: number, p: any) => Promise<void>; get: (id: number) => Promise<any>; list: (a: any) => Promise<any[]>; lastCheck: () => Promise<any>; markUndone: (id: number) => Promise<void> };
  who: () => string; writeEnabled: () => boolean;
}) {
  const LOCKED = { verrouille: true, message: "L'écriture sur le site n'est pas encore activée pour ce connecteur (secret WP_WRITE). Rien n'a été fait." };
  const CONF = bool("false (par défaut) = aperçu seulement, rien n'est écrit ; true = écrire sur le site, après accord explicite de la personne sur l'aperçu");

  // Aperçu → photo avant → action → photo après → journal
  async function write(o: { tool: string; id?: number; action: string; apercu: any; confirmer: boolean; important?: string; run: () => Promise<number> }) {
    if (!ctx.writeEnabled()) return LOCKED;
    if (o.confirmer !== true) {
      return {
        apercu: o.apercu, action: o.action,
        ...(o.important ? { action_importante: o.important } : {}),
        a_faire: o.important
          ? "Action importante : montrez l'aperçu, expliquez ce qui change sur le site public, obtenez un accord explicite, puis relancez avec confirmer: true (la fenêtre d'autorisation de Claude sert de seconde confirmation)."
          : "Montrez l'aperçu à la personne, puis relancez avec confirmer: true après son accord.",
      };
    }
    const before = o.id ? snapshot(await getPost(o.id)) : null;
    const jid = await ctx.journal.add({ tool: o.tool, booking: o.id ? String(o.id) : undefined, action: o.action, before, ok: false, error: "en cours" });
    try {
      const id = await o.run();
      const p = await getPost(id);
      await ctx.journal.update(jid, { after: snapshot(p), ok: true, booking: String(id) });
      return { ok: true, fait: o.action, entree_journal: jid, offre: offer(p), photo_d_avant: before ? offer({ ...before, title: before.title, excerpt: before.excerpt }) : undefined };
    } catch (e) {
      await ctx.journal.update(jid, { ok: false, error: (e as Error).message });
      throw e;
    }
  }

  // Champs envoyés à WordPress à partir des arguments de l'outil
  function buildPatch(a: any, lang: string, base?: any) {
    const acf: Record<string, unknown> = {};
    const body: Record<string, unknown> = {};
    if (a.titre !== undefined) body.title = a.titre;
    if (a.accroche !== undefined) body.excerpt = a.accroche;
    if (a.inclus !== undefined) body.content = contentHtml(a.inclus);
    if (a.image !== undefined) body.featured_media = a.image;
    if (a.prix !== undefined) acf[F.prix] = priceText(lang, a.prix);
    if (a.note_prix !== undefined) acf[F.note] = a.note_prix;
    if (a.debut !== undefined || a.fin !== undefined) {
      const cur = parseRange(base?.acf?.[F.dates]);
      const d = a.debut ?? cur.debut, f = a.fin ?? cur.fin;
      if (!d || !f || !ISO.test(d) || !ISO.test(f)) throw new Error("Dates de séjour attendues au format AAAA-MM-JJ (debut et fin).");
      if (f < d) throw new Error("La fin du séjour est avant le début.");
      acf[F.dates] = dateText(lang, d, f);
    }
    if (a.hotel !== undefined) acf[F.hotel] = a.hotel ? [a.hotel] : [];
    if (a.golfs !== undefined) acf[F.golf] = a.golfs;
    if (a.page_accueil !== undefined) acf[F.accueil] = a.page_accueil ? 1 : 0;
    if (a.pages_pays !== undefined) acf[F.pays] = a.pages_pays ? 1 : 0;
    if (Object.keys(acf).length) body.acf = acf;
    if (a.expiration !== undefined) {
      if (a.expiration === "" || a.expiration === null) body.publishpress_future_action = { enabled: false };
      else {
        if (!ISO.test(a.expiration)) throw new Error("Date d'expiration attendue au format AAAA-MM-JJ.");
        body.publishpress_future_action = { enabled: true, date: `${a.expiration} 23:59:00`, action: "change-status", newStatus: "draft", terms: [], taxonomy: "" };
      }
    }
    return body;
  }
  // Ce que la fiche deviendra, lisible par la personne
  const preview = (body: any, lang: string) => ({
    langue: lang, titre: body.title, accroche: body.excerpt, inclus: body.content ? lines(body.content) : undefined,
    prix: body.acf?.[F.prix], note_prix: body.acf?.[F.note], dates: body.acf?.[F.dates], hotel: body.acf?.[F.hotel], golfs: body.acf?.[F.golf],
    page_accueil: body.acf?.[F.accueil] === undefined ? undefined : !!body.acf[F.accueil], pages_pays: body.acf?.[F.pays] === undefined ? undefined : !!body.acf[F.pays],
    image: body.featured_media, expiration: body.publishpress_future_action ? (body.publishpress_future_action.enabled ? `${body.publishpress_future_action.date} → brouillon` : "aucune") : undefined,
  });
  const clean = (o: any) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

  const champs = {
    titre: str("Titre = nom de l'hôtel et étoiles, comme « Vale do Lobo Appartements » ou « K Club 5* »"),
    accroche: str("Accroche courte (extrait), comme « 7 nuits BB + Golf illimité » / « 7 nights HB + 5 rounds »"),
    inclus: strs("Lignes de la liste « ce qui est compris », une par puce (ex. « 7 nuits en chambre double… », « Vols, transferts non compris, contactez-nous »)"),
    prix: str("Prix par personne : nombre seul (« 1170 ») — € ajouté en fr, £ en en — ou texte complet (« À partir de 1170€ »)"),
    note_prix: str("Note sous le prix (par défaut « ** Offre valable selon disponibilités » / « ** Offer subject to availability. Terms and conditions apply »)"),
    debut: str("Début de la période de séjour, AAAA-MM-JJ"),
    fin: str("Fin de la période de séjour, AAAA-MM-JJ"),
    hotel: int("Numéro WordPress de l'hôtel (wp_hotels)"),
    golfs: ints("Numéros WordPress des golfs (wp_golfs)"),
    image: int("Numéro de l'image mise en avant (médiathèque WordPress ; reprise de l'offre copiée par défaut)"),
    page_accueil: bool("Afficher sur la page d'accueil"),
    pages_pays: bool("Afficher sur les pages pays / régions"),
    expiration: str("Date limite de l'offre (AAAA-MM-JJ) : ce jour-là elle repasse toute seule en brouillon (PublishPress Future). C'est souvent la date limite de réservation donnée par l'hôtel, bien avant le séjour : la reprendre du contrat ou du mail. À défaut : la fin du séjour. Vide = aucune"),
  };

  const tools: Tool[] = [
    {
      name: "wp_offres", title: "Site : lister les offres spéciales", annotations: RO,
      description: "Liste les offres spéciales (séjours) du site agolfingexperience.com, avec prix, période, statut, expiration, hôtel et golfs. Filtres : langue, statut, texte (nom d'hôtel), hôtel, période qui chevauche des dates.",
      inputSchema: S({
        langue: str("fr, en ou les deux (par défaut)", { enum: ["fr", "en", "toutes"] }),
        statut: str("publiees (par défaut), brouillons ou toutes", { enum: ["publiees", "brouillons", "toutes"] }),
        texte: str("Recherche dans le titre (nom de l'hôtel)"),
        hotel: int("Numéro WordPress de l'hôtel"),
        entre: str("Garder les offres dont la période chevauche celle-ci : AAAA-MM-JJ/AAAA-MM-JJ"),
        max: int("Nombre maximum (100 par défaut)"),
      }),
      run: async (a) => {
        const langs = !a.langue || a.langue === "toutes" ? ["fr", "en"] : [a.langue];
        const status = a.statut === "brouillons" ? "draft" : a.statut === "toutes" ? "publish,draft,future,pending" : "publish";
        let all: any[] = [];
        for (const l of langs) all = all.concat(await listAll(l, { status, search: a.texte, orderby: "title", order: "asc" }));
        if (all[0]) checkAcf(all[0]);
        let rows = all.map((p) => offer(p, p.lang));
        if (a.texte) { const q = String(a.texte).toLowerCase(); rows = rows.filter((r) => String(r.titre).toLowerCase().includes(q)); }
        if (a.hotel) rows = rows.filter((r) => r.hotel.includes(Number(a.hotel)));
        if (a.entre) {
          const [d, f] = String(a.entre).split("/");
          rows = rows.filter((r) => r.debut && r.fin && r.debut <= (f ?? d) && r.fin >= d);
        }
        const max = a.max ?? 100;
        return { total: rows.length, affichees: Math.min(rows.length, max), offres: rows.slice(0, max).map(({ lien, modifie, ...r }) => r) };
      },
    },
    {
      name: "wp_offre", title: "Site : voir une offre spéciale", annotations: RO,
      description: "Toute une offre spéciale : textes, liste « ce qui est compris », prix, note, période, hôtel, golfs, image, mise en avant, expiration, lien public.",
      inputSchema: S({ id: int("Numéro WordPress de l'offre (wp_offres)") }, ["id"]),
      run: async (a) => {
        const p = await getPost(Number(a.id));
        return { ...offer(p, await langOf(p.id)), inclus: lines(raw(p.content)), note_prix: p.acf?.[F.note] ?? null };
      },
    },
    {
      name: "wp_a_verifier", title: "Site : offres à mettre à jour", annotations: RO,
      description: "Le point quotidien des offres spéciales en ligne : périodes de séjour terminées mais encore publiées, offres qui expirent bientôt, offres sans date d'expiration, et hôtels présents dans une langue mais pas dans l'autre.",
      inputSchema: S({ jours: int("Fenêtre « expire bientôt » en jours (14 par défaut)") }),
      run: async (a) => {
        const j = a.jours ?? 14, now = today();
        const soon = new Date(Date.now() + j * 86400_000).toISOString().slice(0, 10);
        const fr = (await listAll("fr", { status: "publish" })).map((p) => offer(p, "fr"));
        const en = (await listAll("en", { status: "publish" })).map((p) => offer(p, "en"));
        const all = [...fr, ...en];
        const brief = (r: any) => ({ id: r.id, langue: r.langue, titre: r.titre, accroche: r.accroche, prix: r.prix, dates: r.dates, expiration: r.expiration?.date ?? null });
        const key = (r: any) => `${r.titre.toLowerCase().replace(/\s+/g, " ").trim()}|${r.debut}|${r.fin}`;
        const frK = new Set(fr.map(key)), enK = new Set(en.map(key));
        return {
          aujourdhui: now,
          en_ligne: { fr: fr.length, en: en.length },
          periode_terminee_encore_en_ligne: all.filter((r) => r.fin && r.fin < now).map(brief),
          expire_bientot: all.filter((r) => r.expiration && r.expiration.date.slice(0, 10) >= now && r.expiration.date.slice(0, 10) <= soon).map(brief),
          sans_expiration: all.filter((r) => !r.expiration).map(brief),
          seulement_en_francais: fr.filter((r) => !enK.has(key(r))).map(brief).slice(0, 60),
          seulement_en_anglais: en.filter((r) => !frK.has(key(r))).map(brief).slice(0, 60),
          note: "Les comparaisons FR/EN se font sur le titre et la période : un titre écrit différemment dans les deux langues apparaît dans les deux listes.",
        };
      },
    },
    {
      name: "wp_hotels", title: "Site : chercher un hôtel ou un golf", annotations: RO,
      description: "Retrouve le numéro WordPress d'un hôtel ou d'un golf du site (pour relier une offre).",
      inputSchema: S({ type: str("hotel ou golf", { enum: ["hotel", "golf"] }), texte: str("Nom ou partie du nom"), langue: str("fr (par défaut) ou en", { enum: ["fr", "en"] }) }, ["type", "texte"]),
      run: async (a) => {
        const { data } = await api(a.type, { query: { search: a.texte, per_page: 30, lang: a.langue ?? "fr", status: "publish,draft", context: "edit", _fields: "id,title,status,link" } });
        return data.map((p: any) => ({ id: p.id, nom: raw(p.title), statut: p.status, lien: p.link }));
      },
    },
    {
      name: "wp_images", title: "Site : chercher une image", annotations: RO,
      description: "Cherche une image dans la médiathèque WordPress (par nom de fichier ou titre) pour l'image mise en avant d'une offre.",
      inputSchema: S({ texte: str("Nom de l'hôtel, du golf ou du fichier") }, ["texte"]),
      run: async (a) => {
        const { data } = await api("media", { query: { search: a.texte, per_page: 20, media_type: "image", _fields: "id,title,source_url,date" } });
        return data.map((m: any) => ({ id: m.id, titre: raw(m.title), url: m.source_url, date: m.date }));
      },
    },
    {
      name: "wp_journal", title: "Site : journal des changements", annotations: RO,
      description: "Les changements faits sur le site par ce connecteur (qui, quand, quoi), avec leur numéro pour revenir en arrière (wp_annuler).",
      inputSchema: S({ id: int("Filtrer sur une offre (facultatif)"), max: int("Nombre d'entrées (30 par défaut)") }),
      run: async (a) => ({ ecriture: ctx.writeEnabled() ? "autorisée" : "verrouillée", entrees: await ctx.journal.list({ booking: a.id ? String(a.id) : undefined, limit: a.max }) }),
    },
    {
      name: "wp_verifier", title: "Site : vérifier la connexion", annotations: RO,
      description: "Contrôle la connexion au WordPress : identifiants, droits, champs ACF visibles, expiration PublishPress Future, langues WPML.",
      inputSchema: S({}),
      run: async () => {
        const out: any[] = [];
        const step = async (n: string, fn: () => Promise<string>) => { try { out.push({ etape: n, ok: true, detail: await fn() }); } catch (e) { out.push({ etape: n, ok: false, detail: (e as Error).message }); } };
        await step("connexion", async () => { const { data } = await api("users/me", { query: { context: "edit", _fields: "name,roles" } }); return `${data.name} (${(data.roles ?? []).join(", ")})`; });
        await step("offres fr", async () => { const { total, data } = await api("sejour", { query: { context: "edit", per_page: 1, lang: "fr", status: "publish", _fields: FIELDS } }); if (data[0]) checkAcf(data[0]); return `${total} en ligne`; });
        await step("offres en", async () => { const { total } = await api("sejour", { query: { per_page: 1, lang: "en", status: "publish", _fields: "id" } }); return `${total} en ligne`; });
        await step("expiration", async () => { const { data } = await api("sejour", { query: { context: "edit", per_page: 1, status: "publish", _fields: "id,publishpress_future_action" } }); if (!data[0] || !("publishpress_future_action" in data[0])) throw new Error("PublishPress Future absent de l'API"); return "PublishPress Future lisible"; });
        const ok = out.every((x) => x.ok);
        await ctx.journal.add({ tool: "wp_verifier", action: "verification", after: { etapes: out }, ok }).catch(() => {});
        return { ok, ecriture: ctx.writeEnabled() ? "autorisée" : "verrouillée", etapes: out };
      },
    },
    // ---------- écriture ----------
    {
      name: "wp_creer_offre", title: "Site : créer une offre (brouillon)", annotations: WR,
      description: "Crée une offre spéciale en BROUILLON (jamais en ligne directement), dans la langue voulue et au même format que les autres fiches. Le plus simple : copier_de = une offre existante du même hôtel (image, hôtel, golfs, liste, note, mise en avant repris), puis ne donner que ce qui change (dates, prix, accroche…). Vérifie qu'il n'existe pas déjà une offre du même hôtel sur la même période. Sans confirmer: true, montre seulement l'aperçu.",
      inputSchema: S({ langue: LANG, copier_de: int("Numéro d'une offre existante à reprendre comme modèle (conseillé)"), ...champs, confirmer: CONF }, ["langue"]),
      run: async (a) => {
        const lang = a.langue;
        let base: any = null;
        if (a.copier_de) base = await getPost(Number(a.copier_de));
        const merged = {
          titre: a.titre ?? (base ? raw(base.title) : undefined),
          accroche: a.accroche ?? (base ? raw(base.excerpt) : undefined),
          inclus: a.inclus ?? (base ? lines(raw(base.content)) : undefined),
          image: a.image ?? (base?.featured_media || undefined),
          prix: a.prix ?? base?.acf?.[F.prix],
          note_prix: a.note_prix ?? base?.acf?.[F.note] ?? NOTE[lang as "fr" | "en"],
          debut: a.debut, fin: a.fin,
          hotel: a.hotel ?? ids(base?.acf?.[F.hotel])[0],
          golfs: a.golfs ?? ids(base?.acf?.[F.golf]),
          page_accueil: a.page_accueil ?? (base ? !!base.acf?.[F.accueil] : false),
          pages_pays: a.pages_pays ?? (base ? !!base.acf?.[F.pays] : true),
          expiration: a.expiration ?? a.fin,
        };
        for (const k of ["titre", "prix", "debut", "fin"] as const) if (!merged[k]) throw new Error(`Champ manquant : ${k}.`);
        if (!merged.inclus?.length) throw new Error("Champ manquant : inclus (liste de ce qui est compris).");
        if (merged.fin < today()) throw new Error("La période de séjour est déjà terminée.");
        const body = buildPatch(merged, lang);
        // doublon : même hôtel (ou même titre), même langue, période qui chevauche
        const near = (await listAll(lang, { status: "publish,draft,future,pending", search: String(merged.titre).replace(/\d\*|\*/g, "").trim().split(/\s+/).slice(0, 3).join(" ") }, 300)).map((p) => offer(p, lang))
          .filter((r) => (merged.hotel ? r.hotel.includes(Number(merged.hotel)) : true) && r.debut && r.fin && r.debut <= merged.fin && r.fin >= merged.debut);
        return write({
          tool: "wp_creer_offre", action: `créer en brouillon l'offre « ${merged.titre} » (${lang}, ${body.acf && (body.acf as any)[F.dates]}, ${(body.acf as any)?.[F.prix]})`,
          apercu: { ...clean(preview(body, lang)), statut: "brouillon (rien n'apparaît sur le site)", modele: base ? { id: base.id, titre: raw(base.title), dates: base.acf?.[F.dates] } : undefined, offres_proches: near.length ? near.map((r) => ({ id: r.id, titre: r.titre, statut: r.statut, dates: r.dates, prix: r.prix })) : undefined },
          confirmer: a.confirmer,
          run: async () => (await api("sejour", { method: "POST", query: { lang }, body: { ...body, status: "draft" } })).data.id,
        });
      },
    },
    {
      name: "wp_modifier_offre", title: "Site : modifier une offre", annotations: IMP,
      description: "Modifie une offre spéciale (prix, dates, accroche, liste, note, hôtel, golfs, image, mise en avant, expiration). Ne donner que les champs qui changent. Sur une offre EN LIGNE, le changement est visible aussitôt : action importante. Sans confirmer: true, montre l'avant → après.",
      inputSchema: S({ id: int("Numéro WordPress de l'offre"), ...champs, confirmer: CONF }, ["id"]),
      run: async (a) => {
        const p = await getPost(Number(a.id));
        const lang = (await langOf(p.id)) ?? (/£/.test(p.acf?.[F.prix] ?? "") ? "en" : "fr");
        const { id, confirmer, ...rest } = a;
        if (!Object.keys(rest).length) throw new Error("Rien à modifier.");
        const body = buildPatch(rest, lang, p);
        const avant = offer(p, lang);
        return write({
          tool: "wp_modifier_offre", id: p.id, action: `modifier l'offre ${p.id} « ${raw(p.title)} » (${lang})`,
          apercu: { avant: { ...avant, inclus: rest.inclus ? lines(raw(p.content)) : undefined, note_prix: p.acf?.[F.note] }, apres: clean(preview(body, lang)) },
          important: p.status === "publish" ? "Offre en ligne : le changement sera visible tout de suite sur le site public." : undefined,
          confirmer, run: async () => (await api(`sejour/${p.id}`, { method: "POST", body })).data.id,
        });
      },
    },
    {
      name: "wp_modifier_offres", title: "Site : modifier plusieurs offres d'un coup", annotations: IMP,
      description: "Modifie jusqu'à 400 offres en une seule fois, avec UNE seule autorisation pour tout le lot. Deux façons, combinables : offres = [{id, …champs qui changent}] (un changement propre à chaque offre), et/ou ids + remplacements = [{champ, chercher, remplacer}] (le même remplacement de texte appliqué à toutes les offres listées ; champ = inclus, accroche, note_prix ou titre). Sans confirmer: true, montre un résumé du lot et quelques exemples avant → après. Avec confirmer: true, applique tout, une entrée de journal par offre (chacune se défait avec wp_annuler). Préférer cet outil à wp_modifier_offre dès qu'il y a plus d'une offre.",
      inputSchema: S({
        offres: { type: "array", description: "Changements propres à chaque offre", items: { type: "object", properties: { id: int("Numéro WordPress de l'offre"), ...champs }, required: ["id"], additionalProperties: false } },
        ids: ints("Offres auxquelles appliquer les remplacements"),
        remplacements: { type: "array", description: "Remplacements de texte appliqués à toutes les offres de ids", items: { type: "object", properties: { champ: str("Champ", { enum: ["inclus", "accroche", "note_prix", "titre"] }), chercher: str("Texte exact à trouver"), remplacer: str("Texte qui le remplace (vide = supprimer)") }, required: ["champ", "chercher", "remplacer"], additionalProperties: false } },
        confirmer: CONF,
      }),
      run: async (a) => {
        const per = new Map<number, any>();
        for (const o of a.offres ?? []) { const { id, ...rest } = o; per.set(Number(id), { ...(per.get(Number(id)) ?? {}), ...rest }); }
        const repl = a.remplacements ?? [];
        if (repl.length) for (const id of a.ids ?? []) if (!per.has(Number(id))) per.set(Number(id), {});
        if (!per.size) throw new Error("Aucune offre donnée.");
        if (per.size > 400) throw new Error(`${per.size} offres : 400 au maximum par appel, découpez le lot.`);
        if (!ctx.writeEnabled()) return LOCKED;
        // lecture de toutes les fiches (10 à la fois)
        const ids = [...per.keys()];
        const posts = new Map<number, any>(), errors: any[] = [];
        const pool = async <T,>(items: T[], fn: (x: T) => Promise<void>, n = 10) => { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const x = items[i++]; await fn(x); } })); };
        await pool(ids, async (id) => { try { posts.set(id, await getPost(id)); } catch (e) { errors.push({ id, erreur: (e as Error).message }); } });
        const langOfPost = (p: any) => /£|Travel from/i.test(`${p.acf?.[F.prix] ?? ""} ${p.acf?.[F.dates] ?? ""}`) ? "en" : "fr";
        const plans: any[] = [];
        for (const id of ids) {
          const p = posts.get(id); if (!p) continue;
          const lang = langOfPost(p);
          const args: any = { ...per.get(id) };
          const cur: Record<string, any> = { inclus: lines(raw(p.content)), accroche: raw(p.excerpt), note_prix: p.acf?.[F.note] ?? "", titre: raw(p.title) };
          let touched = false;
          for (const r of repl) {
            const base = args[r.champ] ?? cur[r.champ];
            const next = Array.isArray(base) ? base.map((l: string) => l.split(r.chercher).join(r.remplacer)).filter((l: string) => l.trim()) : String(base).split(r.chercher).join(r.remplacer);
            if (JSON.stringify(next) !== JSON.stringify(base)) { args[r.champ] = next; touched = true; }
          }
          const own = Object.keys(per.get(id) ?? {}).length > 0;
          if (!own && !touched) { errors.push({ id, titre: raw(p.title), info: "texte cherché absent : rien à changer" }); continue; }
          let body: any;
          try { body = buildPatch(args, lang, p); } catch (e) { errors.push({ id, titre: raw(p.title), erreur: (e as Error).message }); continue; }
          const avant: any = {}, apres: any = clean(preview(body, lang));
          for (const k of Object.keys(apres)) avant[k] = k === "inclus" ? cur.inclus : k === "langue" ? lang : (offer(p, lang) as any)[k] ?? cur[k];
          plans.push({ id, p, lang, body, avant, apres });
        }
        const en_ligne = plans.filter((x) => x.p.status === "publish").length;
        if (a.confirmer !== true) {
          return {
            lot: { offres_modifiees: plans.length, dont_en_ligne: en_ligne, ignorees: errors.length },
            exemples: plans.slice(0, 8).map((x) => ({ id: x.id, titre: raw(x.p.title), langue: x.lang, statut: x.p.status, avant: x.avant, apres: x.apres })),
            toutes: plans.map((x) => ({ id: x.id, titre: raw(x.p.title), dates: x.p.acf?.[F.dates] })),
            ignorees: errors.length ? errors : undefined,
            ...(en_ligne ? { action_importante: `${en_ligne} offre(s) en ligne : le changement sera visible tout de suite sur le site public.` } : {}),
            a_faire: "Montrez le résumé et les exemples, obtenez un accord explicite pour tout le lot, puis relancez UNE fois avec exactement les mêmes paramètres et confirmer: true (une seule fenêtre d'autorisation pour tout le lot).",
          };
        }
        const done: any[] = [], failed: any[] = [];
        await pool(plans, async (x) => {
          const jid = await ctx.journal.add({ tool: "wp_modifier_offre", booking: String(x.id), action: `modifier l'offre ${x.id} « ${raw(x.p.title)} » (${x.lang}, lot)`, before: snapshot(x.p), ok: false, error: "en cours" });
          try {
            const { data } = await api(`sejour/${x.id}`, { method: "POST", query: { context: "edit", _fields: FIELDS }, body: x.body });
            await ctx.journal.update(jid, { after: snapshot(data), ok: true, booking: String(x.id) });
            done.push({ id: x.id, entree_journal: jid });
          } catch (e) {
            await ctx.journal.update(jid, { ok: false, error: (e as Error).message });
            failed.push({ id: x.id, titre: raw(x.p.title), erreur: (e as Error).message });
          }
        }, 8);
        done.sort((u, v) => u.entree_journal - v.entree_journal);
        return {
          ok: failed.length === 0, modifiees: done.length, echecs: failed.length ? failed : undefined, ignorees: errors.length ? errors : undefined,
          journal: done.length ? { de: done[0].entree_journal, a: done[done.length - 1].entree_journal } : undefined,
          retour_arriere: "Chaque offre se défait avec wp_annuler et son numéro d'entrée (wp_journal).",
        };
      },
    },
    {
      name: "wp_publier_offre", title: "Site : mettre une offre en ligne", annotations: IMP,
      description: "Met en ligne une offre en brouillon (visible aussitôt sur le site public). Action importante : uniquement après validation de Sophie ou de l'équipe sur l'aperçu. Vérifie prix, période et expiration avant.",
      inputSchema: S({ id: int("Numéro WordPress de l'offre (brouillon)"), confirmer: CONF }, ["id"]),
      run: async (a) => {
        const p = await getPost(Number(a.id));
        if (p.status === "publish") throw new Error(`L'offre ${p.id} est déjà en ligne.`);
        const o = offer(p, await langOf(p.id));
        const manque = [!o.prix && "prix", !o.debut && "dates", !o.image && "image", !o.hotel.length && "hôtel"].filter(Boolean);
        return write({
          tool: "wp_publier_offre", id: p.id, action: `mettre en ligne l'offre ${p.id} « ${o.titre} » (${o.dates}, ${o.prix})`,
          apercu: { ...o, inclus: lines(raw(p.content)), manque: manque.length ? manque : undefined, attention: !o.expiration ? "Aucune date d'expiration : l'offre restera en ligne tant qu'on ne la retire pas." : undefined },
          important: "Mise en ligne sur le site public agolfingexperience.com.",
          confirmer: a.confirmer, run: async () => (await api(`sejour/${p.id}`, { method: "POST", body: { status: "publish" } })).data.id,
        });
      },
    },
    {
      name: "wp_depublier_offres", title: "Site : retirer des offres du site", annotations: IMP,
      description: "Repasse en brouillon une ou plusieurs offres en ligne (offres expirées, plus valables) : elles disparaissent du site mais restent dans WordPress et se remettent en ligne avec wp_publier_offre ou wp_annuler. Action importante.",
      inputSchema: S({ ids: ints("Numéros WordPress des offres à retirer"), confirmer: CONF }, ["ids"]),
      run: async (a) => {
        const list = (a.ids ?? []).map(Number).slice(0, 40);
        if (!list.length) throw new Error("Aucune offre donnée.");
        const posts = [];
        for (const id of list) posts.push(await getPost(id));
        const en_ligne = posts.filter((p) => p.status === "publish");
        if (a.confirmer !== true || !ctx.writeEnabled()) {
          return write({
            tool: "wp_depublier_offres", action: `retirer du site ${en_ligne.length} offre(s)`,
            apercu: { a_retirer: en_ligne.map((p) => ({ id: p.id, titre: raw(p.title), dates: p.acf?.[F.dates], prix: p.acf?.[F.prix] })), deja_hors_ligne: posts.filter((p) => p.status !== "publish").map((p) => p.id) },
            important: "Retrait du site public (passage en brouillon).", confirmer: false, run: async () => 0,
          });
        }
        const res = [];
        for (const p of en_ligne) {
          res.push(await write({ tool: "wp_depublier_offres", id: p.id, action: `retirer du site l'offre ${p.id} « ${raw(p.title)} » (${p.acf?.[F.dates]})`, apercu: null, confirmer: true, run: async () => (await api(`sejour/${p.id}`, { method: "POST", body: { status: "draft" } })).data.id }));
        }
        return { ok: true, retirees: res.map((r: any) => ({ id: r.offre?.id, titre: r.offre?.titre, statut: r.offre?.statut, entree_journal: r.entree_journal })) };
      },
    },
    {
      name: "wp_supprimer_brouillon", title: "Site : supprimer un brouillon", annotations: IMP,
      description: "Met à la corbeille WordPress une offre en BROUILLON (jamais une offre en ligne). Elle reste récupérable depuis la corbeille WordPress pendant 30 jours.",
      inputSchema: S({ id: int("Numéro WordPress du brouillon"), confirmer: CONF }, ["id"]),
      run: async (a) => {
        const p = await getPost(Number(a.id));
        if (p.status === "publish") throw new Error(`L'offre ${p.id} est en ligne : la retirer d'abord (wp_depublier_offres) si c'est vraiment voulu.`);
        if (!ctx.writeEnabled()) return LOCKED;
        if (a.confirmer !== true) return { apercu: { ...offer(p), action: "corbeille WordPress (récupérable 30 jours)" }, action_importante: "Suppression d'un brouillon.", a_faire: "Relancez avec confirmer: true après accord de la personne." };
        const jid = await ctx.journal.add({ tool: "wp_supprimer_brouillon", booking: String(p.id), action: `mettre à la corbeille le brouillon ${p.id} « ${raw(p.title)} »`, before: snapshot(p), ok: false, error: "en cours" });
        await api(`sejour/${p.id}`, { method: "DELETE" });
        await ctx.journal.update(jid, { after: { status: "trash" }, ok: true });
        return { ok: true, fait: `brouillon ${p.id} mis à la corbeille`, entree_journal: jid };
      },
    },
    {
      name: "wp_annuler", title: "Site : revenir en arrière", annotations: IMP,
      description: "Défait un changement fait par ce connecteur d'après son numéro dans wp_journal : une création est mise à la corbeille, une modification, une mise en ligne ou un retrait remet la fiche exactement comme sur la photo d'avant (textes, prix, dates, statut, expiration). Sans confirmer: true, montre ce qui sera rétabli.",
      inputSchema: S({ entree: int("Numéro d'entrée du journal (wp_journal)"), confirmer: CONF }, ["entree"]),
      run: async (a) => {
        if (!ctx.writeEnabled()) return LOCKED;
        const e = await ctx.journal.get(Number(a.entree));
        if (!e) throw new Error(`Entrée ${a.entree} introuvable dans le journal.`);
        if (e.undone_at) throw new Error(`Entrée ${e.id} déjà défaite le ${new Date(e.undone_at).toISOString().slice(0, 16).replace("T", " ")} par ${e.undone_by}.`);
        if (!e.ok) throw new Error(`L'entrée ${e.id} n'a pas abouti : rien à défaire.`);
        const id = Number(e.booking);
        if (e.tool === "wp_creer_offre") {
          const p = await getPost(id);
          if (a.confirmer !== true) return { apercu: `mettre à la corbeille l'offre ${id} « ${raw(p.title)} » créée le ${new Date(e.at).toISOString().slice(0, 16).replace("T", " ")} (statut actuel : ${p.status})`, a_faire: "Relancez avec confirmer: true après accord de la personne." };
          const jid = await ctx.journal.add({ tool: "wp_annuler", booking: String(id), action: `retour arrière de l'entrée ${e.id} : corbeille`, before: snapshot(p), undo_of: e.id, ok: false, error: "en cours" });
          await api(`sejour/${id}`, { method: "DELETE" });
          await ctx.journal.update(jid, { after: { status: "trash" }, ok: true });
          await ctx.journal.markUndone(e.id);
          return { ok: true, fait: `offre ${id} mise à la corbeille`, entree_journal: jid };
        }
        if (!["wp_modifier_offre", "wp_publier_offre", "wp_depublier_offres"].includes(e.tool) || !e.before) throw new Error(`L'action « ${e.tool} » ne se défait pas automatiquement.`);
        const b = e.before;
        const body: any = { title: b.title, excerpt: b.excerpt, content: b.content, featured_media: b.featured_media, status: b.status, acf: b.acf };
        if (b.publishpress_future_action) body.publishpress_future_action = b.publishpress_future_action;
        return write({
          tool: "wp_annuler", id, action: `retour arrière de l'entrée ${e.id} (${e.action})`,
          apercu: { remettre_comme_avant: offer({ ...b, id }), statut: b.status },
          important: b.status === "publish" || e.tool !== "wp_modifier_offre" ? "Le site public change (statut ou contenu d'une offre en ligne)." : undefined,
          confirmer: a.confirmer,
          run: async () => { const r = (await api(`sejour/${id}`, { method: "POST", body })).data.id; await ctx.journal.markUndone(e.id); return r; },
        });
      },
    },
  ];
  return { tools };
}

export const WP_INSTRUCTIONS = `
Offres spéciales du site (WordPress) :
- Une offre spéciale = un « séjour » : un hôtel, une période, un prix par personne, une accroche (« 7 nuits BB + Golf illimité »), une liste de ce qui est compris, l'hôtel et les golfs reliés, une image, et une date d'expiration où elle repasse seule en brouillon. Une fiche par langue : fr (prix en €, « Séjour du 01/01/27 au 28/02/27 ») et en (prix en £, « Travel from … to … ») ; quand une offre arrive, prépare les deux fiches.
- Plusieurs offres à changer (même texte sur des dizaines d'offres, ou une liste de prix) : TOUJOURS wp_modifier_offres en un seul appel (une seule autorisation pour tout le lot), jamais wp_modifier_offre en boucle.
- Lecture : wp_offres (liste, filtres), wp_offre (détail), wp_a_verifier (point quotidien : périodes terminées encore en ligne, expirations proches, fiches sans expiration, hôtels dans une seule langue), wp_hotels (numéros d'hôtels et de golfs), wp_images, wp_journal, wp_verifier.
- Nouvelle offre lue dans un mail ou un contrat : repère l'offre précédente du même hôtel (wp_offres texte=…), puis wp_creer_offre avec copier_de = cette offre et seulement ce qui change. La création est TOUJOURS un brouillon. Ne jamais inventer un prix, une date ou une prestation : tout vient du document lu ; s'il manque une info, demande.
- Toute écriture en deux temps : appel sans confirmer pour l'aperçu, montré à la personne, puis confirmer: true après son accord explicite. Mettre en ligne (wp_publier_offre), retirer du site (wp_depublier_offres), modifier une offre en ligne et revenir en arrière sont des actions importantes : seulement après validation de Sophie ou de l'équipe ; la fenêtre d'autorisation de Claude sert de seconde confirmation.
- Chaque changement garde une photo avant / après ; wp_annuler remet une fiche comme avant d'après wp_journal. Si l'outil répond « verrouille », dis que l'écriture sur le site n'est pas encore activée.
- Si un message parle de champs ACF invisibles ou de « ${CHANGED} », dis-le tout de suite à la personne et conseille de prévenir Marceau.`;

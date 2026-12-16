// Structure du site pilotable par Claude : destinations, rubriques, pages éditoriales et menus (méga-menus),
// plus les suppressions avec garde-fous (offres, clients, membres de l'équipe).
// Stockage : table age_entities (kind, id, data jsonb), créée par la fonction au premier besoin.
// Le site lit state.destinations / state.rubriques / state.pages / state.menus (voir loadSite) et fusionne
// avec ses valeurs par défaut : DEST[id] = {...DEST[id], ...d}, hidden retire l'élément des listes.

import * as core from "./core.js";

type Dep = {
  sql: any; log: (text: string, tripId: string | null, k?: string) => Promise<void>; me: () => { who: string | null; n: string };
  nrm: (x: unknown) => string; need: (v: unknown, what: string) => string; findOffer: (q: unknown) => Promise<any>;
  findClient: (q: string) => Promise<any>; team: () => Promise<any[]>; resetTeam: () => void; DEST: Record<string, any>; S: any; str: any; int: any;
};
const KINDS = ["destination", "rubrique", "page", "menu"] as const;

export function makeSite(d: Dep) {
  const { sql, log, me, nrm, need, S, str, int } = d;
  let ready: Promise<unknown> | null = null;
  const ensure = () => (ready ??= sql.unsafe(`
    create table if not exists age_entities (kind text not null, id text not null, data jsonb not null, pos int not null default 0, who text, updated_at timestamptz not null default now(), primary key (kind, id));
    alter table age_entities enable row level security;
    revoke all on age_entities from anon, authenticated;
    do $$ begin
      if not exists (select 1 from pg_trigger where tgname = 'age_t_notify' and tgrelid = 'age_entities'::regclass) then
        create trigger age_t_notify after insert or update or delete on age_entities for each statement execute function age_notify();
      end if;
    end $$;`).catch((e: any) => { ready = null; throw e; }));

  const DEFAULT_DEST: Record<string, any> = JSON.parse(JSON.stringify(d.DEST));
  let destAt = 0;
  // fusionne les destinations de la base dans DEST (utilisé aussi par quote() du serveur)
  async function syncDest(force = false) {
    if (!force && Date.now() - destAt < 15_000) return;
    await ensure();
    const rows = await sql`select id, data from age_entities where kind = 'destination'`;
    for (const k of Object.keys(d.DEST)) if (!DEFAULT_DEST[k]) delete d.DEST[k];
    for (const k of Object.keys(DEFAULT_DEST)) d.DEST[k] = { ...DEFAULT_DEST[k] };
    for (const r of rows) d.DEST[r.id] = { ...(DEFAULT_DEST[r.id] ?? { gf: 80, vol: 0, c: [] }), ...r.data };
    destAt = Date.now();
  }
  async function all(kind: string) {
    await ensure();
    return (await sql`select id, data, pos from age_entities where kind = ${kind} order by pos, id`).map((r: any) => ({ id: r.id, ...r.data, pos: r.pos }));
  }
  async function put(kind: string, id: string, data: any, pos?: number) {
    await ensure();
    const p = pos ?? (await sql`select coalesce(max(pos), 0) + 1 as n from age_entities where kind = ${kind}`)[0].n;
    await sql`insert into age_entities (kind, id, data, pos, who) values (${kind}, ${id}, ${sql.json(data)}, ${p}, ${me().who})
      on conflict (kind, id) do update set data = excluded.data, pos = coalesce(${pos ?? null}, age_entities.pos), who = excluded.who, updated_at = now()`;
    if (kind === "destination") destAt = 0;
  }
  async function del(kind: string, id: string) {
    await ensure();
    await sql`delete from age_entities where kind = ${kind} and id = ${id}`;
    if (kind === "destination") destAt = 0;
  }
  const slug = (s: string) => nrm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  // pour /api/state
  async function loadSite() {
    await ensure().catch(() => {});
    const rows = await sql`select kind, id, data, pos from age_entities order by pos, id`.catch(() => []);
    const of = (k: string) => rows.filter((r: any) => r.kind === k).map((r: any) => ({ id: r.id, ...r.data, pos: r.pos }));
    const menus: any = {};
    for (const m of of("menu")) menus[m.id] = m.items ?? [];
    return { destinations: of("destination"), rubriques: of("rubrique"), pages: of("page").map((p: any) => ({ slug: p.id, ...p, publie: p.publiee !== false })), menus };
  }
  // pour /api/sync (Studio) : {entities:[{kind,id,data,pos}|{kind,id,deleted:true}]}
  async function syncSite(list: any[]) {
    for (const e of list ?? []) {
      if (!KINDS.includes(e.kind) || !e.id) continue;
      if (e.deleted) await del(e.kind, String(e.id));
      else await put(e.kind, String(e.id), e.data ?? {}, e.pos);
    }
  }

  const DEST_PROPS = {
    nom: str("Nom affiché, ex. Algarve"), pays: str(""), region_monde: str("ex. Europe, Océan Indien"), article: str("Préposition devant le nom : en, à, au, aux, à l'"),
    texte: str("Présentation de la destination"), image: str("Adresse d'une photo ou nom d'image du site"), aeroport: str("Aéroport d'arrivée"),
    latitude: { type: "number" }, longitude: { type: "number" }, green_fee_moyen: { type: "number", description: "Prix moyen d'un green fee supplémentaire, en € (sert aux devis)" },
    vols_inclus: { type: "boolean", description: "Les séjours y incluent les vols (long-courrier)" }, journee_libre: str("Idée de journée sans golf proposée dans le programme"),
    parcours: { type: "array", items: { type: "string" }, description: "Parcours emblématiques, dans l'ordre du programme type" },
    masquee: { type: "boolean", description: "Retirer la destination du site sans l'effacer" }, position: int("Ordre d'affichage"),
  };
  const destData = (a: any, base: any = {}) => {
    const x: any = { ...base };
    const map: [string, string][] = [["nom", "n"], ["pays", "country"], ["region_monde", "reg"], ["article", "pre"], ["texte", "t"], ["image", "img"], ["aeroport", "airport"], ["latitude", "lat"], ["longitude", "lng"], ["green_fee_moyen", "gf"], ["journee_libre", "off"], ["parcours", "c"]];
    for (const [k, v] of map) if (a[k] !== undefined) x[v] = a[k];
    if (a.vols_inclus !== undefined) x.vol = a.vols_inclus ? 1 : 0;
    if (a.masquee !== undefined) { if (a.masquee) x.hidden = true; else delete x.hidden; }
    return x;
  };
  const destOut = (id: string, x: any) => ({ id, nom: x.n, pays: x.country, region_monde: x.reg, article: x.pre, texte: x.t, image: x.img, aeroport: x.airport, gps: x.lat != null ? { lat: x.lat, lng: x.lng } : undefined, green_fee_moyen: x.gf, vols_inclus: !!x.vol, journee_libre: x.off, parcours: x.c, masquee: !!x.hidden, modifiee: !!x._db });

  const SECTION = S({
    type: str("Type de bloc", { enum: ["texte", "offres", "hotels", "destinations", "galerie", "faq", "cta"] }),
    titre: str(""), texte: str("Texte (pour texte, cta…) ; *mot* = italique"),
    filtre: S({ dest: str("Code destination"), rub: str("Rubrique"), cat: str("Catégorie d'offre"), ids: { type: "array", items: { type: "string" }, description: "Offres ou destinations choisies à la main" } }),
    items: { type: "array", description: "Éléments du bloc : faq = [{question, reponse}], galerie = [{image, legende}], destinations = [{id}] si pas de filtre.ids", items: { type: "object", additionalProperties: true } },
    lien: str("Lien du bouton, ex. #devis ou #destination-algarve"), bouton: str("Texte du bouton"), image: str(""),
  });

  const tools = [
    {
      name: "destinations", title: "Destinations du site", annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      description: "Liste, crée, modifie ou masque les destinations du site (pages destination, filtres, méga-menu, carte). Une destination créée ici apparaît partout sur le site et sert aussitôt aux devis (green fee moyen, vols). action : lister, voir, creer, modifier, masquer, supprimer (supprimer = annuler les modifications d'une destination d'origine, ou effacer une destination créée par Claude, refusé si des offres l'utilisent).",
      inputSchema: S({ action: str("", { enum: ["lister", "voir", "creer", "modifier", "masquer", "supprimer"] }), id: str("Code de la destination (ex. algarve) ; à la création, déduit du nom si absent"), ...DEST_PROPS }, ["action"]),
      run: async (a: any) => {
        await syncDest(true);
        const rows = Object.fromEntries((await all("destination")).map((r: any) => [r.id, r]));
        const view = (id: string) => destOut(id, { ...d.DEST[id], _db: !!rows[id] });
        if (a.action === "lister") return Object.keys(d.DEST).map(view);
        const id = a.action === "creer" ? (a.id ? slug(a.id) : slug(need(a.nom, "le nom"))) : Object.keys(d.DEST).find((k) => k === a.id || nrm(d.DEST[k].n) === nrm(a.id)) ?? "";
        if (a.action === "creer") {
          if (d.DEST[id]) throw new Error(`La destination « ${id} » existe déjà : utilisez modifier.`);
          need(a.nom, "le nom"); need(a.pays, "le pays");
          await put("destination", id, destData(a, { gf: 80, vol: 0, c: [] }), a.position);
          await log(`Claude a créé la destination ${a.nom}`, null, "site");
          await syncDest(true);
          return { ok: true, destination: view(id) };
        }
        if (!id || !d.DEST[id]) throw new Error(`Destination « ${a.id} » inconnue. Codes : ${Object.keys(d.DEST).join(", ")}.`);
        if (a.action === "voir") return view(id);
        if (a.action === "modifier" || a.action === "masquer") {
          const data = destData(a.action === "masquer" ? { ...a, masquee: a.masquee ?? true } : a, rows[id] ? (({ id: _i, pos: _p, ...x }) => x)(rows[id]) : {});
          await put("destination", id, data, a.position);
          await log(`Claude a ${a.action === "masquer" ? (data.hidden ? "masqué" : "réaffiché") : "modifié"} la destination ${d.DEST[id].n}`, null, "site");
          await syncDest(true);
          return { ok: true, destination: view(id) };
        }
        // supprimer
        const used = await sql`select name from age_offers where dest = ${id}`;
        if (!DEFAULT_DEST[id] && used.length) throw new Error(`${used.length} offre(s) utilisent cette destination (${used.slice(0, 5).map((o: any) => o.name).join(", ")}…). Masquez-la plutôt, ou changez d'abord leur destination.`);
        if (!rows[id]) throw new Error("Cette destination d'origine n'a pas de modification à annuler. Pour la retirer du site, utilisez masquer.");
        await del("destination", id);
        await log(`Claude a ${DEFAULT_DEST[id] ? "rétabli la destination d'origine" : "supprimé la destination"} ${d.DEST[id].n}`, null, "site");
        await syncDest(true);
        return { ok: true, id, etat: DEFAULT_DEST[id] ? "rétablie telle qu'à l'origine" : "supprimée" };
      },
    },
    {
      name: "rubriques", title: "Rubriques et thèmes du site", annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      description: "Les grandes rubriques thématiques du site (golf luxe, plage, spa, week-end… ou nouvelles) qui regroupent les offres et alimentent le méga-menu. action : lister, creer, modifier, masquer, supprimer. Une offre se range dans une rubrique avec publier_offre (rubriques).",
      inputSchema: S({ action: str("", { enum: ["lister", "creer", "modifier", "masquer", "supprimer"] }), id: str("Code court, ex. luxe"), titre: str(""), court: str("Libellé court (menu)"), texte: str("Présentation"), image: str(""), position: int(""), masquee: { type: "boolean" } }, ["action"]),
      run: async (a: any) => {
        const rows = await all("rubrique");
        const T: any = (core as any).TEXTS ?? {};
        const DEF: Record<string, any> = {};
        for (const k of Object.keys(T)) { const m = k.match(/^rubriques\.([a-z0-9-]+)\.titre$/); if (m) DEF[m[1]] = { titre: T[k], texte: T[`rubriques.${m[1]}.texte`] }; }
        if (a.action === "lister") {
          const offers = (await sql`select extra from age_offers`.catch(() => [])).map((r: any) => r.extra ?? {});
          const count = (id: string) => offers.filter((o: any) => (o.rub ?? []).includes(id)).length;
          const out = Object.keys(DEF).map((id) => { const db = rows.find((r: any) => r.id === id); return { id, ...DEF[id], ...(db ?? {}), origine: db ? "par défaut, modifiée" : "par défaut du site", offres: count(id) }; });
          for (const r of rows) if (!DEF[r.id]) out.push({ ...r, origine: "créée", offres: count(r.id) });
          return out;
        }
        const id = slug(need(a.id ?? a.titre, "l'identifiant"));
        const cur = rows.find((r: any) => r.id === id) ?? (DEF[id] && a.action !== "creer" && a.action !== "supprimer" ? { id, ...DEF[id] } : undefined);
        if (a.action === "creer" && DEF[id]) throw new Error(`La rubrique « ${id} » existe déjà (rubrique d'origine du site) : utilisez modifier.`);
        if (a.action === "supprimer") {
          if (!cur && DEF[id]) throw new Error(`« ${id} » est une rubrique d'origine du site : elle se masque (action masquer) plutôt que de se supprimer.`);
          if (!cur) throw new Error(`Rubrique « ${id} » introuvable. Appelez rubriques lister.`);
          await del("rubrique", id); await log(`Claude a supprimé la rubrique ${cur.titre ?? id}`, null, "site");
          return { ok: true, id };
        }
        if (a.action === "creer" && cur) throw new Error(`La rubrique « ${id} » existe déjà.`);
        const x: any = cur ? (({ id: _i, pos: _p, ...y }) => y)(cur) : {};
        for (const k of ["titre", "court", "texte", "image"]) if (a[k] !== undefined) x[k === "image" ? "img" : k] = a[k];
        if (a.action === "masquer") x.hidden = a.masquee ?? true; else if (a.masquee !== undefined) x.hidden = a.masquee;
        if (!x.hidden) delete x.hidden;
        await put("rubrique", id, x, a.position);
        await log(`Claude a ${a.action === "creer" ? "créé" : "modifié"} la rubrique ${x.titre ?? id}`, null, "site");
        return { ok: true, rubrique: { id, ...x } };
      },
    },
    {
      name: "pages_site", title: "Pages du site", annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      description: "Crée et gère des pages éditoriales du site, composées de blocs (texte, sélection d'offres ou d'hôtels, destinations, galerie, FAQ, appel à l'action), avec leur titre SEO. Le design du site s'applique tout seul. action : lister, voir, creer, modifier, publier, depublier, supprimer. Pour ajouter la page au menu : menus_site.",
      inputSchema: S({
        action: str("", { enum: ["lister", "voir", "creer", "modifier", "publier", "depublier", "supprimer"] }),
        slug: str("Adresse de la page, ex. golf-en-ecosse (déduite du titre si absente)"), titre: str(""), sous_titre: str(""), image: str("Photo d'en-tête"),
        sections: { type: "array", description: "Les blocs de la page, dans l'ordre (remplace la liste)", items: SECTION },
        seo_titre: str(""), seo_description: str(""), position: int(""), confirmer: { type: "boolean", description: "Obligatoire pour supprimer" },
      }, ["action"]),
      run: async (a: any) => {
        const rows = await all("page");
        if (a.action === "lister") return rows.map((p: any) => ({ slug: p.id, titre: p.titre, publiee: p.publiee !== false, blocs: (p.sections ?? []).length }));
        const id = slug(need(a.slug ?? a.titre, "le slug ou le titre"));
        const cur = rows.find((r: any) => r.id === id);
        if (a.action === "voir") { if (!cur) throw new Error(`Page « ${id} » introuvable.`); return { slug: id, ...cur }; }
        if (a.action === "creer" && cur) throw new Error(`La page « ${id} » existe déjà : utilisez modifier.`);
        if (a.action !== "creer" && !cur) throw new Error(`Page « ${id} » introuvable. Pages : ${rows.map((r: any) => r.id).join(", ") || "aucune"}.`);
        if (a.action === "supprimer") {
          if (a.confirmer !== true) throw new Error(`Supprimer la page « ${cur.titre} » est définitif. Demandez confirmation, puis rappelez avec confirmer: true (ou utilisez depublier).`);
          await del("page", id); await log(`Claude a supprimé la page ${cur.titre}`, null, "site");
          return { ok: true, slug: id };
        }
        const x: any = cur ? (({ id: _i, pos: _p, ...y }) => y)(cur) : { publiee: false, sections: [] };
        if (a.action === "creer") need(a.titre, "le titre");
        for (const [k, v] of [["titre", "titre"], ["sous_titre", "sous_titre"], ["image", "img"], ["sections", "sections"]]) if (a[k] !== undefined) x[v] = a[k];
        if (a.seo_titre !== undefined || a.seo_description !== undefined) x.seo = { ...(x.seo ?? {}), ...(a.seo_titre !== undefined ? { titre: a.seo_titre } : {}), ...(a.seo_description !== undefined ? { description: a.seo_description } : {}) };
        if (a.action === "publier") x.publiee = true;
        if (a.action === "depublier") x.publiee = false;
        await put("page", id, x, a.position);
        await log(`Claude a ${({ creer: "créé", modifier: "modifié", publier: "publié", depublier: "dépublié" } as any)[a.action]} la page ${x.titre}`, null, "site");
        return { ok: true, slug: id, publiee: x.publiee, blocs: x.sections.length, note: x.publiee ? undefined : "Page enregistrée mais non publiée : action publier pour la mettre en ligne." };
      },
    },
    {
      name: "menus_site", title: "Menus du site (méga-menus)", annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      description: "Lit ou remplace un menu du site : principal (barre du haut avec méga-menus : colonnes de liens, image et mise en avant) ou pied (pied de page). Sans items : renvoie le menu actuel. retablir: true revient au menu par défaut du site. Liens internes : #destination-<code>, #hotel-<id offre>, #page-<slug>, #offres, #devis…",
      inputSchema: S({
        menu: str("", { enum: ["principal", "pied"] }), retablir: { type: "boolean" },
        items: { type: "array", description: "Entrées du menu, dans l'ordre (remplace le menu)", items: S({
          label: str("Libellé"), lien: str("Lien direct si pas de méga-menu"),
          tout: str("Texte du lien « Tout voir » en bas du méga-menu"), colonnes: { type: "array", items: S({ titre: str(""), liens: { type: "array", items: S({ label: str(""), lien: str(""), texte: str("Petite description"), image: str("") }, ["label", "lien"]) } }, ["liens"]) },
          mise_en_avant: S({ titre: str(""), texte: str(""), image: str(""), lien: str("") }),
        }, ["label"]) },
      }, ["menu"]),
      run: async (a: any) => {
        const cur = (await all("menu")).find((m: any) => m.id === a.menu);
        if (a.retablir) { await del("menu", a.menu); await log(`Claude a rétabli le menu ${a.menu} par défaut`, null, "site"); return { ok: true, menu: a.menu, etat: "menu par défaut du site" }; }
        if (!a.items) return { menu: a.menu, items: cur?.items ?? "menu par défaut du site (non modifié)" };
        await put("menu", a.menu, { items: a.items });
        await log(`Claude a modifié le menu ${a.menu} (${a.items.length} entrées)`, null, "site");
        return { ok: true, menu: a.menu, entrees: a.items.map((i: any) => i.label) };
      },
    },
    {
      name: "supprimer_offre", title: "Supprimer une offre", annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      description: "Supprime définitivement une offre / fiche hôtel du site. Préférer publier_offre avec publiee=false pour la retirer sans la perdre. Refusé si des voyages y sont rattachés.",
      inputSchema: S({ offre: str("Identifiant ou nom"), confirmer: { type: "boolean", description: "Doit valoir true, après accord explicite" } }, ["offre"]),
      run: async (a: any) => {
        const o = await d.findOffer(a.offre);
        const trips = await sql`select id from age_trips where offer_id = ${o.id}`;
        if (trips.length) throw new Error(`${trips.length} voyage(s) sont rattachés à ${o.name} (${trips.map((t: any) => t.id).join(", ")}). Retirez plutôt l'offre du site (publier_offre, publiee: false).`);
        if (a.confirmer !== true) throw new Error(`Supprimer « ${o.name} » est définitif (fiche, photos, chambres, carte du parcours). Demandez confirmation, puis rappelez avec confirmer: true.`);
        await sql`delete from age_offers where id = ${o.id}`;
        await log(`Claude a supprimé l'offre ${o.name}`, null, "offre");
        return { ok: true, supprimee: o.name };
      },
    },
    {
      name: "supprimer_client", title: "Supprimer un client", annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      description: "Supprime définitivement la fiche d'un client et son accès à l'espace client (droit à l'effacement). Refusé s'il a des voyages : ils doivent être conservés pour la comptabilité.",
      inputSchema: S({ client: str("Nom, email ou identifiant"), confirmer: { type: "boolean", description: "Doit valoir true, après accord explicite" } }, ["client"]),
      run: async (a: any) => {
        const c = await d.findClient(a.client);
        const trips = await sql`select id, status from age_trips where client_id = ${c.id}`;
        if (trips.length) throw new Error(`${c.first} ${c.last} a ${trips.length} voyage(s) (${trips.map((t: any) => t.id).join(", ")}) : la fiche doit être conservée. On peut en revanche modifier ou anonymiser ses coordonnées avec modifier_client.`);
        if (a.confirmer !== true) throw new Error(`Supprimer ${c.first} ${c.last} est définitif. Demandez confirmation, puis rappelez avec confirmer: true.`);
        await sql`delete from age_emails where client_id = ${c.id}`;
        await sql`delete from age_clients where id = ${c.id}`;
        await log(`Claude a supprimé la fiche client ${c.first} ${c.last}`, null, "client");
        return { ok: true, supprime: `${c.first} ${c.last}` };
      },
    },
    {
      name: "retirer_membre", title: "Retirer un membre de l'équipe", annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      description: "Retire une personne de l'équipe : son adresse de connecteur Claude cesse aussitôt de fonctionner. Son historique dans le journal est conservé. Impossible de se retirer soi-même.",
      inputSchema: S({ membre: str("Prénom ou identifiant"), confirmer: { type: "boolean", description: "Doit valoir true, après accord explicite" } }, ["membre"]),
      run: async (a: any) => {
        const ts = await d.team();
        const m = ts.find((t: any) => t.id === nrm(a.membre) || nrm(t.n) === nrm(a.membre));
        if (!m) throw new Error(`« ${a.membre} » ne fait pas partie de l'équipe (${ts.map((t: any) => t.n).join(", ")}).`);
        if (m.id === me().who) throw new Error("Impossible de se retirer soi-même.");
        const open = await sql`select count(*)::int as n from age_trips where advisor = ${m.id} and status not in ('termine','annule')`;
        if (a.confirmer !== true) throw new Error(`Retirer ${m.n} coupe immédiatement son connecteur Claude${open[0].n ? ` ; ${open[0].n} dossier(s) en cours lui sont attribués (à réattribuer avec modifier_voyage, conseiller)` : ""}. Demandez confirmation, puis rappelez avec confirmer: true.`);
        await sql`delete from age_team where id = ${m.id}`;
        d.resetTeam();
        await log(`Claude a retiré ${m.n} de l'équipe`, null, "equipe");
        return { ok: true, retire: m.n, dossiers_a_reattribuer: open[0].n };
      },
    },
  ];
  return { tools, ensure, syncDest, loadSite, syncSite };
}

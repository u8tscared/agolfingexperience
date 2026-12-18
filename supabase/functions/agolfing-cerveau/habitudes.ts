// « Les habitudes de l'agence » : un carnet de règles commun à toute l'équipe.
// Quand une personne donne à Claude une règle durable (« on met toujours 5 GF, jamais Unlimited golf »),
// Claude l'enregistre ici après son accord ; le Claude de CHAQUE membre la lit au début de chaque travail,
// quel que soit son projet. Rien n'est jamais effacé : retirer = masquer, avec journal (qui, quand, avant / après).
// Stockage : schéma privé `agence` (non exposé par l'API). Servi par le connecteur AGE Cerveau (agolfing-cerveau).

export const THEMES = ["devis", "offres", "mails", "mars", "clients", "fournisseurs", "general"] as const;

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WR = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };

export function makeHabitudes(sql: any, who: () => string) {
  let ready: Promise<void> | null = null;
  const ensure = () => ready ??= (async () => {
    await sql`create schema if not exists agence`;
    await sql`create table if not exists agence.habitudes (
      id bigserial primary key, theme text not null default 'general', texte text not null,
      auteur text not null, cree_le timestamptz not null default now(),
      modifie_par text, modifie_le timestamptz, retiree_par text, retiree_le timestamptz)`;
    await sql`create table if not exists agence.habitudes_journal (
      id bigserial primary key, at timestamptz not null default now(), who text not null,
      habitude bigint, action text not null, avant jsonb, apres jsonb)`;
    await sql`revoke all on schema agence from anon, authenticated`.catch(() => {});
  })().catch((e) => { ready = null; throw e; });

  const theme = (t: unknown) => {
    const v = String(t ?? "general").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (!(THEMES as readonly string[]).includes(v)) throw new Error(`Thème inconnu : ${t}. Thèmes possibles : ${THEMES.join(", ")}.`);
    return v;
  };
  const date = (d: unknown) => d ? new Date(d as string).toISOString().slice(0, 10) : null;
  const row = (h: any) => ({ id: Number(h.id), theme: h.theme, texte: h.texte, par: h.auteur, le: date(h.cree_le),
    ...(h.modifie_le ? { modifiee_par: h.modifie_par, modifiee_le: date(h.modifie_le) } : {}),
    ...(h.retiree_le ? { retiree_par: h.retiree_par, retiree_le: date(h.retiree_le) } : {}) });

  async function actives() {
    await ensure();
    return await sql`select * from agence.habitudes where retiree_le is null order by theme, id`;
  }

  // Texte ajouté aux consignes du connecteur à chaque connexion : les règles arrivent sans appel d'outil.
  async function pourConsignes(max = 6000) {
    const list = await actives().catch(() => []);
    if (!list.length) return "";
    let out = "\nHABITUDES DE L'AGENCE (règles données par l'équipe, à appliquer partout ; détail et auteurs : habitudes_agence) :";
    let cur = "";
    for (const h of list) {
      const line = `${h.theme !== cur ? `\n[${h.theme}]` : ""}\n- ${h.texte} (n° ${h.id})`;
      if (out.length + line.length > max) { out += "\n… (suite : appelle habitudes_agence)"; break; }
      out += line; cur = h.theme;
    }
    return out;
  }

  const tools: any[] = [
    {
      name: "habitudes_agence", title: "Agence : habitudes et règles de l'équipe", annotations: RO,
      description: "Lit le carnet commun des habitudes de l'agence : les règles que l'équipe a données à Claude (formats, mots à employer ou à éviter, façons de faire), par thème, avec qui l'a dit et quand. À lire au début de tout travail pour l'agence (devis, offres, mails, Mars) et à appliquer. retirees=true montre aussi les règles retirées.",
      inputSchema: { type: "object", properties: {
        theme: { type: "string", enum: [...THEMES], description: "Limiter à un thème" },
        retirees: { type: "boolean", description: "Inclure les règles retirées (historique)" },
      } },
      async run(a: any) {
        await ensure();
        const t = a.theme ? theme(a.theme) : null;
        const list = a.retirees
          ? await sql`select * from agence.habitudes where (${t}::text is null or theme = ${t}) order by theme, id`
          : await sql`select * from agence.habitudes where retiree_le is null and (${t}::text is null or theme = ${t}) order by theme, id`;
        if (!list.length) return { habitudes: [], note: "Aucune habitude enregistrée pour l'instant. Quand quelqu'un donne une règle durable, propose noter_habitude." };
        return { nombre: list.length, habitudes: list.map(row) };
      },
    },
    {
      name: "noter_habitude", title: "Agence : ajouter, modifier ou retirer une habitude", annotations: WR,
      description: "Enregistre dans le carnet COMMUN de l'agence une règle durable que la personne vient de donner (elle s'appliquera au Claude de toute l'équipe), ou en modifie / retire / remet une. À proposer dès qu'une personne corrige Claude ou dit « toujours… », « jamais… », « chez nous on… » ; pas pour une consigne qui ne vaut que pour un dossier. Formule la règle en une phrase claire et générale, sans nom de client. En deux temps : sans confirmer, l'outil renvoie l'aperçu (et les règles proches déjà notées, pour éviter les doublons) ; montre-le, puis rappelle avec confirmer: true seulement après l'accord de la personne. Rien n'est effacé : retirer masque la règle, remettre la rétablit, tout est journalisé.",
      inputSchema: { type: "object", required: ["action"], properties: {
        action: { type: "string", enum: ["ajouter", "modifier", "retirer", "remettre"] },
        texte: { type: "string", description: "La règle, en une phrase (ajouter, modifier)" },
        theme: { type: "string", enum: [...THEMES], description: "Thème (ajouter, modifier) ; general par défaut" },
        id: { type: "number", description: "Numéro de la règle (modifier, retirer, remettre)" },
        confirmer: { type: "boolean", description: "true seulement après l'accord explicite de la personne" },
      } },
      async run(a: any) {
        await ensure();
        const act = String(a.action);
        const texte = typeof a.texte === "string" ? a.texte.trim().replace(/\s+/g, " ") : "";
        if (act === "ajouter" && !texte) throw new Error("Donne le texte de la règle.");
        if (act === "modifier" && !texte && !a.theme) throw new Error("Donne le nouveau texte ou le nouveau thème.");
        if (texte.length > 600) throw new Error("Règle trop longue (600 caractères au plus) : coupe-la en plusieurs règles.");
        let avant: any = null;
        if (act !== "ajouter") {
          if (!a.id) throw new Error("Donne le numéro (id) de la règle.");
          avant = (await sql`select * from agence.habitudes where id = ${a.id}`)[0];
          if (!avant) throw new Error(`Règle n° ${a.id} introuvable.`);
          if (act === "retirer" && avant.retiree_le) throw new Error(`La règle n° ${a.id} est déjà retirée.`);
          if (act === "remettre" && !avant.retiree_le) throw new Error(`La règle n° ${a.id} n'est pas retirée.`);
          if (act === "modifier" && avant.retiree_le) throw new Error(`La règle n° ${a.id} est retirée : remets-la d'abord.`);
        }
        const th = act === "ajouter" ? theme(a.theme) : act === "modifier" && a.theme ? theme(a.theme) : avant?.theme;
        const apres = act === "ajouter" ? { theme: th, texte }
          : act === "modifier" ? { theme: th, texte: texte || avant.texte }
          : act === "retirer" ? { ...row(avant), retiree: true } : { ...row(avant), retiree: false };
        if (!a.confirmer) {
          let proches: any[] = [];
          if (texte) {
            const mots = texte.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((m) => m.length > 3);
            const all = await actives();
            proches = all.filter((h: any) => Number(h.id) !== Number(a.id ?? 0)).map((h: any) => {
              const t = String(h.texte).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
              return { h, n: mots.filter((m) => t.includes(m)).length };
            }).filter((x) => x.n >= 2).sort((x, y) => y.n - x.n).slice(0, 5).map((x) => row(x.h));
          }
          return { apercu: true, action: act, avant: avant ? row(avant) : null, apres, ...(proches.length ? { regles_proches_deja_notees: proches, conseil: "Si l'une dit déjà la même chose, propose plutôt de la modifier." } : {}),
            a_faire: "Montre cet aperçu à la personne (cette règle s'appliquera à toute l'équipe), puis rappelle avec confirmer: true après son accord." };
        }
        let id = avant ? Number(avant.id) : 0;
        if (act === "ajouter") {
          id = Number((await sql`insert into agence.habitudes (theme, texte, auteur) values (${th}, ${texte}, ${who()}) returning id`)[0].id);
        } else if (act === "modifier") {
          await sql`update agence.habitudes set theme = ${th}, texte = ${apres.texte}, modifie_par = ${who()}, modifie_le = now() where id = ${id}`;
        } else if (act === "retirer") {
          await sql`update agence.habitudes set retiree_par = ${who()}, retiree_le = now() where id = ${id}`;
        } else {
          await sql`update agence.habitudes set retiree_par = null, retiree_le = null where id = ${id}`;
        }
        const now = (await sql`select * from agence.habitudes where id = ${id}`)[0];
        await sql`insert into agence.habitudes_journal (who, habitude, action, avant, apres)
          values (${who()}, ${id}, ${act}, ${avant ? sql.json(row(avant)) : null}, ${sql.json(row(now))})`;
        return { fait: true, action: act, habitude: row(now), note: "Enregistré dans le carnet commun : le Claude de chaque membre de l'équipe l'appliquera à sa prochaine connexion." };
      },
    },
  ];

  return { tools, pourConsignes };
}

export const HABITUDES_INSTRUCTIONS = `
Habitudes de l'agence (carnet commun à toute l'équipe) :
- Les règles déjà données par l'équipe sont listées en bas de ces consignes (et en détail par habitudes_agence) : applique-les toujours, elles passent avant tes habitudes par défaut ; si la personne demande autre chose pour un cas précis, fais ce qu'elle dit.
- Quand une personne te corrige ou donne une règle durable (« toujours… », « jamais… », « chez nous on… »), propose en une phrase de l'ajouter au carnet commun avec noter_habitude (aperçu, puis confirmer: true après son accord). Pas pour ce qui ne vaut que pour un dossier ou un client.`;

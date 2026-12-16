# Serveur MCP A Golfing Experience

Un seul point d'entrée, une fonction edge Supabase (`supabase/functions/agolfing-mcp`) :

| Chemin | Usage |
|---|---|
| `POST …/agolfing-mcp/mcp?key=<clé MCP>` | Serveur MCP (Streamable HTTP, réponses JSON, sans session) pour Claude |
| `GET …/agolfing-mcp/api/state?key=<clé site>` | État complet, dans la forme de `assets/store.js` |
| `POST …/agolfing-mcp/api/sync` · `/api/login` · `/api/reset` | Écritures du site et de l'admin, connexion client, remise à zéro de la démo |

Les clés sont dans la table `age_config` (jamais dans le dépôt).

## Brancher sur Claude

claude.ai → Paramètres → Connecteurs → Ajouter un connecteur personnalisé → coller l'adresse `…/agolfing-mcp/mcp?key=…`. Sur un plan Team ou Enterprise, c'est un propriétaire de l'organisation qui l'ajoute une fois pour toute l'équipe.

## Outils (20)

Lecture : `tableau_de_bord`, `rechercher`, `lister_reservations`, `voir_voyage`, `voir_client`, `estimer_prix`, `lister_offres`, `activite_recente`.
Écriture : `creer_devis`, `modifier_voyage`, `modifier_facture`, `changer_statut`, `enregistrer_paiement`, `envoyer_message`, `relancer_solde`, `creer_client`, `modifier_client`, `publier_offre`, `modifier_prix`, `reinitialiser_demo`.

Chaque action de Claude est inscrite dans le journal (`age_activity`, `k = 'claude'`) et déclenche le signal temps réel : le site, l'espace client et l'admin ouverts en direct se mettent à jour dans la seconde.

## Règles métier

Les prix sont calculés par `quote()` de `assets/store.js`, recopiée dans la fonction par `node mcp/build-core.mjs` (à relancer après toute modification de `store.js`). Une facture modifiée par Claude est stockée ligne par ligne (`age_trip_lines`) et le site l'affiche via `trip.invoiceLines`.

## Déployer

La fonction déployée sur Supabase importe `index.ts` depuis ce dépôt, figé sur un commit. Après un changement : pousser, puis redéployer la fonction avec le nouveau SHA. Migrations : `supabase/migrations/`, données de démo : `reinitialiser_demo` ou `POST /api/reset`.

## Pour la production

Projet Supabase dédié (offre Pro), comptes clients sur Supabase Auth (les règles RLS sont prêtes : `age_staff`, `age_my_client()`), OAuth sur le connecteur MCP à la place de la clé dans l'adresse, emails transactionnels (Resend), paiement (Stripe) et signature (Yousign) branchés sur les mêmes tables.

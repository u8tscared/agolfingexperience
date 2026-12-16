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

## Outils (24)

Lecture : `tableau_de_bord`, `rechercher`, `lister_reservations`, `voir_voyage`, `voir_facture` (avec lien PDF), `voir_client`, `estimer_prix`, `lister_offres`, `voir_offre` (fiche hôtel complète), `equipe`, `activite_recente`.
Écriture : `creer_devis`, `modifier_voyage`, `modifier_facture`, `changer_statut`, `enregistrer_paiement`, `envoyer_message`, `relancer_solde`, `conditions_paiement` (acompte et échéances sur mesure), `envoyer_lien_paiement` (démonstration), `profil_joueur` (profil de jeu du client), `creer_client`, `modifier_client`, `publier_offre`, `importer_offres` (offres en lot, par exemple lues sur un site partenaire), `carte_parcours` (vraie carte des 18 trous), `textes_site` (textes du site), `modifier_prix`, `inviter_membre`, `reinitialiser_demo`.

Structure du site (site.ts, table `age_entities`) : `destinations`, `rubriques`, `pages_site`, `menus_site`. Suppressions protégées par `confirmer: true` : `supprimer_offre`, `supprimer_client`, `retirer_membre`.

## Équipe

Chaque membre a sa propre adresse de connecteur (table `age_team`, clé hors dépôt) : ses actions via Claude sont signées à son nom dans le journal (`who`, `via = 'claude'`). `inviter_membre` crée un membre et son adresse ; `GET /api/team` les liste pour la page « Connecter Claude » du Studio.

Chaque action de Claude est inscrite dans le journal (`age_activity`, `k = 'claude'`) et déclenche le signal temps réel : le site, l'espace client et l'admin ouverts en direct se mettent à jour dans la seconde.

## Règles métier

Les prix sont calculés par `quote()` de `assets/store.js`, recopiée dans la fonction par `node mcp/build-core.mjs` (à relancer après toute modification de `store.js`). Une facture modifiée par Claude est stockée ligne par ligne (`age_trip_lines`) et le site l'affiche via `trip.invoiceLines`.

## Déployer

La fonction déployée sur Supabase importe `index.ts` depuis ce dépôt, figé sur un commit. Après un changement : pousser, puis redéployer la fonction avec le nouveau SHA. Migrations : `supabase/migrations/`, données de démo : `reinitialiser_demo` ou `POST /api/reset`.

## Pour la production

Projet Supabase dédié (offre Pro), comptes clients sur Supabase Auth (les règles RLS sont prêtes : `age_staff`, `age_my_client()`), OAuth sur le connecteur MCP à la place de la clé dans l'adresse, emails transactionnels (Resend), paiement (Stripe) et signature (Yousign) branchés sur les mêmes tables.

## Gestion (gestion.ts)

Fournisseurs et contrats, CRM fournisseurs, marges, paiements fournisseurs, groupes, tâches et export comptable : `supabase/functions/agolfing-mcp/gestion.ts`, règles partagées avec le Studio dans `assets/gestion-core.mjs`. Tables : migration `20261216_006_gestion.sql`, recopiée dans `gestion-schema.ts` (la fonction crée les tables au premier besoin si la migration n'a pas été appliquée ; régénérer ce fichier après toute modification de la migration).

Outils : `tableau_gestion`, `lister_fournisseurs`, `voir_fournisseur`, `enregistrer_contrat`, `prix_offres`, `modifier_fournisseur`, `modifier_tarif`, `historique_prix`, `allotements`, `modifier_allotement`, `contacts_fournisseur`, `noter_echange`, `couts_dossier`, `marge`, `payer_fournisseur`, `paiements_fournisseurs`, `participants_groupe`, `voir_groupe`, `paiement_participant`, `relancer_participants`, `creer_tache`, `lister_taches`, `modifier_tache`, `generer_rappels`, `export_comptable`.

API du Studio : `GET /api/gestion` (toutes les données de gestion), `POST /api/tool` `{name, arguments, who}` (mêmes outils, signés au nom du membre, via « studio »), `GET /api/export?du=&au=&format=csv|ecritures`.

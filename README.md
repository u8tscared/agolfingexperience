# A Golfing Experience — plateforme

Site public, réservation en ligne, espace client et admin de l'agence A Golfing Experience.

- `index.html` : site public, réservation en ligne (devis, signature, acompte), comptes clients et espace « Mon voyage ».
- `admin.html` : espace équipe « AGE Studio » (non lié depuis le site ; `index.html#studio` y redirige).
- `assets/site-app.js|css` : réservation en ligne, comptes, onboarding, espace client.
- `assets/admin-app.js` : pipeline, clients, offres, paiements, emails, panneau Claude.
- `assets/store.js` : modèle de données et règles communes (calcul des devis, statuts, emails, documents).
- `img/` : photos et logos de l'agence.

En démo, les données vivent dans le navigateur et se synchronisent en direct entre le site et l'admin ouverts dans le même navigateur.

## Démo et version réelle

L'admin a un sélecteur Démo / Réel. Démo : données d'exemple (compte client de démonstration : claire.martin@exemple.fr / golf2027). Réel : base vide avec les offres, prête à recevoir de vrais comptes. Si `assets/age-supabase.js` est présent et configuré, la même interface `AGE.*` est servie par Supabase.

## Version en direct et serveur MCP (Claude)

- `supabase/` : base commune (tables `age_*`) et fonction `agolfing-mcp` qui sert à la fois le serveur MCP pour Claude et l'API du site. Voir `mcp/README.md`.
- `assets/age-supabase.js` : branche le site et l'admin sur cette base. Inactif par défaut (démo dans le navigateur) ; ouvrir une page avec `?live=<clé du site>` pour passer en direct, `?demo` pour revenir.

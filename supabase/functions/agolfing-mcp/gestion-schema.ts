// GÉNÉRÉ depuis supabase/migrations/20261216_006_gestion.sql (même contenu) : la fonction crée ses tables
// au premier besoin si la migration n'a pas été appliquée. Régénérer après toute modification de la migration.
export const SCHEMA = `-- A Golfing Experience — modules de gestion : fournisseurs et contrats (tarifs nets, allotements,
-- historique des prix), coûts et marge par dossier, paiements fournisseurs, voyages de groupe
-- (participants et parts), tâches et rappels de l'équipe. Export comptable calculé à la demande.
-- Même règle que le reste : tables age_, RLS fermée (seule la fonction agolfing-mcp écrit).

create table if not exists age_suppliers (
  id text primary key,
  kind text not null default 'hotel' check (kind in ('hotel','golf','dmc','transport','autre')),
  name text not null,
  dest text,                                   -- destination du site (algarve, maurice…)
  place text,
  country text,
  stars int,
  contact jsonb not null default '{}',         -- {name, email, phone, role}
  website text,
  currency text not null default 'EUR',
  terms text,                                  -- conditions de paiement fournisseur
  commission numeric(5,2),
  notes text,
  offer_ids text[] not null default '{}',      -- offres du site liées
  extra jsonb not null default '{}',
  since timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists age_contracts (
  id text primary key,
  supplier_id text not null references age_suppliers(id) on delete cascade,
  season text not null,                        -- ex. Saison 2027
  valid_from date,
  valid_to date,
  signed_on date,
  currency text not null default 'EUR',
  source text not null default 'manuel',       -- pdf | email | web | manuel
  source_ref text,                             -- nom du fichier, objet du mail ou adresse
  status text not null default 'actif' check (status in ('actif','brouillon','expire','remplace')),
  release_days int,
  cancellation text,
  payment text,
  conditions text,
  who text,
  created_at timestamptz not null default now()
);

create table if not exists age_rates (
  id uuid primary key default gen_random_uuid(),
  contract_id text not null references age_contracts(id) on delete cascade,
  supplier_id text not null references age_suppliers(id) on delete cascade,
  product text not null,                       -- ex. Chambre double vue golf, Green fee Championship
  unit text not null default 'nuit_chambre' check (unit in ('nuit_chambre','nuit_personne','green_fee','forfait','personne')),
  board text,
  period_from date,
  period_to date,
  net numeric(10,2) not null,
  rack numeric(10,2),
  min_nights int,
  notes text
);

create table if not exists age_allotments (
  id uuid primary key default gen_random_uuid(),
  contract_id text not null references age_contracts(id) on delete cascade,
  supplier_id text not null references age_suppliers(id) on delete cascade,
  product text not null,
  period_from date not null,
  period_to date not null,
  rooms int not null,
  used int not null default 0,
  release_days int not null default 21,
  notes text
);

create table if not exists age_price_history (
  id bigint generated always as identity primary key,
  supplier_id text not null references age_suppliers(id) on delete cascade,
  contract_id text references age_contracts(id) on delete set null,
  product text not null,
  period text,
  old_net numeric(10,2),
  new_net numeric(10,2) not null,
  currency text not null default 'EUR',
  who text,
  at timestamptz not null default now()
);

create table if not exists age_trip_costs (
  id text primary key,
  trip_id text not null references age_trips(id) on delete cascade,
  supplier_id text references age_suppliers(id) on delete set null,
  label text not null,
  amount numeric(12,2) not null,               -- en devise du fournisseur
  currency text not null default 'EUR',
  fx numeric(10,5) not null default 1,         -- taux vers l'euro
  due date,
  ref text,                                    -- n° de facture fournisseur
  estimated boolean not null default false,    -- estimé depuis le contrat, à confirmer
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists age_supplier_payments (
  id text primary key,
  cost_id text not null references age_trip_costs(id) on delete cascade,
  amount numeric(12,2) not null,               -- en devise du coût
  method text not null default 'Virement',
  ref text,
  who text,
  at timestamptz not null default now()
);

create table if not exists age_group_members (
  id text primary key,
  trip_id text not null references age_trips(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  golfer boolean not null default true,
  share numeric(12,2) not null default 0,      -- part due par ce participant
  room text,
  idx text,
  notes text,
  pos int not null default 0
);

create table if not exists age_group_payments (
  id text primary key,
  member_id text not null references age_group_members(id) on delete cascade,
  trip_id text not null references age_trips(id) on delete cascade,
  amount numeric(12,2) not null,
  method text not null default 'Virement',
  at timestamptz not null default now()
);

create table if not exists age_tasks (
  id text primary key,
  title text not null,
  notes text,
  assignee text,                               -- membre de l'équipe (age_team.id)
  trip_id text references age_trips(id) on delete cascade,
  client_id text references age_clients(id) on delete cascade,
  supplier_id text references age_suppliers(id) on delete cascade,
  due date,
  remind_at timestamptz,
  priority text not null default 'normale' check (priority in ('basse','normale','haute')),
  status text not null default 'a_faire' check (status in ('a_faire','fait')),
  kind text not null default 'manuel',         -- manuel | auto (rappel généré)
  auto_key text unique,                        -- évite de recréer le même rappel automatique
  created_by text,
  created_at timestamptz not null default now(),
  done_at timestamptz,
  done_by text
);

create index if not exists age_rates_sup on age_rates(supplier_id, product);
create index if not exists age_allot_sup on age_allotments(supplier_id, period_from);
create index if not exists age_hist_sup on age_price_history(supplier_id, product, at);
create index if not exists age_costs_trip on age_trip_costs(trip_id);
create index if not exists age_spay_cost on age_supplier_payments(cost_id);
create index if not exists age_gm_trip on age_group_members(trip_id, pos);
create index if not exists age_tasks_due on age_tasks(status, due);

drop trigger if exists age_t_touch on age_suppliers;
create trigger age_t_touch before update on age_suppliers for each row execute function age_touch();

do $$ declare t text; begin
  foreach t in array array['age_suppliers','age_contracts','age_rates','age_allotments','age_price_history','age_trip_costs','age_supplier_payments','age_group_members','age_group_payments','age_tasks'] loop
    execute format('drop trigger if exists age_t_notify on %I', t);
    execute format('create trigger age_t_notify after insert or update or delete on %I for each statement execute function age_notify()', t);
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists age_staff_all on %I', t);
    execute format('create policy age_staff_all on %I for all to authenticated using (age_is_staff()) with check (age_is_staff())', t);
  end loop;
end $$;

-- CRM fournisseurs : les personnes à joindre dans chaque hôtel ou golf, et le fil des échanges
-- (appels, emails, rendez-vous) et des visites ou tests d'hôtels (compte rendu, note, photos, prochaine visite).
create table if not exists age_supplier_contacts (
  id text primary key,
  supplier_id text not null references age_suppliers(id) on delete cascade,
  name text not null,
  role text,                                   -- directeur, commercial, réception, golf…
  email text,
  phone text,
  mobile text,
  lang text,
  main boolean not null default false,
  notes text,
  pos int not null default 0
);
create table if not exists age_supplier_events (
  id text primary key,
  supplier_id text not null references age_suppliers(id) on delete cascade,
  contact_id text references age_supplier_contacts(id) on delete set null,
  kind text not null default 'note' check (kind in ('appel','email','rdv','visite','test','salon','note')),
  at date not null default current_date,
  who text,                                    -- membre de l'équipe
  title text not null,
  body text,                                   -- compte rendu
  rating int check (rating between 1 and 5),   -- note d'une visite ou d'un test
  photos jsonb not null default '[]',          -- adresses des photos
  next_date date,                              -- prochaine visite ou relance
  created_at timestamptz not null default now()
);
create index if not exists age_sc_sup on age_supplier_contacts(supplier_id, pos);
create index if not exists age_se_sup on age_supplier_events(supplier_id, at desc);
do $$ declare t text; begin
  foreach t in array array['age_supplier_contacts','age_supplier_events'] loop
    execute format('drop trigger if exists age_t_notify on %I', t);
    execute format('create trigger age_t_notify after insert or update or delete on %I for each statement execute function age_notify()', t);
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists age_staff_all on %I', t);
    execute format('create policy age_staff_all on %I for all to authenticated using (age_is_staff()) with check (age_is_staff())', t);
  end loop;
end $$;
`;

// GÉNÉRÉ depuis supabase/migrations/20261216_008_reservations_fournisseurs.sql (même contenu).
export const SCHEMA_RESA = `-- A Golfing Experience — demandes de réservation envoyées aux fournisseurs (hôtels, golfs, transferts) :
-- le mail préparé pour le contact de l'hôtel, puis le suivi envoyée → option / confirmée (numéro de
-- confirmation) ou refusée, avec relance automatique tant que l'hôtel n'a pas répondu.
create table if not exists age_supplier_bookings (
  id text primary key,
  trip_id text not null,
  supplier_id text not null references age_suppliers(id) on delete cascade,
  contact_id text references age_supplier_contacts(id) on delete set null,
  status text not null default 'a_envoyer' check (status in ('a_envoyer','envoyee','option','confirmee','refusee','annulee')),
  lang text not null default 'fr',
  email_to text,
  subject text not null,
  body text not null,
  details jsonb not null default '{}',          -- arrivée, départ, chambres, voyageurs, départs de golf, demandes
  option_until date,                            -- date limite d'une option posée par l'hôtel
  conf_ref text,                                -- numéro de confirmation de l'hôtel
  answer text,                                  -- réponse de l'hôtel (résumé)
  sent_at timestamptz,
  answered_at timestamptz,
  remind_on date,                               -- relancer l'hôtel à cette date sans réponse
  who text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists age_sb_trip on age_supplier_bookings(trip_id);
create index if not exists age_sb_sup on age_supplier_bookings(supplier_id, created_at desc);
do $$ declare t text; begin
  foreach t in array array['age_supplier_bookings'] loop
    execute format('drop trigger if exists age_t_notify on %I', t);
    execute format('create trigger age_t_notify after insert or update or delete on %I for each statement execute function age_notify()', t);
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists age_staff_all on %I', t);
    execute format('create policy age_staff_all on %I for all to authenticated using (age_is_staff()) with check (age_is_staff())', t);
  end loop;
end $$;
`;

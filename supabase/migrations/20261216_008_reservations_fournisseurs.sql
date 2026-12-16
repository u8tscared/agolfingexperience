-- A Golfing Experience — demandes de réservation envoyées aux fournisseurs (hôtels, golfs, transferts) :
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

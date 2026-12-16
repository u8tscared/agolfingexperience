-- A Golfing Experience — base commune (site, espace client, admin, serveur MCP)
-- Aligné sur le modèle de assets/store.js. Toutes les tables sont préfixées age_.
-- Accès : le serveur (fonction agolfing-mcp, clé service) lit et écrit ; RLS fermée par défaut,
-- avec des règles prêtes pour l'espace client (Supabase Auth) et l'équipe (age_staff).

create table if not exists age_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  member text not null,                     -- stephane | sophie | christie | steve
  role text not null default 'conseiller' check (role in ('admin','conseiller')),
  created_at timestamptz not null default now()
);
create or replace function age_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from age_staff where user_id = auth.uid());
$$;

create table if not exists age_clients (
  id text primary key,
  user_id uuid unique references auth.users(id) on delete set null,
  first text not null,
  last text not null,
  email text not null unique,
  phone text default '',
  city text default '',
  idx text default '',                      -- index de golf
  is_group boolean not null default false,
  confirmed boolean not null default false,
  notes text,
  since timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create or replace function age_my_client() returns text
language sql stable security definer set search_path = public as $$
  select id from age_clients where user_id = auth.uid();
$$;

create table if not exists age_offers (
  id text primary key,
  name text not null,
  place text,
  dest text not null,
  price numeric(10,2) not null,             -- à partir de, par golfeur
  nights int not null default 7,
  golf text,
  board text,
  img text,
  cat text,
  tag text,
  until date,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists age_trips (
  id text primary key,                      -- AGE-27-0142
  client_id text not null references age_clients(id) on delete restrict,
  dest text not null,
  hotel text not null,
  img text,
  offer_id text references age_offers(id) on delete set null,
  start date not null,
  nights int not null default 7,
  tours int not null default 5,
  std text not null default '5' check (std in ('4','5')),
  pax jsonb not null default '{"g":2,"n":0}',
  room text not null default 'double',
  board text,
  base_pp numeric(10,2) not null,
  opts jsonb not null default '{}',
  days jsonb not null default '[]',
  total numeric(12,2) not null default 0,
  status text not null default 'demande' check (status in ('demande','devis','signe','acompte','solde','voyage','termine','annule')),
  advisor text not null default 'stephane',
  signed jsonb,
  callback jsonb,
  notes text,
  created timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Lignes du devis / de la facture quand elles ont été modifiées à la main (ou par Claude).
-- Absentes : le site recalcule avec quote(). Présentes : elles font foi et trip.total suit.
create table if not exists age_trip_lines (
  id uuid primary key default gen_random_uuid(),
  trip_id text not null references age_trips(id) on delete cascade,
  pos int not null default 1,
  label text not null,
  detail text not null default '',
  qty numeric(10,2) not null default 1,
  unit numeric(10,2) not null
);

create table if not exists age_payments (
  id text primary key,
  trip_id text not null references age_trips(id) on delete cascade,
  kind text not null,
  amount numeric(12,2) not null,
  method text not null default 'Carte bancaire',
  at timestamptz not null default now()
);

create table if not exists age_messages (
  id uuid primary key default gen_random_uuid(),
  trip_id text not null references age_trips(id) on delete cascade,
  "from" text not null check ("from" in ('client','agence')),
  who text,
  text text not null,
  at timestamptz not null default now()
);

create table if not exists age_emails (
  id text primary key,
  trip_id text references age_trips(id) on delete cascade,
  client_id text references age_clients(id) on delete cascade,
  kind text not null,
  at timestamptz not null default now()
);

create table if not exists age_activity (
  id bigint generated always as identity primary key,
  trip_id text references age_trips(id) on delete cascade,
  k text not null default 'info',
  text text not null,
  at timestamptz not null default now()
);

create index if not exists age_trips_client on age_trips(client_id);
create index if not exists age_lines_trip on age_trip_lines(trip_id, pos);
create index if not exists age_pay_trip on age_payments(trip_id);
create index if not exists age_msg_trip on age_messages(trip_id, at);
create index if not exists age_act_at on age_activity(at desc);

-- Total du voyage = somme des lignes quand elles existent
create or replace function age_lines_total() returns trigger language plpgsql as $$
declare t text := coalesce(new.trip_id, old.trip_id);
begin
  if exists (select 1 from age_trip_lines where trip_id = t) then
    update age_trips set total = (select round(sum(qty*unit)) from age_trip_lines where trip_id = t) where id = t;
  end if;
  return null;
end $$;
drop trigger if exists age_t_lines on age_trip_lines;
create trigger age_t_lines after insert or update or delete on age_trip_lines for each row execute function age_lines_total();

create or replace function age_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['age_trips','age_clients','age_offers'] loop
    execute format('drop trigger if exists age_t_touch on %I', t);
    execute format('create trigger age_t_touch before update on %I for each row execute function age_touch()', t);
  end loop;
end $$;

-- Signal temps réel : toute écriture (Claude, admin, client) prévient les pages ouvertes,
-- qui rechargent les données. Canal public "agolfing", aucun contenu n'y transite.
create or replace function age_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform realtime.send(jsonb_build_object('table', TG_TABLE_NAME, 'op', TG_OP), 'change', 'agolfing', false);
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['age_clients','age_offers','age_trips','age_trip_lines','age_payments','age_messages','age_emails','age_activity'] loop
    execute format('drop trigger if exists age_t_notify on %I', t);
    execute format('create trigger age_t_notify after insert or update or delete on %I for each statement execute function age_notify()', t);
  end loop;
end $$;

-- RLS
do $$ declare t text; begin
  foreach t in array array['age_staff','age_clients','age_offers','age_trips','age_trip_lines','age_payments','age_messages','age_emails','age_activity'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists age_staff_all on %I', t);
    execute format('create policy age_staff_all on %I for all to authenticated using (age_is_staff()) with check (age_is_staff())', t);
  end loop;
end $$;

drop policy if exists age_offers_public on age_offers;
create policy age_offers_public on age_offers for select using (published and (until is null or until >= current_date));
drop policy if exists age_clients_self on age_clients;
create policy age_clients_self on age_clients for select to authenticated using (user_id = auth.uid());
drop policy if exists age_trips_self on age_trips;
create policy age_trips_self on age_trips for select to authenticated using (client_id = age_my_client());
do $$ declare t text; begin
  foreach t in array array['age_trip_lines','age_payments','age_messages'] loop
    execute format('drop policy if exists age_self on %I', t);
    execute format('create policy age_self on %I for select to authenticated using (exists (select 1 from age_trips x where x.id = trip_id and x.client_id = age_my_client()))', t);
  end loop;
end $$;
drop policy if exists age_msg_self_write on age_messages;
create policy age_msg_self_write on age_messages for insert to authenticated with check ("from" = 'client' and exists (select 1 from age_trips x where x.id = trip_id and x.client_id = age_my_client()));

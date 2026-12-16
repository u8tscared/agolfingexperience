-- Offres complètes (lien de l'hôtel, description, période de validité, inclus),
-- journal « qui a fait quoi » (who = membre de l'équipe, via = claude | studio | site),
-- et l'équipe avec une adresse de connecteur Claude par personne (clés hors dépôt).
alter table age_offers add column if not exists url text;
alter table age_offers add column if not exists description text;
alter table age_offers add column if not exists valid_from date;
alter table age_offers add column if not exists valid_to date;
alter table age_offers add column if not exists inclus text;
alter table age_offers add column if not exists extra jsonb not null default '{}';
alter table age_activity add column if not exists who text;
alter table age_activity add column if not exists via text;
create table if not exists age_team (
  id text primary key,
  n text not null,
  r text,
  c text,
  mcp_key text unique,          -- renseignée à la main, jamais dans le dépôt
  pos int not null default 0
);
alter table age_team enable row level security;
revoke all on age_team from anon, authenticated;

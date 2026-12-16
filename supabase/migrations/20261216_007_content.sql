-- Textes et réglages du site modifiables par Claude (MCP) et le Studio, sans toucher au code.
-- Clé libre (ex. "accueil.titre"), valeur JSON (texte, liste, objet). Le site garde ses valeurs par défaut
-- et n'applique que les clés présentes ici.
create table if not exists age_content (
  key text primary key,
  value jsonb not null,
  who text,
  updated_at timestamptz not null default now()
);
alter table age_content enable row level security;
revoke all on age_content from anon, authenticated;
drop trigger if exists age_t_notify on age_content;
create trigger age_t_notify after insert or update or delete on age_content for each statement execute function age_notify();

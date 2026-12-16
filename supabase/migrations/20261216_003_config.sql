-- Clés d'accès du serveur MCP et de l'API du site (lues par la fonction agolfing-mcp).
-- Les valeurs ne sont pas dans le dépôt : insert into age_config values ('mcp_key','…'),('site_key','…'),('site_url','https://…');
create table if not exists age_config (key text primary key, value text not null);
alter table age_config enable row level security;
revoke all on age_config from anon, authenticated;

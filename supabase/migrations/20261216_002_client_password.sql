-- Mot de passe des comptes clients de la démo hébergée (haché côté serveur, jamais renvoyé).
-- En production : Supabase Auth (age_clients.user_id) remplace ce champ.
alter table age_clients add column if not exists pw_hash text;

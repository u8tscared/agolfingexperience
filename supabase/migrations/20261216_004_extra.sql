-- Champs supplémentaires du site (niveau de jeu, date de confirmation de l'email…) sans migration à chaque ajout.
alter table age_clients add column if not exists extra jsonb not null default '{}';
alter table age_trips add column if not exists extra jsonb not null default '{}';

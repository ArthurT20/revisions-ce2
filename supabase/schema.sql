-- Révisions CE2 — base de données Supabase
-- À exécuter une seule fois : Supabase → SQL Editor → New query → coller → Run.
-- Le script peut être relancé sans risque.

-- Une ligne par compte famille : tout l'état de l'application (réglages,
-- progression, tirelire) au format JSON. Les données d'une famille tiennent
-- en quelques dizaines de kilo-octets.
create table if not exists public.family_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null,
  updated_at timestamptz not null default now()
);

-- Les projets Supabase récents n'exposent plus les nouvelles tables à l'application :
-- on autorise explicitement les comptes connectés (et eux seuls, pas les visiteurs).
grant select, insert, update on table public.family_state to authenticated;

-- Sécurité : chaque compte ne peut lire et écrire que sa propre ligne.
alter table public.family_state enable row level security;

drop policy if exists "lire ses données" on public.family_state;
create policy "lire ses données" on public.family_state
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "créer ses données" on public.family_state;
create policy "créer ses données" on public.family_state
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "modifier ses données" on public.family_state;
create policy "modifier ses données" on public.family_state
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Aucune politique de suppression : l'application ne supprime jamais les données.
-- Aucun accès pour les visiteurs non connectés (rôle anon).

-- Maintien en éveil : Supabase met en pause les projets gratuits sans activité pendant 7 jours.
-- Une tâche GitHub (.github/workflows/keep-alive.yml) appelle cette fonction tous les 3 jours.
-- Elle renvoie seulement l'heure du serveur : aucune donnée n'est exposée.
create or replace function public.ping()
returns timestamptz
language sql
stable
as $$ select now() $$;

grant execute on function public.ping() to anon, authenticated;

-- À exécuter UNE FOIS dans Supabase > SQL Editor.
--
-- Durées de conservation annoncées dans la politique de confidentialité :
--   • statistiques de visite anonymes (analytics_events) : 13 mois maximum
--   • conversations avec Mansara AI (assistant_messages)  : 12 mois maximum
--
-- Cette tâche tourne chaque nuit (03:10 UTC) et SUPPRIME DÉFINITIVEMENT les lignes plus anciennes.
-- Avant de l'activer, tu peux voir ce qui serait supprimé aujourd'hui avec :
--   select count(*) from public.analytics_events  where created_at < now() - interval '13 months';
--   select count(*) from public.assistant_messages where created_at < now() - interval '12 months';

create extension if not exists pg_cron;

create or replace function public.purge_old_data()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.analytics_events  where created_at < now() - interval '13 months';
  delete from public.assistant_messages where created_at < now() - interval '12 months';
$$;

revoke all on function public.purge_old_data() from public, anon, authenticated;

-- Remplace la tâche si elle existe déjà
select cron.unschedule(jobid) from cron.job where jobname = 'purge-old-data';
select cron.schedule('purge-old-data', '10 3 * * *', $$select public.purge_old_data();$$);

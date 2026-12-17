-- Ateliers IA (exercices de type « prompt » corrigés par Mansara)
-- Déjà appliqué en base le 17/12/2026. Gardé ici pour l'historique. Sans danger si relancé.
-- La fonction serveur « prompt-coach » écrit une ligne par correction (c'est ce qui compte le quota).

create table if not exists public.prompt_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  prompt text not null check (char_length(prompt) <= 2000),
  criteria jsonb not null default '{}'::jsonb,
  passed boolean not null default false,
  feedback text not null default '',
  level smallint not null default 1 check (level between 1 and 4),
  via_ai boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists prompt_attempts_user_day on public.prompt_attempts (user_id, created_at desc);
create index if not exists prompt_attempts_user_ex on public.prompt_attempts (user_id, exercise_id, created_at desc);
create index if not exists prompt_attempts_month on public.prompt_attempts (created_at);
alter table public.prompt_attempts enable row level security;
-- L'élève relit ses propres tentatives ; seule la fonction serveur (clé service) écrit.
drop policy if exists prompt_attempts_own_select on public.prompt_attempts;
create policy prompt_attempts_own_select on public.prompt_attempts for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
revoke all on public.prompt_attempts from anon;
revoke insert, update, delete, truncate, trigger, references on public.prompt_attempts from authenticated;
grant select on public.prompt_attempts to authenticated;

-- Réglages facultatifs de la fonction (Supabase → Edge Functions → Secrets) :
--   PROMPT_COACH_DAILY_QUOTA  (30 par défaut)   PROMPT_COACH_MONTHLY_CAP (6000 par défaut)
--   PROMPT_COACH_PROVIDERS    (sinon ASSISTANT_PROVIDERS, sinon gemini,groq,anthropic)
-- Les clés IA sont les mêmes que pour Mansara AI et le tuteur : rien à ajouter.

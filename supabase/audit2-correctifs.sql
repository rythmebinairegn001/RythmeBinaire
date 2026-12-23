-- Audit de sécurité n°2 : copie de ce qui est appliqué dans la base (relançable sans risque).

-- Audit n°2, point 1 : l'élève ne peut plus modifier que read_at sur les messages reçus.
revoke update on public.teacher_messages from authenticated, anon;
grant update (read_at) on public.teacher_messages to authenticated;

-- Audit n°2, point 3 : le quota IA est réservé AVANT l'appel à l'IA, de façon atomique.
-- Une ligne par appel (Mansara AI, tuteur, ateliers). Des requêtes envoyées en même temps passent une par une.
create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  kind text not null check (kind in ('assistant', 'tutor', 'prompt')),
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_kind_time on public.ai_usage (kind, created_at);
create index if not exists ai_usage_user_kind_time on public.ai_usage (user_id, kind, created_at);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

create or replace function public.ai_reserve(
  p_user uuid, p_kind text, p_daily int, p_monthly_user int, p_monthly_global int
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_day timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  v_month timestamptz := date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  v_today int; v_user_month int; v_global int; v_id uuid;
begin
  if p_user is null or p_kind not in ('assistant', 'tutor', 'prompt') then
    return jsonb_build_object('ok', false, 'code', 'bad_request');
  end if;
  -- Un seul calcul à la fois par type d'IA : impossible de passer à plusieurs en même temps.
  perform pg_advisory_xact_lock(hashtext('ai_quota:' || p_kind));
  select count(*) filter (where user_id = p_user and created_at >= v_day),
         count(*) filter (where user_id = p_user),
         count(*)
    into v_today, v_user_month, v_global
    from ai_usage where kind = p_kind and created_at >= v_month;
  if v_today >= p_daily then return jsonb_build_object('ok', false, 'code', 'daily_quota'); end if;
  if v_user_month >= p_monthly_user then return jsonb_build_object('ok', false, 'code', 'user_monthly'); end if;
  if v_global >= p_monthly_global then return jsonb_build_object('ok', false, 'code', 'monthly_cap'); end if;
  insert into ai_usage (user_id, kind) values (p_user, p_kind) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'remaining_today', greatest(0, p_daily - v_today - 1));
end $$;

-- Si l'IA échoue, la réservation est rendue : l'élève ne perd pas son message.
create or replace function public.ai_release(p_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from ai_usage where id = p_id and created_at > now() - interval '10 minutes';
$$;

revoke all on function public.ai_reserve(uuid, text, int, int, int) from public, anon, authenticated;
revoke all on function public.ai_release(uuid) from public, anon, authenticated;
grant execute on function public.ai_reserve(uuid, text, int, int, int) to service_role;
grant execute on function public.ai_release(uuid) to service_role;

-- Audit n°2, point 2 (choix « mixte ») : la note d'un quiz enregistrée est calculée PAR LE SERVEUR
-- à partir des réponses de l'élève. Hors connexion, le quiz reste jouable (correction locale) mais rien n'est enregistré.
create or replace function public.submit_quiz(p_exercise uuid, p_lang text, p_picks jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_type text; v_lesson uuid; v_course uuid; v_status course_status;
  v_raw text; v_def jsonb; v_q jsonb; v_want int[]; v_got int[];
  v_total int; v_correct int := 0; v_percent int; v_pass int; v_passed boolean;
  v_wrong jsonb := '[]'::jsonb; v_course_title text; v_lesson_title text; i int;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if jsonb_typeof(p_picks) is distinct from 'array' then raise exception 'bad_picks'; end if;

  select e.type, e.lesson_id, m.course_id, c.status
    into v_type, v_lesson, v_course, v_status
    from exercises e join lessons l on l.id = e.lesson_id
    join modules m on m.id = l.module_id join courses c on c.id = m.course_id
   where e.id = p_exercise;
  if v_type is distinct from 'quiz' then raise exception 'not_a_quiz'; end if;
  if v_status <> 'published' and not is_admin() then raise exception 'not_found'; end if;

  select instructions into v_raw from exercise_translations
   where exercise_id = p_exercise and lang = (case when p_lang = 'en' then 'en' else 'fr' end)::preferred_lang;
  if v_raw is null then
    select instructions into v_raw from exercise_translations where exercise_id = p_exercise and lang = 'fr';
  end if;
  begin v_def := v_raw::jsonb; exception when others then raise exception 'bad_quiz'; end;
  v_total := coalesce(jsonb_array_length(v_def->'questions'), 0);
  if v_total = 0 then raise exception 'bad_quiz'; end if;
  if jsonb_array_length(p_picks) <> v_total then raise exception 'bad_picks'; end if;

  for i in 0 .. v_total - 1 loop
    v_q := v_def->'questions'->i;
    if jsonb_typeof(v_q->'answer') = 'array' then
      select coalesce(array_agg(distinct x::int order by x::int), '{}') into v_want from jsonb_array_elements_text(v_q->'answer') x;
    else
      v_want := array[(v_q->>'answer')::int];
    end if;
    if jsonb_typeof(p_picks->i) = 'array' then
      select coalesce(array_agg(distinct x::int order by x::int), '{}') into v_got from jsonb_array_elements_text(p_picks->i) x;
    else
      v_got := '{}';
    end if;
    if v_got = v_want then v_correct := v_correct + 1;
    else v_wrong := v_wrong || jsonb_build_object('i', i, 'q', left(coalesce(v_q->>'q', ''), 300));
    end if;
  end loop;

  v_percent := round(v_correct * 100.0 / v_total);
  v_pass := coalesce((v_def->>'pass_percent')::int, 70);
  v_passed := v_percent >= v_pass;

  select title into v_course_title from course_translations where course_id = v_course
    order by (lang::text = p_lang) desc limit 1;
  select title into v_lesson_title from lesson_translations where lesson_id = v_lesson
    order by (lang::text = p_lang) desc limit 1;

  insert into quiz_attempts (user_id, course_id, lesson_id, course_title, lesson_title, score, total, percent, passed, wrong)
  values (v_uid, v_course::text, v_lesson::text, left(coalesce(v_course_title, ''), 200), left(coalesce(v_lesson_title, ''), 200),
          v_correct, v_total, v_percent, v_passed, v_wrong);

  return jsonb_build_object('score', v_correct, 'total', v_total, 'percent', v_percent, 'passed', v_passed);
end $$;

revoke all on function public.submit_quiz(uuid, text, jsonb) from public, anon;
grant execute on function public.submit_quiz(uuid, text, jsonb) to authenticated, service_role;

-- Appliqué le 23/12/2026, une fois le site qui utilise submit_quiz en ligne :
-- 1) plus d'écriture directe des notes ; 2) les quiz (et leurs réponses) ne sont plus lisibles sans compte.
drop policy if exists "Student records own quiz attempts" on public.quiz_attempts;
alter policy "Read exercise translations" on public.exercise_translations using (
  exists (
    select 1 from exercises e
      join lessons l on l.id = e.lesson_id
      join modules m on m.id = l.module_id
      join courses c on c.id = m.course_id
     where e.id = exercise_translations.exercise_id
       and (c.status = 'published'::course_status or is_admin())
       and (e.type <> 'quiz' or auth.uid() is not null)
  )
);

-- 3) Certificat (cours ou parcours) : chaque quiz doit avoir été réussi en ligne, note calculée par le serveur.
create or replace function public.trg_certificate_requires_quizzes() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_courses text[];
begin
  if new.course_id like 'path:%' then
    select course_ids::text[] into v_courses from learning_paths where 'path:' || id::text = new.course_id;
  else
    v_courses := array[new.course_id];
  end if;
  if exists (
    select 1 from exercises e
      join lessons l on l.id = e.lesson_id
      join modules m on m.id = l.module_id
     where e.type = 'quiz' and m.course_id::text = any (v_courses)
       and not exists (
         select 1 from quiz_attempts q
          where q.user_id = new.user_id and q.lesson_id = l.id::text and q.passed)
  ) then
    raise exception 'quiz_required';
  end if;
  return new;
end $$;
revoke all on function public.trg_certificate_requires_quizzes() from public, anon, authenticated;

create or replace trigger certificate_requires_quizzes
  before insert on public.certificates
  for each row execute function public.trg_certificate_requires_quizzes();

-- 4) Un profil créé par l'utilisateur lui-même est forcément un élève actif.
alter policy "Users can insert own record or via trigger" on public.users
  with check ((auth.uid() = id and role = 'eleve'::user_role and status = 'active') or is_admin());

-- 5) Les tests visibles d'un exercice ne se lisent que si le cours est publié.
alter policy "Read non-hidden tests or admin" on public.exercise_tests using (
  is_admin() or (
    is_hidden = false and exists (
      select 1 from exercises e
        join lessons l on l.id = e.lesson_id
        join modules m on m.id = l.module_id
        join courses c on c.id = m.course_id
       where e.id = exercise_tests.exercise_id and c.status = 'published'::course_status)
  )
);

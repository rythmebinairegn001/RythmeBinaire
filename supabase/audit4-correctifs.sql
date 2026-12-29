-- Audit n°4 (29/12/2026)
-- DEJA APPLIQUE en ligne. Copie pour mémoire : ne pas relancer.

-- 1. Créneaux : un professeur ne choisit que l'heure, la durée et le lien. La réservation passe par les fonctions du serveur.
revoke insert, update on public.tutoring_slots from anon, authenticated;
grant insert (teacher_id, starts_at, duration_min, meeting_url) on public.tutoring_slots to authenticated;
grant update (starts_at, duration_min, meeting_url, status) on public.tutoring_slots to authenticated;
alter policy "Teacher manages own slots" on public.tutoring_slots
  using (((teacher_id = auth.uid()) and is_teacher()) or is_admin());

-- 2. Un professeur retiré perd aussitôt l'accès à ses classes (toutes les autres règles passent par cette table).
alter policy "Teacher manages own classes" on public.classes
  using (((teacher_id = auth.uid()) and is_teacher()) or is_admin());

create or replace function public.chat_role(p_class uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when (public.is_teacher() or public.is_admin()) and exists (select 1 from public.classes c where c.id = p_class and c.teacher_id = auth.uid()) then 'teacher'
    when exists (select 1 from public.class_members m where m.class_id = p_class and m.student_id = auth.uid()) then 'student'
    else null
  end
$$;

create or replace function public.class_roster(p_class uuid)
returns table(student_id uuid, full_name text, email text, is_child boolean, joined_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_admin() or (public.is_teacher() and exists (select 1 from public.classes c where c.id = p_class and c.teacher_id = auth.uid()))) then
    raise exception 'not_teacher';
  end if;
  return query
  select m.student_id, u.full_name,
         case when public.is_supervised_child(m.student_id) then null else u.email end,
         public.is_supervised_child(m.student_id), m.joined_at
  from public.class_members m join public.users u on u.id = m.student_id
  where m.class_id = p_class
  order by m.joined_at;
end $$;

-- 3. Leçons terminées : une leçon qui n'existe pas dans le cours est ignorée (sans bloquer les autres).
create or replace function public.trg_lesson_progress_valid() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not exists (
    select 1 from public.lessons l join public.modules m on m.id = l.module_id
    where l.id::text = new.lesson_id and m.course_id::text = new.course_id) then
    return null;
  end if;
  new.completed_at := least(coalesce(new.completed_at, now()), now());
  return new;
end $$;
revoke execute on function public.trg_lesson_progress_valid() from public, anon, authenticated;
drop trigger if exists lesson_progress_valid on public.lesson_progress;
create trigger lesson_progress_valid before insert on public.lesson_progress
  for each row execute function public.trg_lesson_progress_valid();

-- 4. Certificat : chaque atelier IA doit aussi avoir été réussi (comme les quiz).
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
    where m.course_id::text = any (v_courses)
      and ((e.type = 'quiz' and not exists (
              select 1 from quiz_attempts q
              where q.user_id = new.user_id and q.lesson_id = l.id::text and q.passed))
        or (e.type = 'prompt' and not exists (
              select 1 from prompt_attempts p
              where p.user_id = new.user_id and p.exercise_id::text = e.id::text and p.passed)))
  ) then
    raise exception 'quiz_required';
  end if;
  return new;
end $$;

-- 5. Un visiteur sans compte n'a aucune raison d'écrire dans les tables.
revoke insert, update, delete on all tables in schema public from anon;

-- 6. Code envoyé par les élèves : taille limitée.
alter table public.exercise_submissions drop constraint if exists exercise_submissions_code_len;
alter table public.exercise_submissions add constraint exercise_submissions_code_len check (char_length(code_submitted) <= 20000);

-- 7. Statistiques de visite : plafond global (un robot ne peut plus remplir la base).
create or replace function public.trg_analytics_cap() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from (select 1 from public.analytics_events where created_at > now() - interval '1 hour' limit 5000) t) >= 5000 then
    return null;
  end if;
  return new;
end $$;
revoke execute on function public.trg_analytics_cap() from public, anon, authenticated;
drop trigger if exists analytics_cap on public.analytics_events;
create trigger analytics_cap before insert on public.analytics_events for each row execute function public.trg_analytics_cap();

-- 8. Annulation d'un créneau par le professeur : il peut vider la réservation, jamais en créer une.
grant update (booked_by) on public.tutoring_slots to authenticated;
create or replace function public.trg_slot_protect() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' and new.booked_by is not null and new.booked_by is distinct from old.booked_by then
    raise exception 'not_allowed';
  end if;
  return new;
end $$;
revoke execute on function public.trg_slot_protect() from public, anon, authenticated;
drop trigger if exists slot_protect on public.tutoring_slots;
create trigger slot_protect before update on public.tutoring_slots for each row execute function public.trg_slot_protect();

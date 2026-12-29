-- PROJETS DES ÉLÈVES : fil d'actualité public.
-- ATTENTION : depuis la migration projets_publication_directe (29/12/2026, décision d'Amadou), les projets sont publiés DIRECTEMENT.
-- Différences avec le texte ci-dessous : colonne « reviewed », description jusqu'à 1000 caractères, project_submit crée en 'approved',
-- une modification reste publiée (sauf après retrait), project_report remet un projet en 'pending' au 3e signalement,
-- project_admin_list('pending') = retirés ou signalés, project_admin_action('approve') met reviewed = true.
-- Déjà exécuté en ligne le 29/12/2026 (migration projets_eleves). Copie de référence : ne pas relancer.
-- Règles : pas de compte enfant, validation avant publication, tout passe par des fonctions (aucun accès direct aux tables).

create table public.student_projects (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 5 and 80),
  description text not null check (length(trim(description)) between 20 and 600),
  kind text not null check (kind in ('site','affiche','document','code','autre')),
  link text check (link is null or length(link) <= 300),
  lang text not null default 'fr' check (lang in ('fr','en')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','hidden')),
  admin_note text check (admin_note is null or length(admin_note) <= 300),
  image_rev uuid,
  created_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  published_at timestamptz
);
create index student_projects_public_idx on public.student_projects (published_at desc) where status = 'approved';
create index student_projects_status_idx on public.student_projects (status, submitted_at);
create index student_projects_author_idx on public.student_projects (author_id);

create table public.student_project_images (
  project_id uuid primary key references public.student_projects(id) on delete cascade,
  data text not null check (length(data) <= 200000 and data ~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/]+=*$')
);

create table public.student_project_bravos (
  project_id uuid not null references public.student_projects(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index student_project_bravos_user_idx on public.student_project_bravos (user_id);

create table public.student_project_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.student_projects(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  body text not null check (length(trim(body)) between 2 and 500),
  status text not null default 'visible' check (status in ('visible','hidden','deleted')),
  reviewed boolean not null default false,
  created_at timestamptz not null default now()
);
create index student_project_comments_project_idx on public.student_project_comments (project_id, created_at);
create index student_project_comments_author_idx on public.student_project_comments (author_id, created_at);

create table public.student_project_reports (
  project_id uuid not null references public.student_projects(id) on delete cascade,
  comment_id uuid references public.student_project_comments(id) on delete cascade,
  reporter_id uuid not null references public.users(id) on delete cascade,
  reason text check (reason is null or length(reason) <= 300),
  created_at timestamptz not null default now()
);
create unique index student_project_reports_uniq on public.student_project_reports (project_id, coalesce(comment_id, '00000000-0000-0000-0000-000000000000'::uuid), reporter_id);
create index student_project_reports_comment_idx on public.student_project_reports (comment_id);
create index student_project_reports_reporter_idx on public.student_project_reports (reporter_id);

alter table public.student_projects enable row level security;
alter table public.student_project_images enable row level security;
alter table public.student_project_bravos enable row level security;
alter table public.student_project_comments enable row level security;
alter table public.student_project_reports enable row level security;
revoke all on public.student_projects, public.student_project_images, public.student_project_bravos, public.student_project_comments, public.student_project_reports from anon, authenticated;

-- ---------- Lecture (visiteurs compris) ----------
create function public.project_can_see(p_id uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from student_projects p where p.id = p_id
    and (p.status = 'approved' or p.author_id = auth.uid() or coalesce(is_admin(), false)));
$$;

-- Fil d'actualité (version du 29/12, migration projets_fil_actualite) : dit aussi si la personne connectée aime déjà le projet.
create function public.project_list(p_kind text default null, p_limit integer default 12, p_offset integer default 0)
returns table(id uuid, title text, excerpt text, kind text, link text, lang text, image_rev uuid, author_name text, author_is_teacher boolean, published_at timestamptz, bravos bigint, comments bigint, bravoed boolean, mine boolean)
language sql stable security definer set search_path to 'public' as $$
  select p.id, p.title, left(p.description, 300), p.kind, p.link, p.lang, p.image_rev, forum_display_name(p.author_id), forum_is_teacher(p.author_id), p.published_at,
    (select count(*) from student_project_bravos b where b.project_id = p.id),
    (select count(*) from student_project_comments c where c.project_id = p.id and c.status = 'visible'),
    exists (select 1 from student_project_bravos b where b.project_id = p.id and b.user_id = auth.uid()),
    coalesce(p.author_id = auth.uid(), false)
  from student_projects p
  where p.status = 'approved' and (p_kind is null or p.kind = p_kind)
  order by p.published_at desc, p.id
  limit greatest(1, least(coalesce(p_limit, 12), 30)) offset greatest(0, coalesce(p_offset, 0));
$$;

create function public.project_get(p_id uuid)
returns table(id uuid, title text, description text, kind text, link text, lang text, status text, admin_note text, image_rev uuid, author_name text, published_at timestamptz, bravos bigint, bravoed boolean, mine boolean)
language sql stable security definer set search_path to 'public' as $$
  select p.id, p.title, p.description, p.kind, p.link, p.lang, p.status,
    case when p.author_id = auth.uid() then p.admin_note end,
    p.image_rev, forum_display_name(p.author_id), p.published_at,
    (select count(*) from student_project_bravos b where b.project_id = p.id),
    exists (select 1 from student_project_bravos b where b.project_id = p.id and b.user_id = auth.uid()),
    coalesce(p.author_id = auth.uid(), false)
  from student_projects p where p.id = p_id and project_can_see(p_id);
$$;

create function public.project_image(p_id uuid) returns text
language sql stable security definer set search_path to 'public' as $$
  select i.data from student_project_images i where i.project_id = p_id and project_can_see(p_id);
$$;

create function public.project_comments(p_id uuid)
returns table(id uuid, body text, author_name text, author_is_teacher boolean, created_at timestamptz, can_delete boolean, mine boolean)
language sql stable security definer set search_path to 'public' as $$
  select c.id, c.body, forum_display_name(c.author_id), forum_is_teacher(c.author_id), c.created_at,
    coalesce(c.author_id = auth.uid() or p.author_id = auth.uid(), false), coalesce(c.author_id = auth.uid(), false)
  from student_project_comments c join student_projects p on p.id = c.project_id
  where c.project_id = p_id and c.status = 'visible' and p.status = 'approved'
  order by c.created_at limit 100;
$$;

create function public.project_mine()
returns table(id uuid, title text, description text, kind text, link text, lang text, status text, admin_note text, image_rev uuid, bravos bigint, submitted_at timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select p.id, p.title, p.description, p.kind, p.link, p.lang, p.status, p.admin_note, p.image_rev,
    (select count(*) from student_project_bravos b where b.project_id = p.id), p.submitted_at
  from student_projects p where p.author_id = auth.uid() order by p.created_at desc;
$$;

-- ---------- Écriture (compte connecté, jamais un compte enfant ni un compte réduit au silence) ----------
-- p_image : null = inchangée, '' = retirée, sinon data:image/... Toute modification repasse en validation.
create function public.project_submit(p_id uuid, p_title text, p_description text, p_kind text, p_link text, p_image text, p_lang text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid := p_id; v_link text := nullif(trim(coalesce(p_link, '')), ''); v_old student_projects%rowtype;
begin
  perform forum_assert_member(true);
  perform pg_advisory_xact_lock(hashtext('project_submit:' || auth.uid()::text));
  if length(trim(coalesce(p_title, ''))) < 5 or length(trim(coalesce(p_description, ''))) < 20 then raise exception 'empty'; end if;
  if length(trim(p_title)) > 80 or length(trim(p_description)) > 600 then raise exception 'too_long'; end if;
  perform forum_check_text(p_title); perform forum_check_text(p_description);
  if p_kind is null or p_kind not in ('site','affiche','document','code','autre') then raise exception 'bad_kind'; end if;
  if v_link is not null and (length(v_link) > 300 or v_link !~* '^https://([a-z0-9-]+\.)+[a-z]{2,}([/?#][^\s<>"]*)?$') then raise exception 'bad_url'; end if;
  if coalesce(p_image, '') <> '' and (length(p_image) > 200000 or p_image !~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/]+=*$') then raise exception 'bad_image'; end if;
  if (select count(*) from student_projects where author_id = auth.uid() and status = 'pending' and id is distinct from p_id) >= 3 then raise exception 'too_many_pending'; end if;
  if p_id is null then
    if v_link is null and coalesce(p_image, '') = '' then raise exception 'need_media'; end if;
    if (select count(*) from student_projects where author_id = auth.uid()) >= 30
       or (select count(*) from student_projects where author_id = auth.uid() and created_at > now() - interval '24 hours') >= 5 then raise exception 'rate_limited'; end if;
    insert into student_projects (author_id, title, description, kind, link, lang)
    values (auth.uid(), trim(p_title), trim(p_description), p_kind, v_link, case when p_lang = 'en' then 'en' else 'fr' end) returning id into v_id;
  else
    select * into v_old from student_projects where id = p_id and author_id = auth.uid();
    if not found then raise exception 'not_found'; end if;
    if v_old.status = 'hidden' then raise exception 'not_allowed'; end if;
    if v_link is null and (p_image = '' or (p_image is null and v_old.image_rev is null)) then raise exception 'need_media'; end if;
    update student_projects set title = trim(p_title), description = trim(p_description), kind = p_kind, link = v_link,
      status = 'pending', admin_note = null, submitted_at = now() where id = p_id;
  end if;
  if p_image = '' then
    delete from student_project_images where project_id = v_id;
    update student_projects set image_rev = null where id = v_id;
  elsif p_image is not null then
    insert into student_project_images (project_id, data) values (v_id, p_image) on conflict (project_id) do update set data = excluded.data;
    update student_projects set image_rev = gen_random_uuid() where id = v_id;
  end if;
  return v_id;
end $$;

create function public.project_remove(p_id uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from student_projects where id = p_id and author_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.project_bravo(p_id uuid, p_on boolean) returns bigint
language plpgsql security definer set search_path to 'public' as $$
begin
  perform forum_assert_member(true);
  if not exists (select 1 from student_projects where id = p_id and status = 'approved') then raise exception 'not_found'; end if;
  if exists (select 1 from student_projects where id = p_id and author_id = auth.uid()) then raise exception 'own_project'; end if;
  if coalesce(p_on, true) then insert into student_project_bravos (project_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
  else delete from student_project_bravos where project_id = p_id and user_id = auth.uid(); end if;
  return (select count(*) from student_project_bravos where project_id = p_id);
end $$;

create function public.project_comment(p_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path to 'public' as $$
declare v_p student_projects%rowtype; v_id uuid;
begin
  perform forum_assert_member(true);
  perform forum_check_text(p_body);
  if length(trim(p_body)) > 500 then raise exception 'too_long'; end if;
  select * into v_p from student_projects where id = p_id and status = 'approved';
  if not found then raise exception 'not_found'; end if;
  perform pg_advisory_xact_lock(hashtext('project_comment:' || auth.uid()::text));
  if (select count(*) from student_project_comments where author_id = auth.uid() and created_at > now() - interval '24 hours') >= 30 then raise exception 'rate_limited'; end if;
  insert into student_project_comments (project_id, author_id, body) values (p_id, auth.uid(), trim(p_body)) returning id into v_id;
  -- Une seule notification par projet et par 24 h : pas d'avalanche
  if v_p.author_id <> auth.uid() and not exists (select 1 from notifications where user_id = v_p.author_id and kind = 'project_comment' and created_at > now() - interval '24 hours' and body like '%' || left(v_p.title, 60) || '%') then
    perform notify_user(v_p.author_id, 'project_comment', 'Nouveau commentaire sur ton projet', 'New comment on your project',
      'Quelqu''un a commenté « ' || left(v_p.title, 60) || ' ».', 'Someone commented on “' || left(v_p.title, 60) || '”.');
  end if;
  return v_id;
end $$;

-- L'auteur du commentaire ou l'auteur du projet peut le retirer (la ligne reste, sans texte, pour compter la limite du jour).
create function public.project_comment_remove(p_comment uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  update student_project_comments c set status = 'deleted', body = '--'
   where c.id = p_comment and c.status = 'visible'
     and (c.author_id = auth.uid() or exists (select 1 from student_projects p where p.id = c.project_id and p.author_id = auth.uid()));
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.project_report(p_id uuid, p_comment uuid default null, p_reason text default null) returns text
language plpgsql security definer set search_path to 'public' as $$
declare v_author uuid;
begin
  perform forum_assert_member(false);
  if p_comment is null then select author_id into v_author from student_projects where id = p_id and status = 'approved';
  else select c.author_id into v_author from student_project_comments c join student_projects p on p.id = c.project_id
        where c.id = p_comment and c.project_id = p_id and c.status = 'visible' and p.status = 'approved'; end if;
  if v_author is null then return 'not_found'; end if;
  if v_author = auth.uid() then return 'own_post'; end if;
  insert into student_project_reports (project_id, comment_id, reporter_id, reason)
  values (p_id, p_comment, auth.uid(), nullif(left(trim(coalesce(p_reason, '')), 300), '')) on conflict do nothing;
  if not found then return 'already'; end if;
  if p_comment is not null and (select count(*) from student_project_reports where comment_id = p_comment) >= 3 then
    update student_project_comments set status = 'hidden' where id = p_comment and not reviewed;
  end if;
  return 'ok';
end $$;

-- ---------- Administration ----------
create function public.project_admin_list(p_filter text default 'pending')
returns table(id uuid, title text, description text, kind text, link text, status text, admin_note text, image_rev uuid, author_id uuid, author_name text, author_email text, author_muted boolean, reports bigint, reasons text, submitted_at timestamptz)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'not_allowed'; end if;
  return query select p.id, p.title, p.description, p.kind, p.link, p.status, p.admin_note, p.image_rev, p.author_id,
    coalesce(nullif(trim(u.full_name), ''), u.email), u.email, exists (select 1 from forum_mutes m where m.user_id = p.author_id),
    (select count(*) from student_project_reports r where r.project_id = p.id and r.comment_id is null),
    (select string_agg(r.reason, ' | ') from student_project_reports r where r.project_id = p.id and r.comment_id is null), p.submitted_at
  from student_projects p join users u on u.id = p.author_id
  where case p_filter when 'pending' then p.status = 'pending'
    when 'flagged' then exists (select 1 from student_project_reports r where r.project_id = p.id and r.comment_id is null)
    else true end
  order by case when p_filter = 'pending' then p.submitted_at end asc, p.submitted_at desc limit 100;
end $$;

create function public.project_admin_comments(p_flagged boolean default true)
returns table(id uuid, project_title text, body text, status text, author_id uuid, author_name text, author_email text, author_muted boolean, reports bigint, reasons text, created_at timestamptz)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'not_allowed'; end if;
  return query select c.id, p.title, c.body, c.status, c.author_id, coalesce(nullif(trim(u.full_name), ''), u.email), u.email,
    exists (select 1 from forum_mutes m where m.user_id = c.author_id),
    (select count(*) from student_project_reports r where r.comment_id = c.id),
    (select string_agg(r.reason, ' | ') from student_project_reports r where r.comment_id = c.id), c.created_at
  from student_project_comments c join student_projects p on p.id = c.project_id join users u on u.id = c.author_id
  where c.status <> 'deleted' and (not coalesce(p_flagged, true) or c.status = 'hidden' or exists (select 1 from student_project_reports r where r.comment_id = c.id))
  order by c.created_at desc limit 100;
end $$;

create function public.project_admin_action(p_id uuid, p_action text, p_note text default null) returns text
language plpgsql security definer set search_path to 'public' as $$
declare v_p student_projects%rowtype; v_note text := nullif(left(trim(coalesce(p_note, '')), 300), '');
begin
  if not coalesce(is_admin(), false) then raise exception 'not_allowed'; end if;
  select * into v_p from student_projects where id = p_id for update;
  if not found then return 'not_found'; end if;
  if p_action = 'approve' then
    update student_projects set status = 'approved', admin_note = null, published_at = coalesce(published_at, now()) where id = p_id;
    delete from student_project_reports where project_id = p_id and comment_id is null;
    if v_p.status <> 'approved' then
      perform notify_user(v_p.author_id, 'project_approved', 'Ton projet est publié', 'Your project is published',
        '« ' || left(v_p.title, 60) || ' » est visible par tous. Partage-le !', '“' || left(v_p.title, 60) || '” is now public. Share it!');
    end if;
  elsif p_action = 'reject' then
    update student_projects set status = 'rejected', admin_note = v_note where id = p_id;
    perform notify_user(v_p.author_id, 'project_rejected', 'Ton projet est à revoir', 'Your project needs changes',
      '« ' || left(v_p.title, 60) || ' » : ' || coalesce(v_note, 'corrige-le puis renvoie-le.'), '“' || left(v_p.title, 60) || '”: ' || coalesce(v_note, 'fix it and send it again.'));
  elsif p_action = 'hide' then update student_projects set status = 'hidden', admin_note = v_note where id = p_id;
  elsif p_action = 'delete' then delete from student_projects where id = p_id;
  else return 'bad_action'; end if;
  return 'ok';
end $$;

create function public.project_admin_comment(p_comment uuid, p_action text) returns text
language plpgsql security definer set search_path to 'public' as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'not_allowed'; end if;
  if p_action = 'hide' then update student_project_comments set status = 'hidden', reviewed = true where id = p_comment and status <> 'deleted';
  elsif p_action = 'restore' then
    update student_project_comments set status = 'visible', reviewed = true where id = p_comment and status <> 'deleted';
    delete from student_project_reports where comment_id = p_comment;
  elsif p_action = 'delete' then delete from student_project_comments where id = p_comment;
  else return 'bad_action'; end if;
  return 'ok';
end $$;

-- Droits d'exécution : visiteurs = lecture seule des projets publiés
revoke execute on function public.project_can_see(uuid), public.project_list(text,integer,integer), public.project_get(uuid), public.project_image(uuid), public.project_comments(uuid),
  public.project_mine(), public.project_submit(uuid,text,text,text,text,text,text), public.project_remove(uuid), public.project_bravo(uuid,boolean), public.project_comment(uuid,text),
  public.project_comment_remove(uuid), public.project_report(uuid,uuid,text), public.project_admin_list(text), public.project_admin_comments(boolean),
  public.project_admin_action(uuid,text,text), public.project_admin_comment(uuid,text) from public, anon, authenticated;
grant execute on function public.project_list(text,integer,integer), public.project_get(uuid), public.project_image(uuid), public.project_comments(uuid) to anon, authenticated;
grant execute on function public.project_mine(), public.project_submit(uuid,text,text,text,text,text,text), public.project_remove(uuid), public.project_bravo(uuid,boolean), public.project_comment(uuid,text),
  public.project_comment_remove(uuid), public.project_report(uuid,uuid,text), public.project_admin_list(text), public.project_admin_comments(boolean),
  public.project_admin_action(uuid,text,text), public.project_admin_comment(uuid,text) to authenticated;

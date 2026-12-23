-- G-Riel V2 : socle admin (nouveau projet Supabase). Droits explicites + RLS partout.
create table public.admin_users(
  user_id uuid primary key references auth.users on delete cascade,
  role text not null check(role in('owner','editor','viewer')),
  active boolean not null default true,
  created_at timestamptz not null default now());
create table public.feedback_categories(
  id smallint generated always as identity primary key,
  code text not null unique, label_fr text not null, label_en text not null,
  active boolean not null default true, position smallint not null default 0);
create table public.feedback(
  id uuid primary key default gen_random_uuid(),
  source text not null check(source in('general','page','lab')),
  category_id smallint not null references public.feedback_categories on delete restrict,
  locale text not null check(locale in('fr','en')),
  page_path text check(page_path ~ '^/[^?#]*$' and length(page_path)<=300),
  page_title text check(length(page_title)<=200),
  page_type text check(length(page_type)<=40),
  message text not null check(length(btrim(message)) between 3 and 4000),
  author_name text check(length(author_name)<=80),
  author_email text check(length(author_email)<=254 and author_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status text not null default 'new' check(status in('new','in_progress','done','archived')),
  reply_draft text check(length(reply_draft)<=4000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check(source='general' or page_path is not null));
create index on public.feedback(status,created_at desc);
create index on public.feedback(source,created_at desc);
create index on public.feedback(category_id);
create index on public.feedback(locale);
create index on public.feedback(page_path);
create index on public.feedback using gin(to_tsvector('simple',message));
create table public.feedback_notes(
  id bigint generated always as identity primary key,
  feedback_id uuid not null references public.feedback on delete cascade,
  author_id uuid references auth.users on delete set null default auth.uid(),
  body text not null check(length(body) between 1 and 4000),
  created_at timestamptz not null default now());
create index on public.feedback_notes(feedback_id);
create table public.audit_log(
  id bigint generated always as identity primary key,
  actor_id uuid, action text not null, entity text not null, entity_id text,
  changes jsonb, created_at timestamptz not null default now());
create index on public.audit_log(entity,entity_id);
create index on public.audit_log(created_at desc);
create table public.app_settings(
  key text primary key, value jsonb not null,
  updated_by uuid default auth.uid(), updated_at timestamptz not null default now());
create table public.ai_requests(
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  provider text not null, model text not null, ok boolean not null,
  error_code text, latency_ms int check(latency_ms>=0), input_tokens int, output_tokens int);
create index on public.ai_requests(created_at desc);
create table public.rate_limits(
  key_hash text, window_start timestamptz, count int not null default 1,
  primary key(key_hash,window_start));

-- Rôle effectif : compte actif ET second facteur validé (aal2).
create function public.app_role() returns text language sql stable security definer set search_path='' as $$
  select role from public.admin_users
  where user_id=auth.uid() and active and auth.jwt()->>'aal'='aal2' $$;

create function public.audit() returns trigger language plpgsql security definer set search_path='' as $$
declare r jsonb := to_jsonb(case when tg_op='DELETE' then old else new end); c jsonb;
begin
  c := case tg_table_name
    when 'feedback' then jsonb_build_object('status',r->'status','category_id',r->'category_id')
    when 'admin_users' then jsonb_build_object('role',r->'role','active',r->'active')
    else null end;
  insert into public.audit_log(actor_id,action,entity,entity_id,changes)
  values(auth.uid(),lower(tg_op),tg_table_name,coalesce(r->>'id',r->>'user_id',r->>'key'),c);
  return null;
end $$;
create trigger a after update or delete on public.feedback for each row execute function public.audit();
create trigger a after insert on public.feedback_notes for each row execute function public.audit();
create trigger a after insert or update or delete on public.app_settings for each row execute function public.audit();
create trigger a after insert or update or delete on public.admin_users for each row execute function public.audit();
create trigger a after insert or update or delete on public.feedback_categories for each row execute function public.audit();

create function public.touch() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
create trigger t before update on public.feedback for each row execute function public.touch();
create function public.keep_owner() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.admin_users where role='owner' and active) then
    raise exception 'last_owner'; end if;
  return null;
end $$;
create trigger k after update or delete on public.admin_users for each statement execute function public.keep_owner();

create function public.submit_feedback(p jsonb, p_key text) returns uuid
language plpgsql security definer set search_path='' as $$
declare n int; cat smallint; new_id uuid;
  w timestamptz := to_timestamp(floor(extract(epoch from now())/600)*600);
begin
  insert into public.rate_limits as r(key_hash,window_start) values(p_key,w)
  on conflict(key_hash,window_start) do update set count=r.count+1 returning count into n;
  if n>5 then raise exception 'rate_limited'; end if;
  select id into cat from public.feedback_categories where code=p->>'category' and active;
  if cat is null then raise exception 'invalid_category'; end if;
  insert into public.feedback(source,category_id,locale,page_path,page_title,page_type,message,author_name,author_email)
  values(p->>'source',cat,p->>'locale',p->>'page_path',p->>'page_title',p->>'page_type',p->>'message',
    nullif(p->>'name',''),nullif(p->>'email','')) returning id into new_id;
  return new_id;
end $$;

create function public.purge_expired() returns void language sql security definer set search_path='' as $$
  delete from public.rate_limits where window_start<now()-interval '24 hours';
  update public.feedback set author_name=null,author_email=null
    where created_at<now()-interval '12 months' and (author_name is not null or author_email is not null);
  delete from public.feedback where created_at<now()-interval '24 months';
  delete from public.ai_requests where created_at<now()-interval '90 days';
  delete from public.audit_log where created_at<now()-interval '12 months';
$$;

do $$ declare t text; begin
  foreach t in array array['admin_users','feedback_categories','feedback','feedback_notes','audit_log','app_settings','ai_requests','rate_limits'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant all on public.%I to service_role',t);
  end loop;
end $$;
revoke execute on function public.submit_feedback(jsonb,text),public.purge_expired(),public.app_role() from public,anon,authenticated;
grant execute on function public.submit_feedback(jsonb,text),public.purge_expired() to service_role;
grant execute on function public.app_role() to authenticated;
grant select on public.feedback,public.feedback_notes,public.feedback_categories,public.audit_log,public.ai_requests to authenticated;
grant update(status,reply_draft,category_id) on public.feedback to authenticated;
grant insert(feedback_id,body) on public.feedback_notes to authenticated;
grant select,insert,update,delete on public.admin_users,public.app_settings to authenticated;
grant insert,update on public.feedback_categories to authenticated;

create policy r on public.feedback for select to authenticated using(public.app_role() is not null);
create policy u on public.feedback for update to authenticated using(public.app_role() in('owner','editor')) with check(public.app_role() in('owner','editor'));
create policy r on public.feedback_notes for select to authenticated using(public.app_role() is not null);
create policy i on public.feedback_notes for insert to authenticated with check(public.app_role() in('owner','editor') and author_id=auth.uid());
create policy r on public.feedback_categories for select to authenticated using(public.app_role() is not null);
create policy w on public.feedback_categories for all to authenticated using(public.app_role()='owner') with check(public.app_role()='owner');
create policy r on public.audit_log for select to authenticated using(public.app_role()='owner');
create policy r on public.ai_requests for select to authenticated using(public.app_role() is not null);
create policy self on public.admin_users for select to authenticated using(user_id=auth.uid());
create policy w on public.admin_users for all to authenticated using(public.app_role()='owner') with check(public.app_role()='owner');
create policy r on public.app_settings for select to authenticated using(public.app_role() is not null);
create policy w on public.app_settings for all to authenticated using(public.app_role()='owner') with check(public.app_role()='owner');

insert into public.feedback_categories(code,label_fr,label_en,position) values
 ('suggestion','Suggestion d’amélioration','Improvement suggestion',1),
 ('error','Signalement d’erreur','Error report',2),
 ('question','Question','Question',3),
 ('impression','Impression générale','General impression',4),
 ('praise','Compliment ou appréciation','Praise',5),
 ('other','Autre','Other',6);
-- Premier propriétaire (après création du compte dans Auth) :
--   insert into public.admin_users(user_id,role) values('<uuid>','owner');
-- Purge quotidienne (extension pg_cron) :
--   select cron.schedule('purge','0 3 * * *','select public.purge_expired()');

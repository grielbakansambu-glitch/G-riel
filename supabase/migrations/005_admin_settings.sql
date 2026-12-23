alter table public.admin_users add column label text check(length(label)<=80), add column sessions_revoked_at timestamptz;
-- Une session ouverte avant la révocation perd tout accès, même renouvelée.
create or replace function public.app_role() returns text language sql stable security definer set search_path='' as $$
  select role from public.admin_users u where user_id=auth.uid() and active and auth.jwt()->>'aal'='aal2'
  and (u.sessions_revoked_at is null or (select to_timestamp(min((m->>'timestamp')::bigint)) from jsonb_array_elements(auth.jwt()->'amr') m) > u.sessions_revoked_at) $$;
-- Journal en ajout seul pour toute l'API, y compris la clé secrète.
revoke update,delete,truncate on public.audit_log from service_role;
create function public.no_update() returns trigger language plpgsql as $$ begin raise exception 'audit_readonly'; end $$;
create trigger ro before update on public.audit_log for each row execute function public.no_update();
insert into public.app_settings(key,value) values('general','{"feedback_enabled":true,"contact_months":12,"feedback_months":24,"ai_days":90,"audit_months":12}') on conflict(key) do nothing;
create function public.check_open() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if (select value->>'feedback_enabled' from public.app_settings where key='general')='false' then raise exception 'feedback_closed'; end if;
  return new;
end $$;
create trigger open before insert on public.feedback for each row execute function public.check_open();
create or replace function public.purge_expired() returns void language plpgsql security definer set search_path='' as $$
declare s jsonb := (select value from public.app_settings where key='general');
begin
  delete from public.rate_limits where window_start<now()-interval '24 hours';
  update public.feedback set author_name=null,author_email=null where created_at<now()-make_interval(months=>(s->>'contact_months')::int) and (author_name is not null or author_email is not null);
  delete from public.feedback where created_at<now()-make_interval(months=>(s->>'feedback_months')::int);
  delete from public.ai_requests where created_at<now()-make_interval(days=>(s->>'ai_days')::int);
  delete from public.audit_log where created_at<now()-make_interval(months=>(s->>'audit_months')::int);
end $$;

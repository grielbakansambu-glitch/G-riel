create function public.hit_limit(p_key text, p_max int) returns boolean
language sql security definer set search_path='' as $$
  insert into public.rate_limits as r(key_hash,window_start)
  values(p_key,to_timestamp(floor(extract(epoch from now())/600)*600))
  on conflict(key_hash,window_start) do update set count=r.count+1
  returning count<=p_max $$;
revoke execute on function public.hit_limit(text,int) from public,anon,authenticated;
grant execute on function public.hit_limit(text,int) to service_role;

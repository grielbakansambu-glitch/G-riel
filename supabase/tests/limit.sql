reset role; set role service_role;
do $$begin for i in 1..8 loop assert public.hit_limit('k',8); end loop; assert not public.hit_limit('k',8); end$$;
reset role; set role authenticated;
do $$begin perform public.hit_limit('k',8); raise 'ouvert'; exception when insufficient_privilege then null; end$$;
\echo LIMIT OK

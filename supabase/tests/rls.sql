\set ON_ERROR_STOP 1
insert into auth.users values('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into admin_users(user_id,role) values('00000000-0000-0000-0000-000000000001','owner'),('00000000-0000-0000-0000-000000000002','viewer');
create function pg_temp.denied(q text) returns void language plpgsql as $$
begin execute q; raise 'AURAIT DU ECHOUER: %',q; exception when insufficient_privilege then null; end $$;
set role service_role; select submit_feedback('{"source":"general","category":"question","locale":"fr","message":"Salut"}','h') from generate_series(1,5);
do $$begin perform submit_feedback('{"source":"general","category":"question","locale":"fr","message":"Salut"}','h'); raise 'pas de limite';
exception when others then if sqlerrm<>'rate_limited' then raise; end if; end$$;
reset role; set role anon;
select pg_temp.denied('select * from feedback');
select pg_temp.denied($q$select submit_feedback('{}','x')$q$);
reset role; set role authenticated;
set app.jwt='{"sub":"00000000-0000-0000-0000-000000000002","aal":"aal2"}';
do $$declare n int; begin update feedback set status='done'; get diagnostics n=row_count; assert n=0,'viewer modifie'; assert (select count(*) from feedback)=5; end$$;
set app.jwt='{"sub":"00000000-0000-0000-0000-000000000001","aal":"aal1"}';
do $$begin assert (select count(*) from feedback)=0,'lecture sans 2FA'; end$$;
set app.jwt='{"sub":"00000000-0000-0000-0000-000000000001","aal":"aal2"}';
update feedback set status='done';
select pg_temp.denied($q$update feedback set message='x'$q$);
do $$begin assert (select count(*) from audit_log where entity='feedback')=5;
begin delete from admin_users where role='owner'; raise 'x'; exception when others then assert sqlerrm='last_owner',sqlerrm; end; end$$;
\echo RLS OK

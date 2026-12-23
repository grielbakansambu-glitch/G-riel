create or replace function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
insert into auth.users values('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into admin_users(user_id,role) values('00000000-0000-0000-0000-000000000001','owner'),('00000000-0000-0000-0000-000000000002','viewer');
insert into feedback(source,category_id,locale,page_path,message,author_email,created_at)
 select case when i%3=0 then 'lab' else 'page' end,2,'fr','/fr/about/','Retour numéro '||i,'a@b.cd',now()-i*interval '1 hour' from generate_series(1,23) i;
insert into feedback(source,category_id,locale,message) values('general',4,'en','<img src=x onerror=alert(1)> aiguille');

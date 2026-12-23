alter table public.ai_requests add column request_id uuid, add column fallback boolean not null default false;
-- Configuration initiale, ensuite modifiable dans l'administration.
insert into public.app_settings(key,value) values('ai','{"primary":{"provider":"gemini","model":"gemini-3.8-flash","price_in":null,"price_out":null},"secondary":{"provider":"groq","model":"openai/gpt-oss-120b","price_in":null,"price_out":null,"enabled":true},"timeout_ms":20000,"daily_limit":200}')
on conflict(key) do nothing;

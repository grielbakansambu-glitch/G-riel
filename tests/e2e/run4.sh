B=$(ls -d /usr/lib/postgresql/*/bin|head -1)
su postgres -c "$B/pg_ctl -D /tmp/pg/d status >/dev/null || $B/pg_ctl -D /tmp/pg/d -o '-k /tmp/pg -c listen_addresses=' -l /tmp/pg/log -w start >/dev/null"
su postgres -c "/tmp/postgrest /tmp/pgrst.conf" >/tmp/pgrst.log 2>&1 &
node /tmp/gw4.mjs >/tmp/gw.log 2>&1 &
cd /home/claude/int; npx -y wrangler@4 pages dev dist --port 8796 --binding SUPABASE_URL=http://127.0.0.1:4999 --binding SUPABASE_SECRET_KEY=sb_secret_local --binding IP_HASH_SALT=sel --binding SUPABASE_PUBLISHABLE_KEY=sb_publishable_local >/tmp/w3.log 2>&1 &
sleep 25; timeout 150 python3 /tmp/e4.py 2>&1 | tail -25

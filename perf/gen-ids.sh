#!/usr/bin/env bash
# Writes perf/ids.json (order ids per seeded customer + published product ids) from the load dataset.
cd "$(dirname "$0")/.." && { [ -f .env.local ] && set -a && . ./.env.local && set +a; }
psql "$DATABASE_URL" -At -c "select json_build_object('orders', (select json_object_agg(email, ids) from (select u.email, (array_agg(o.id order by o.created_at desc))[1:20] ids from orders o join \"user\" u on u.id=o.user_id where u.id not like 'perf-u-%' group by u.email) t), 'products', (select json_agg(id) from (select id from products where id like 'perf-prod-%' and status='published' order by id limit 4000) p))" > perf/ids.json

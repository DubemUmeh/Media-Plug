-- Synthetic load dataset (test DB only). Idempotent: skips if already loaded.
DO $$ BEGIN IF EXISTS (SELECT 1 FROM products WHERE id='perf-prod-1') THEN RAISE NOTICE 'already loaded'; RETURN; END IF;

INSERT INTO products (id,title,platform,category_id,description,price_cents,stock_count,status,specs,created_at,updated_at)
SELECT 'perf-prod-'||g,
 (ARRAY['Instagram','TikTok','YouTube','X','Facebook','Telegram'])[1+g%6]||' '||(ARRAY['Fashion','Tech','Finance','Memes','Gaming','Travel'])[1+(g/6)%6]||' account '||g,
 (ARRAY['instagram','tiktok','youtube','x','facebook','telegram'])[1+g%6],
 (ARRAY['cat-lifestyle','cat-tech','cat-finance','cat-entertainment','cat-gaming','cat-travel'])[1+(g/6)%6],
 'Aged account with organic audience and original email access. Listing '||g||'. '||repeat('Verified engagement, monetization ready. ',6),
 500+(g*37)%90000, 3, CASE WHEN g%20=0 THEN 'draft' ELSE 'published' END,
 jsonb_build_object('niche','Niche '||(g%40),'country','United States','followers',(1000+g*13)::text,'accountAge','2019 (7 yrs)','originalEmail',true,'engagementRate','4.6%','monetizationReady',(g%2=0)),
 now()-(g||' minutes')::interval, now()
FROM generate_series(1,4000) g;

INSERT INTO inventory_accounts (id,product_id,handle,followers_count,account_age_year,country,oge_included,status,specs_summary,credentials_encrypted,added_at)
SELECT 'perf-inv-'||g,'perf-prod-'||(1+g%4000),'perf_handle_'||g,1000+g%90000,2015+g%10,'United States',true,
 CASE WHEN g%10<7 THEN 'available' WHEN g%10<9 THEN 'sold' ELSE 'reserved' END,
 'Summary '||g,(SELECT credentials_encrypted FROM inventory_accounts WHERE id NOT LIKE 'perf-inv-%' LIMIT 1),now()-(g||' seconds')::interval
FROM generate_series(1,16000) g;

INSERT INTO "user" (id,name,email,email_verified,created_at,updated_at)
SELECT 'perf-u-'||g,'Perf User '||g,'perfuser'||g||'@example.test',true,now()-(g||' hours')::interval,now() FROM generate_series(1,1500) g;
INSERT INTO profiles (user_id,verification_status,country) SELECT id,'verified','Ghana' FROM "user" WHERE id LIKE 'perf-u-%';
INSERT INTO wallets (id,user_id,available_cents) SELECT 'wal-'||id,id,100000 FROM "user" WHERE id LIKE 'perf-u-%';

CREATE TEMP TABLE real_users AS SELECT id, row_number() OVER (ORDER BY id)-1 AS rn FROM "user" WHERE id NOT LIKE 'perf-u-%';

INSERT INTO orders (id,reference,user_id,amount_cents,payment_status,order_status,delivery_status,created_at,delivered_at)
SELECT 'perf-ord-'||g,'MP-PERF-'||g,
 CASE WHEN g<=750 THEN (SELECT id FROM real_users WHERE rn=g%5) ELSE 'perf-u-'||(1+g%1500) END,
 500+(g*37)%90000,'paid',
 (ARRAY['processing','delivered','completed'])[1+g%3],
 CASE WHEN g%3=0 THEN 'pending_transfer' ELSE 'delivered' END,
 now()-(g||' minutes')::interval, CASE WHEN g%3<>0 THEN now() END
FROM generate_series(1,14000) g;

INSERT INTO order_items (id,order_id,product_id,product_title_snapshot,platform_snapshot,inventory_account_id,handle_snapshot,unit_price_cents_snapshot,quantity)
SELECT 'perf-oi-'||g,'perf-ord-'||g,'perf-prod-'||(1+g%4000),'Snapshot title '||g,'instagram','perf-inv-'||(1+g%16000),'perf_handle_'||(1+g%16000),500+(g*37)%90000,1 FROM generate_series(1,14000) g;

INSERT INTO order_status_history (id,order_id,title,description,order_status,created_at)
SELECT 'perf-osh-'||g||'-'||s,'perf-ord-'||g,'Step '||s,'Order step '||s||' recorded',NULL,now()-((g*3-s)||' minutes')::interval
FROM generate_series(1,14000) g, generate_series(1,3) s;

INSERT INTO wallet_transactions (id,reference,wallet_id,user_id,type,description,amount_cents,direction,status,provider,order_id,created_at)
SELECT 'perf-wtx-'||o.id||'-'||k,'WTX-'||o.id||'-'||k,w.id,o.user_id,
 CASE WHEN k=1 THEN 'wallet_deposit' ELSE 'account_purchase' END,'Perf txn',o.amount_cents,CASE WHEN k=1 THEN 'credit' ELSE 'debit' END,'successful',
 'Internal Wallet',CASE WHEN k=2 THEN o.id END,o.created_at
FROM orders o JOIN wallets w ON w.user_id=o.user_id, generate_series(1,2) k WHERE o.id LIKE 'perf-ord-%';

INSERT INTO notifications (id,audience,user_id,type,title,message,created_at,read_at)
SELECT 'perf-n-'||g,
 CASE WHEN g%4=0 THEN 'admin' WHEN g%4=1 THEN 'customer' WHEN g%4=2 THEN 'all' ELSE 'customer' END,
 CASE WHEN g%4=3 THEN (SELECT id FROM real_users WHERE rn=g%5) ELSE NULL END,
 'order','Notification '||g,'Something happened '||g,now()-(g||' minutes')::interval,CASE WHEN g%2=0 THEN now() END
FROM generate_series(1,20000) g;
END $$;
ANALYZE;

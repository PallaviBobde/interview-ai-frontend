-- Verification queries for email lifecycle system

-- 1) Ensure core tables exist
select to_regclass('public.email_logs') as email_logs_table;
select to_regclass('public.email_dispatch_queue') as email_dispatch_queue_table;

-- 2) Ensure idempotency uniqueness is active
select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename = 'email_logs'
  and indexdef ilike '%event_type%idempotency_key%';

-- 3) Detect duplicate idempotency keys (must return zero rows)
select event_type, idempotency_key, count(*) as cnt
from public.email_logs
group by event_type, idempotency_key
having count(*) > 1;

-- 4) Queue health
select event_type, status, count(*)
from public.email_dispatch_queue
group by event_type, status
order by event_type, status;

-- 5) Send summary
select event_type, status, count(*)
from public.email_logs
group by event_type, status
order by event_type, status;

-- 6) Most recent failed sends
select event_type, recipient_email, error_message, attempted_at
from public.email_logs
where status = 'failed'
order by attempted_at desc
limit 25;

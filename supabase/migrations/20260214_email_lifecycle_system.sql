-- Email lifecycle system migration
-- Adds: email logs, dispatch queue, idempotency indexes, and event triggers.
-- Safe to run multiple times.

create extension if not exists pgcrypto;

create or replace function public.set_row_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  idempotency_key text not null,
  recipient_user_id uuid,
  recipient_email text not null,
  status text not null check (status in ('queued', 'sent', 'failed', 'skipped')) default 'queued',
  template_version text not null,
  subject text,
  provider text not null default 'resend',
  provider_message_id text,
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  attempted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_type, idempotency_key)
);

create index if not exists email_logs_event_status_idx
  on public.email_logs(event_type, status, attempted_at desc);

create index if not exists email_logs_recipient_idx
  on public.email_logs(recipient_user_id, attempted_at desc);

drop trigger if exists trg_email_logs_updated_at on public.email_logs;
create trigger trg_email_logs_updated_at
before update on public.email_logs
for each row execute function public.set_row_updated_at();

create table if not exists public.email_dispatch_queue (
  id bigserial primary key,
  event_type text not null check (event_type in ('interview_completed', 'candidate_shortlisted', 'payment_success')),
  entity_table text not null,
  entity_id text not null,
  recipient_user_id uuid not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'processing', 'processed', 'failed')),
  locked_at timestamptz,
  processed_at timestamptz,
  last_error text,
  retry_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_type, entity_table, entity_id, recipient_user_id)
);

create index if not exists email_dispatch_queue_status_idx
  on public.email_dispatch_queue(event_type, status, created_at asc);

drop trigger if exists trg_email_dispatch_queue_updated_at on public.email_dispatch_queue;
create trigger trg_email_dispatch_queue_updated_at
before update on public.email_dispatch_queue
for each row execute function public.set_row_updated_at();

-- Add lifecycle scheduling fields when missing.
alter table if exists public.recruiter_profile
  add column if not exists trial_starts_at timestamptz,
  add column if not exists trial_ends_at timestamptz,
  add column if not exists onboarding_started_at timestamptz,
  add column if not exists onboarding_completed_at timestamptz;

update public.recruiter_profile
set
  trial_starts_at = coalesce(trial_starts_at, created_at, now()),
  trial_ends_at = coalesce(trial_ends_at, coalesce(created_at, now()) + interval '14 days'),
  onboarding_started_at = coalesce(onboarding_started_at, created_at, now())
where
  trial_starts_at is null
  or trial_ends_at is null
  or onboarding_started_at is null;

alter table if exists public.recruiter_profile
  alter column trial_starts_at set default now(),
  alter column trial_ends_at set default (now() + interval '14 days'),
  alter column onboarding_started_at set default now();

alter table if exists public.job_application
  add column if not exists shortlisted_at timestamptz;

update public.job_application
set shortlisted_at = coalesce(shortlisted_at, updated_at, applied_at, now())
where application_status = 'shortlisted'
  and shortlisted_at is null;

create or replace function public.enqueue_candidate_shortlisted_email()
returns trigger
language plpgsql
as $$
begin
  if new.application_status = 'shortlisted'
     and (
       tg_op = 'INSERT'
       or old.application_status is distinct from 'shortlisted'
     ) then

    if new.shortlisted_at is null then
      new.shortlisted_at = now();
    end if;

    insert into public.email_dispatch_queue (
      event_type,
      entity_table,
      entity_id,
      recipient_user_id,
      payload
    )
    values (
      'candidate_shortlisted',
      'job_application',
      new.id::text,
      new.candidate_id,
      jsonb_build_object(
        'job_posting_id', new.job_posting_id,
        'shortlisted_at', new.shortlisted_at
      )
    )
    on conflict (event_type, entity_table, entity_id, recipient_user_id)
    do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enqueue_candidate_shortlisted_email on public.job_application;
create trigger trg_enqueue_candidate_shortlisted_email
before insert or update of application_status on public.job_application
for each row
execute function public.enqueue_candidate_shortlisted_email();

create or replace function public.enqueue_interview_completed_email()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'completed'
     and (
       tg_op = 'INSERT'
       or old.status is distinct from 'completed'
     ) then

    insert into public.email_dispatch_queue (
      event_type,
      entity_table,
      entity_id,
      recipient_user_id,
      payload
    )
    values (
      'interview_completed',
      'interview_attempt',
      new.id::text,
      new.candidate_id,
      jsonb_build_object(
        'job_interview_id', new.job_interview_id,
        'job_application_id', new.job_application_id,
        'end_time', new.end_time
      )
    )
    on conflict (event_type, entity_table, entity_id, recipient_user_id)
    do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enqueue_interview_completed_email on public.interview_attempt;
create trigger trg_enqueue_interview_completed_email
after insert or update of status on public.interview_attempt
for each row
execute function public.enqueue_interview_completed_email();

create or replace function public.enqueue_payment_success_email()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'paid'
     and (
       tg_op = 'INSERT'
       or old.status is distinct from 'paid'
     ) then

    insert into public.email_dispatch_queue (
      event_type,
      entity_table,
      entity_id,
      recipient_user_id,
      payload
    )
    values (
      'payment_success',
      'payments',
      new.id::text,
      new.user_id,
      jsonb_build_object(
        'plan_type', new.plan_type,
        'amount', new.amount,
        'credits', new.credits,
        'paid_at', new.paid_at,
        'razorpay_payment_id', new.razorpay_payment_id
      )
    )
    on conflict (event_type, entity_table, entity_id, recipient_user_id)
    do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enqueue_payment_success_email on public.payments;
create trigger trg_enqueue_payment_success_email
after insert or update of status on public.payments
for each row
execute function public.enqueue_payment_success_email();

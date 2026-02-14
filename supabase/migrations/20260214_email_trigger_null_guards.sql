-- Hardening patch: prevent trigger failures when recipient ids are null.
-- Safe to run multiple times.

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

    if new.candidate_id is null then
      -- Cannot enqueue email without a recipient.
      return new;
    end if;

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

    if new.candidate_id is null then
      -- Cannot enqueue email without a recipient.
      return new;
    end if;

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

    if new.user_id is null then
      -- Cannot enqueue email without a recipient.
      return new;
    end if;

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

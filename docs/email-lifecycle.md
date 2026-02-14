# Email Lifecycle System (Resend + Supabase Edge Functions)

## Phase 1: Schema + Trigger Audit

This mapping is based on live table usage already present in the app.

| Email Event | Source of truth | Trigger Condition | Recipient | Template |
|---|---|---|---|---|
| Interview Completed | `interview_attempt` | `status` transitions to `completed` (DB trigger) | `interview_attempt.candidate_id` | `interview-completed.v1` |
| Candidate Shortlisted | `job_application` | `application_status` transitions to `shortlisted` (DB trigger) | `job_application.candidate_id` | `candidate-shortlisted.v1` |
| Interview Link Reminder | `job_application` + `job_interview` + `interview_attempt` | Cron query: shortlisted + active interview + not started + age window (24h/72h) | `job_application.candidate_id` | `interview-link-reminder.v1` |
| Payment Success | `payments` | `status` transitions to `paid` (DB trigger) | `payments.user_id` | `payment-success.v1` |
| Trial Ending Reminder | `recruiter_profile` | Cron query: `trial_ends_at` in reminder windows (7/3/1 days) | `recruiter_profile.user_id` | `trial-ending-reminder.v1` |
| Recruiter Onboarding Sequence | `recruiter_profile` | Cron query: `onboarding_started_at` day offsets (0/2/5) and not completed | `recruiter_profile.user_id` | `recruiter-onboarding.v1` |

### Added schema objects
- `email_logs`
- `email_dispatch_queue`
- Trigger functions on:
  - `job_application`
  - `interview_attempt`
  - `payments`
- Added lifecycle fields (if missing):
  - `recruiter_profile.trial_starts_at`
  - `recruiter_profile.trial_ends_at`
  - `recruiter_profile.onboarding_started_at`
  - `recruiter_profile.onboarding_completed_at`
  - `job_application.shortlisted_at`

## Phase 2: Edge Functions

One function per event:
- `candidate-shortlisted-email`
- `interview-completed-email`
- `payment-success-email`
- `interview-link-reminder-email`
- `trial-ending-reminder-email`
- `recruiter-onboarding-sequence-email`

Each function explicitly includes:
- Trigger source/condition comments
- Recipient query logic
- Template selection
- Idempotency key creation
- `email_logs` write before send, update after send
- Row-level failure handling

## Phase 3: Templates + Typing

Templates are versioned files under:
- `supabase/functions/_shared/email-templates/*.v1.ts`

Strong payload typing is defined in:
- `supabase/functions/_shared/email-types.ts`

## Phase 4: Deploy + Schedule Runbook

### Required secrets
Set these in Supabase Edge Function secrets:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `EMAIL_FROM` (verified sender, e.g. `TalenHire <no-reply@yourdomain.com>`)
- `APP_BASE_URL` (e.g. `https://your-app.com`)

### Apply migration
```bash
supabase db push
```

### Deploy functions
```bash
supabase functions deploy candidate-shortlisted-email
supabase functions deploy interview-completed-email
supabase functions deploy payment-success-email
supabase functions deploy interview-link-reminder-email
supabase functions deploy trial-ending-reminder-email
supabase functions deploy recruiter-onboarding-sequence-email
```

### Schedule cron jobs (Supabase Dashboard)
Use Database > Extensions > `pg_cron` (or Scheduler UI) to invoke these HTTP endpoints with service-role auth:
- `candidate-shortlisted-email`: every 5 minutes
- `interview-completed-email`: every 5 minutes
- `payment-success-email`: every 5 minutes
- `interview-link-reminder-email`: hourly
- `trial-ending-reminder-email`: hourly
- `recruiter-onboarding-sequence-email`: daily (or hourly)

Recommended intervals:
- Queue processors: `*/5 * * * *`
- Reminder processors: `0 * * * *`
- Onboarding: `15 9 * * *`

## Phase 5: Verification

Use:
- `scripts/verify-email-lifecycle.sh`
- `scripts/verify-email-lifecycle.sql`

What to verify:
1. Queue rows are created when status transitions happen.
2. Functions mark rows `processed`/`failed` correctly.
3. `email_logs` has one row per idempotency key (`event_type,idempotency_key` unique).
4. No duplicate `sent` rows for same key.
5. Provider message IDs are present on `sent` rows.

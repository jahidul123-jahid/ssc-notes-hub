-- =====================================================================
-- SSC NOTE BOX — SECURITY + DATA FIX + EXAM SYSTEM
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run
-- Then run 02_seed_questions.sql the same way.
-- Safe to re-run (idempotent).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. OWNER IDENTITY (checked on the server, from the signed-in JWT)
--    Change the email below if the owner account ever changes.
-- ---------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    coalesce(lower(auth.jwt() ->> 'email') = 'jahidulislamg.b.123@gmail.com', false)
    and (
      -- if 2FA is enrolled the session must be verified with it (aal2)
      coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = auth.uid() and f.status = 'verified'
      )
    );
$$;
grant execute on function public.is_owner() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. NOTES TABLE — lock it down
-- ---------------------------------------------------------------------
alter table public.notes enable row level security;

do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'notes' loop
    execute format('drop policy %I on public.notes', p.policyname);
  end loop;
end $$;

revoke all on table public.notes from anon, authenticated;
grant select, insert on table public.notes to anon, authenticated;
grant update, delete on table public.notes to authenticated;

-- Everyone sees approved notes; only the owner sees pending/deleted ones
create policy notes_read on public.notes
  for select using (status = 'approved' or public.is_owner());

-- Students may upload, but only as 'pending' (owner must approve)
create policy notes_student_upload on public.notes
  for insert with check (
    (status = 'pending' or public.is_owner())
    and length(coalesce(title, '')) between 1 and 300
    and length(coalesce(student_name, '')) between 1 and 120
    and length(coalesce(file_url, '')) > 0
    and coalesce(download_count, 0) = 0
  );

-- Only the owner may edit / approve / delete
create policy notes_owner_update on public.notes
  for update using (public.is_owner()) with check (public.is_owner());
create policy notes_owner_delete on public.notes
  for delete using (public.is_owner());

-- Download counter without giving the public UPDATE rights
create or replace function public.increment_note_download(p_note_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare new_count integer;
begin
  update public.notes
     set download_count = coalesce(download_count, 0) + 1
   where note_id = p_note_id and status = 'approved'
  returning download_count into new_count;
  return coalesce(new_count, 0);
end $$;
grant execute on function public.increment_note_download(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. STORAGE (bucket 'notes') — public read, PDF/image upload only,
--    owner-only delete/overwrite
-- ---------------------------------------------------------------------
update storage.buckets
   set public = true,
       file_size_limit = 52428800, -- 50 MB
       allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
 where id = 'notes';

do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
     where schemaname = 'storage' and tablename = 'objects'
       and (coalesce(qual, '') ilike '%notes%' or coalesce(with_check, '') ilike '%notes%'
            or policyname ilike '%storage%' or policyname ilike '%notes%')
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

create policy notes_files_read on storage.objects
  for select using (bucket_id = 'notes');
create policy notes_files_upload on storage.objects
  for insert with check (
    bucket_id = 'notes'
    and lower(storage.extension(name)) in ('pdf', 'jpg', 'jpeg', 'png', 'webp')
  );
create policy notes_files_owner_update on storage.objects
  for update using (bucket_id = 'notes' and public.is_owner());
create policy notes_files_owner_delete on storage.objects
  for delete using (bucket_id = 'notes' and public.is_owner());

-- ---------------------------------------------------------------------
-- 3. NOTE REPORTS — previously saved only in the reporter's browser,
--    so the owner never saw them. Now stored centrally.
-- ---------------------------------------------------------------------
create table if not exists public.note_reports (
  report_id   text primary key,
  note_id     text not null,
  note_title  text not null default '',
  reason      text not null check (reason in ('wrong_notes', 'inappropriate', 'copyright', 'other')),
  reason_text text not null default '',
  details     text,
  status      text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  reported_at timestamptz not null default now()
);
alter table public.note_reports enable row level security;
revoke all on table public.note_reports from anon, authenticated;
grant insert on table public.note_reports to anon, authenticated;
grant select, update, delete on table public.note_reports to authenticated;

drop policy if exists reports_insert on public.note_reports;
drop policy if exists reports_owner_read on public.note_reports;
drop policy if exists reports_owner_update on public.note_reports;
drop policy if exists reports_owner_delete on public.note_reports;
create policy reports_insert on public.note_reports
  for insert with check (status = 'pending' and length(coalesce(details, '')) <= 2000);
create policy reports_owner_read on public.note_reports for select using (public.is_owner());
create policy reports_owner_update on public.note_reports for update using (public.is_owner());
create policy reports_owner_delete on public.note_reports for delete using (public.is_owner());

-- ---------------------------------------------------------------------
-- 3b. CONTACT FORM MESSAGES (previously the form saved nothing)
-- ---------------------------------------------------------------------
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(name) between 1 and 100),
  email      text not null check (length(email) between 3 and 200),
  subject    text not null default '' check (length(subject) <= 200),
  message    text not null check (length(message) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
revoke all on table public.contact_messages from anon, authenticated;
grant insert on table public.contact_messages to anon, authenticated;
grant select, delete on table public.contact_messages to authenticated;
drop policy if exists contact_insert on public.contact_messages;
drop policy if exists contact_owner_read on public.contact_messages;
drop policy if exists contact_owner_delete on public.contact_messages;
create policy contact_insert on public.contact_messages for insert with check (true);
create policy contact_owner_read on public.contact_messages for select using (public.is_owner());
create policy contact_owner_delete on public.contact_messages for delete using (public.is_owner());

-- ---------------------------------------------------------------------
-- 4. TELEGRAM ALERTS — sent by the DATABASE, so the bot token is no
--    longer inside the public website code.
--    After running this file, store your NEW bot token once:
--
--    insert into private.app_secrets (key, value) values
--      ('telegram_bot_token', 'PASTE_NEW_TOKEN_HERE'),
--      ('telegram_chat_id',   'PASTE_CHAT_ID_HERE')
--    on conflict (key) do update set value = excluded.value;
-- ---------------------------------------------------------------------
create extension if not exists pg_net;

create table if not exists private.app_secrets (
  key   text primary key,
  value text not null
);
revoke all on table private.app_secrets from public, anon, authenticated;

create or replace function private.send_telegram(msg text)
returns void
language plpgsql
security definer
set search_path = private, public
as $$
declare tok text; chat text;
begin
  select value into tok  from private.app_secrets where key = 'telegram_bot_token';
  select value into chat from private.app_secrets where key = 'telegram_chat_id';
  if tok is null or chat is null then return; end if;
  perform net.http_post(
    url     := 'https://api.telegram.org/bot' || tok || '/sendMessage',
    body    := jsonb_build_object('chat_id', chat, 'text', left(msg, 3500)),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
exception when others then
  -- never block an upload because Telegram failed
  null;
end $$;

create or replace function private.on_note_uploaded()
returns trigger
language plpgsql
security definer
set search_path = private, public
as $$
begin
  if new.status = 'pending' then
    perform private.send_telegram(
      '📥 নতুন নোট আপলোড (অনুমোদনের অপেক্ষায়)' || chr(10) ||
      'শিরোনাম: ' || coalesce(new.title, '') || chr(10) ||
      'বিষয়: ' || coalesce(new.subject_id, '') || ' / ' || coalesce(new.chapter_id, '') || chr(10) ||
      'শিক্ষার্থী: ' || coalesce(new.student_name, '') || ' (' || coalesce(new.school_name, '') || ')'
    );
  end if;
  return new;
end $$;
drop trigger if exists trg_note_uploaded on public.notes;
create trigger trg_note_uploaded after insert on public.notes
  for each row execute function private.on_note_uploaded();

create or replace function private.on_note_reported()
returns trigger
language plpgsql
security definer
set search_path = private, public
as $$
begin
  perform private.send_telegram(
    '🚩 নোট রিপোর্ট' || chr(10) ||
    'নোট: ' || coalesce(new.note_title, new.note_id) || chr(10) ||
    'কারণ: ' || coalesce(new.reason_text, new.reason) || chr(10) ||
    'বিস্তারিত: ' || coalesce(new.details, '-')
  );
  return new;
end $$;
drop trigger if exists trg_note_reported on public.note_reports;
create trigger trg_note_reported after insert on public.note_reports
  for each row execute function private.on_note_reported();

create or replace function private.on_contact_message()
returns trigger
language plpgsql
security definer
set search_path = private, public
as $$
begin
  perform private.send_telegram(
    '✉️ নতুন যোগাযোগ বার্তা' || chr(10) ||
    'নাম: ' || new.name || ' (' || new.email || ')' || chr(10) ||
    'বিষয়: ' || coalesce(new.subject, '') || chr(10) ||
    left(new.message, 1500)
  );
  return new;
end $$;
drop trigger if exists trg_contact_message on public.contact_messages;
create trigger trg_contact_message after insert on public.contact_messages
  for each row execute function private.on_contact_message();

-- ---------------------------------------------------------------------
-- 5. DATA FIXES — notes in the wrong chapter / messy titles
-- ---------------------------------------------------------------------
-- "জাতীয় সম্পদ ও অর্থনৈতিক ব্যবস্থা" is BGS chapter 10, it was filed under chapter 11
update public.notes
   set chapter_id = 'bgs-chap-10',
       title = '১০ম অধ্যায়: জাতীয় সম্পদ ও অর্থনৈতিক ব্যবস্থা — হ্যান্ডনোট (২য় সংস্করণ)'
 where note_id = 'note-1795346901161-rdbnj';

update public.notes set title = '২য় অধ্যায়: গতি — সফট কপি'
 where note_id = 'note-1795604934896-2ajyv';
update public.notes set title = '২য় অধ্যায়: গতি — সম্পূর্ণ হ্যান্ডনোট'
 where note_id = 'note-phy_ch2-1795345800372';
update public.notes set title = '১১শ অধ্যায়: খনিজ সম্পদ: জীবাশ্ম — হ্যান্ডনোট'
 where note_id = 'note-1795644373250-6n03k';
update public.notes set title = '১৩শ অধ্যায়: জীবের পরিবেশ — বেসিক নোট'
 where note_id = 'note-1795439594806-8mbdm';
update public.notes set title = '১২শ অধ্যায়: জীবের বংশগতি ও বিবর্তন — বেসিক নোট'
 where note_id = 'note-1795439456053-bi6pu';

-- leftover test upload
update public.notes set status = 'deleted' where note_id = 'test-auth-1795644900905';

-- ---------------------------------------------------------------------
-- 6. EXAM SYSTEM — answers live only on the server
-- ---------------------------------------------------------------------
create table if not exists public.exam_questions (
  question_id    text primary key,
  subject_id     text not null,
  chapter_id     text not null,
  question_text  text not null,
  options        jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_option smallint not null check (correct_option between 0 and 3),
  explanation    text not null default '',
  is_active      boolean not null default true,
  created_at     timestamptz not null default now()
);
create index if not exists exam_questions_subject_chapter on public.exam_questions (subject_id, chapter_id) where is_active;

alter table public.exam_questions enable row level security;
revoke all on table public.exam_questions from anon, authenticated;
grant select, insert, update, delete on table public.exam_questions to authenticated;
drop policy if exists exam_questions_owner on public.exam_questions;
create policy exam_questions_owner on public.exam_questions
  for all using (public.is_owner()) with check (public.is_owner());

create table if not exists public.exam_attempts (
  attempt_id         uuid primary key default gen_random_uuid(),
  exam_id            text not null,
  exam_title         text not null default '',
  subject_id         text not null,
  chapter_id         text,
  student_id         text not null,
  student_name       text not null,
  score              numeric(6, 2) not null,
  total_marks        integer not null,
  correct_count      integer not null,
  incorrect_count    integer not null,
  unanswered_count   integer not null,
  percentage         numeric(5, 2) not null,
  time_taken_seconds integer not null default 0,
  created_at         timestamptz not null default now()
);
create index if not exists exam_attempts_student on public.exam_attempts (student_id, created_at desc);
alter table public.exam_attempts enable row level security;
revoke all on table public.exam_attempts from anon, authenticated;
grant select, delete on table public.exam_attempts to authenticated;
drop policy if exists exam_attempts_owner on public.exam_attempts;
create policy exam_attempts_owner on public.exam_attempts
  for select using (public.is_owner());
drop policy if exists exam_attempts_owner_delete on public.exam_attempts;
create policy exam_attempts_owner_delete on public.exam_attempts
  for delete using (public.is_owner());

-- Which exams exist: question count per subject/chapter
create or replace function public.get_exam_catalog()
returns table (subject_id text, chapter_id text, question_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select q.subject_id, q.chapter_id, count(*)
    from public.exam_questions q
   where q.is_active
   group by q.subject_id, q.chapter_id;
$$;

-- A question paper WITHOUT answers. p_chapter null = subject model test.
create or replace function public.get_exam_paper(p_subject text, p_chapter text default null, p_limit integer default 25)
returns table (question_id text, subject_id text, chapter_id text, question_text text, options jsonb)
language sql
volatile
security definer
set search_path = public
as $$
  select q.question_id, q.subject_id, q.chapter_id, q.question_text, q.options
    from public.exam_questions q
   where q.is_active
     and q.subject_id = p_subject
     and (p_chapter is null or q.chapter_id = p_chapter)
   order by random()
   limit greatest(1, least(coalesce(p_limit, 25), 100));
$$;

-- Server-side grading. Returns the result + answer review.
create or replace function public.submit_exam_paper(
  p_exam_id      text,
  p_exam_title   text,
  p_subject      text,
  p_chapter      text,
  p_question_ids text[],
  p_answers      jsonb,
  p_time_seconds integer,
  p_student_id   text,
  p_student_name text,
  p_negative     numeric default 0.25
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  neg       numeric := least(greatest(coalesce(p_negative, 0), 0), 1);
  q         record;
  sel       integer;
  n_correct integer := 0;
  n_wrong   integer := 0;
  n_skip    integer := 0;
  total     integer := 0;
  score     numeric := 0;
  pct       numeric := 0;
  review    jsonb := '[]'::jsonb;
  new_id    uuid;
begin
  if p_question_ids is null or array_length(p_question_ids, 1) is null then
    raise exception 'no questions';
  end if;
  if array_length(p_question_ids, 1) > 100 then
    raise exception 'too many questions';
  end if;
  if length(coalesce(p_student_id, '')) not between 8 and 80 then
    raise exception 'invalid student id';
  end if;
  if length(coalesce(trim(p_student_name), '')) = 0 or length(p_student_name) > 80 then
    raise exception 'invalid student name';
  end if;

  for q in
    select x.qid, x.ord, eq.*
      from unnest(p_question_ids) with ordinality as x(qid, ord)
      join public.exam_questions eq on eq.question_id = x.qid
     where eq.subject_id = p_subject
       and (p_chapter is null or eq.chapter_id = p_chapter)
     order by x.ord
  loop
    total := total + 1;
    sel := case when p_answers ? q.question_id and jsonb_typeof(p_answers -> q.question_id) = 'number'
                then (p_answers ->> q.question_id)::integer end;
    if sel is null then
      n_skip := n_skip + 1;
    elsif sel = q.correct_option then
      n_correct := n_correct + 1;
      score := score + 1;
    else
      n_wrong := n_wrong + 1;
      score := score - neg;
    end if;
    review := review || jsonb_build_array(jsonb_build_object(
      'questionId', q.question_id,
      'chapterId', q.chapter_id,
      'questionText', q.question_text,
      'options', q.options,
      'correctOption', q.correct_option,
      'explanation', q.explanation,
      'selectedOption', sel,
      'isCorrect', sel is not null and sel = q.correct_option
    ));
  end loop;

  if total = 0 then
    raise exception 'questions not found';
  end if;

  score := greatest(round(score, 2), 0);
  pct := round(score * 100.0 / total, 2);

  insert into public.exam_attempts (
    exam_id, exam_title, subject_id, chapter_id, student_id, student_name,
    score, total_marks, correct_count, incorrect_count, unanswered_count,
    percentage, time_taken_seconds
  ) values (
    left(p_exam_id, 120), left(coalesce(p_exam_title, ''), 200), p_subject, p_chapter,
    left(p_student_id, 80), left(trim(p_student_name), 80),
    score, total, n_correct, n_wrong, n_skip, pct, greatest(coalesce(p_time_seconds, 0), 0)
  ) returning attempt_id into new_id;

  return jsonb_build_object(
    'attemptId', new_id,
    'examId', p_exam_id,
    'score', score,
    'totalMarks', total,
    'correctCount', n_correct,
    'incorrectCount', n_wrong,
    'unansweredCount', n_skip,
    'percentage', pct,
    'negativeMark', neg,
    'completedAt', now(),
    'review', review
  );
end $$;

-- Leaderboard: best score per exam, summed per student
drop function if exists public.get_leaderboard(integer);
create or replace function public.get_leaderboard(p_limit integer default 100, p_student_id text default null)
returns table (rank bigint, student_name text, completed_exams bigint, total_score numeric, avg_percentage numeric, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  with best as (
    select student_id, exam_id, max(score) as best_score, max(percentage) as best_pct
      from public.exam_attempts
     group by student_id, exam_id
  ), names as (
    select distinct on (student_id) student_id, student_name
      from public.exam_attempts
     order by student_id, created_at desc
  ), per_student as (
    select b.student_id,
           n.student_name,
           count(*) as completed_exams,
           sum(b.best_score) as total_score,
           round(avg(b.best_pct), 1) as avg_percentage
      from best b join names n using (student_id)
     group by b.student_id, n.student_name
  )
  select rank() over (order by total_score desc, avg_percentage desc),
         student_name, completed_exams, total_score, avg_percentage,
         (p_student_id is not null and student_id = p_student_id)
    from per_student
   order by total_score desc, avg_percentage desc
   limit greatest(1, least(coalesce(p_limit, 100), 500));
$$;

-- A student's own history (student_id is the random id stored on their device)
create or replace function public.get_my_attempts(p_student_id text)
returns setof public.exam_attempts
language sql
stable
security definer
set search_path = public
as $$
  select * from public.exam_attempts
   where student_id = p_student_id
   order by created_at desc
   limit 200;
$$;

grant execute on function public.get_exam_catalog() to anon, authenticated;
grant execute on function public.get_exam_paper(text, text, integer) to anon, authenticated;
grant execute on function public.submit_exam_paper(text, text, text, text, text[], jsonb, integer, text, text, numeric) to anon, authenticated;
grant execute on function public.get_leaderboard(integer, text) to anon, authenticated;
grant execute on function public.get_my_attempts(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 7. STUDENTS table used by the name-registration feature
-- ---------------------------------------------------------------------
create table if not exists public.students (
  student_id text primary key,
  name       text not null check (length(name) between 1 and 80),
  device_id  text,
  updated_at timestamptz not null default now()
);
alter table public.students enable row level security;
revoke all on table public.students from anon, authenticated;
grant select on table public.students to authenticated;
drop policy if exists students_upsert on public.students;
drop policy if exists students_update on public.students;
drop policy if exists students_owner_read on public.students;
create policy students_owner_read on public.students for select using (public.is_owner());

create or replace function public.register_student(p_student_id text, p_name text, p_device_id text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if length(coalesce(p_student_id, '')) not between 8 and 80 then raise exception 'invalid id'; end if;
  if length(coalesce(trim(p_name), '')) not between 1 and 80 then raise exception 'invalid name'; end if;
  insert into public.students (student_id, name, device_id, updated_at)
  values (p_student_id, trim(p_name), left(p_device_id, 80), now())
  on conflict (student_id) do update set name = excluded.name, device_id = excluded.device_id, updated_at = now();
end $$;
grant execute on function public.register_student(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- AI Doctor Assistance — Normalized PostgreSQL Schema for Supabase
-- Follows Supabase & Postgres Best Practices:
--   * bigint identity PKs (avoids UUIDv4 B-tree fragmentation)
--   * timestamptz / numeric / text / text[] / jsonb strict types
--   * GIN indexes for arrays & generated full-text search vectors
--   * Minimal least-privilege GRANTs (no unrestricted PUBLIC/TRUNCATE/DELETE)
--   * Row-Level Security enabled on every table in public schema

create extension if not exists pg_trgm with schema extensions;

-- Helper: extract caller's anonymous session ID safely inside RLS policies
create or replace function public.current_client_session()
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select nullif(trim(coalesce(current_setting('request.headers', true)::jsonb ->> 'x-client-session', '')), '');
$$;

-- Trigger function: auto-update updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 1. Medicines Catalog
create table if not exists public.medicines (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  generic_name text not null,
  brand text not null,
  strength text not null,
  form text not null,
  price numeric(10, 2) not null check (price >= 0),
  manufacturer text not null,
  description text not null,
  uses text[] not null default '{}',
  side_effects text[] not null default '{}',
  dosage text not null,
  precautions text[] not null default '{}',
  category text not null,
  prescription_required boolean not null default false,
  availability text not null default 'In Stock' check (availability in ('In Stock', 'Out of Stock', 'Limited Stock')),
  conditions text[] not null default '{}',
  barcode text not null,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(brand, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(generic_name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(category, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) stored,
  created_at timestamptz not null default now()
);

create index if not exists medicines_search_gin_idx on public.medicines using gin (search_vector);
create index if not exists medicines_conditions_gin_idx on public.medicines using gin (conditions);
create index if not exists medicines_barcode_idx on public.medicines (barcode);
create index if not exists medicines_category_idx on public.medicines (category);

-- 2. Hospitals Directory
create table if not exists public.hospitals (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  city text not null,
  address text,
  emergency_phone text,
  image_url text,
  google_url text not null,
  specialties text[] not null default '{}',
  rating numeric(3, 2) not null default 4.7 check (rating >= 0 and rating <= 5),
  created_at timestamptz not null default now()
);

create index if not exists hospitals_city_idx on public.hospitals (city);

-- 3. Doctors Directory
create table if not exists public.doctors (
  id bigint generated always as identity primary key,
  external_id text not null unique,
  name text not null,
  specialty text not null,
  qualification text not null,
  experience_years int not null default 5 check (experience_years >= 0),
  experience_label text not null,
  rating numeric(3, 2) not null check (rating >= 0 and rating <= 5),
  reviews_count int not null default 0 check (reviews_count >= 0),
  location text not null,
  hospital_id bigint references public.hospitals (id) on delete set null,
  hospital_name text not null,
  consultation_fee text not null,
  min_fee numeric(10, 2) not null default 500 check (min_fee >= 0),
  availability text not null,
  languages text[] not null default '{}',
  image_url text not null default '/placeholder-user.jpg',
  phone text not null,
  google_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists doctors_specialty_rating_idx on public.doctors (specialty, rating desc);
create index if not exists doctors_hospital_id_idx on public.doctors (hospital_id);
create index if not exists doctors_languages_gin_idx on public.doctors using gin (languages);

-- 4. Patient Appointments (session-scoped RLS)
create table if not exists public.appointments (
  id bigint generated always as identity primary key,
  client_session_id text not null check (length(trim(client_session_id)) between 8 and 128),
  doctor_id bigint references public.doctors (id) on delete set null,
  doctor_external_id text not null,
  doctor_name text not null,
  hospital_name text,
  patient_name text not null check (length(trim(patient_name)) >= 1),
  patient_phone text default '',
  visit_mode text not null default 'in-person' check (visit_mode in ('in-person', 'video', 'followup')),
  slot_iso text not null,
  slot_label text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'rescheduled', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_session_id, doctor_external_id)
);

create index if not exists appointments_session_status_idx
  on public.appointments (client_session_id, status, updated_at desc);

drop trigger if exists trg_appointments_updated_at on public.appointments;
create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row
  execute function public.set_updated_at();

-- 5. Symptom Triage Assessments (session-scoped RLS)
create table if not exists public.symptom_assessments (
  id bigint generated always as identity primary key,
  client_session_id text not null check (length(trim(client_session_id)) between 8 and 128),
  symptoms text[] not null check (cardinality(symptoms) >= 1),
  duration text,
  age_group text,
  overall_severity text not null check (overall_severity in ('mild', 'moderate', 'severe', 'critical')),
  emergency_level text not null default 'none' check (emergency_level in ('none', 'warning', 'critical')),
  conditions jsonb not null default '[]'::jsonb,
  recommendations text[] not null default '{}',
  ai_mode text not null default 'offline-clinical-ai',
  created_at timestamptz not null default now()
);

create index if not exists symptom_assessments_session_created_idx
  on public.symptom_assessments (client_session_id, created_at desc);

-- 6. Dr. AI Consultation Messages (session-scoped RLS)
create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  client_session_id text not null check (length(trim(client_session_id)) between 8 and 128),
  sender text not null check (sender in ('user', 'assistant')),
  content text not null check (length(trim(content)) >= 1),
  triage_context jsonb,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_session_created_idx
  on public.chat_messages (client_session_id, created_at asc);

-- 7. Health Risk Assessments (session-scoped RLS)
create table if not exists public.health_risk_assessments (
  id bigint generated always as identity primary key,
  client_session_id text not null check (length(trim(client_session_id)) between 8 and 128),
  age int not null check (age between 1 and 120),
  bmi numeric(5, 2) not null check (bmi between 10 and 80),
  bp_systolic int not null check (bp_systolic between 60 and 260),
  bp_diastolic int not null check (bp_diastolic between 40 and 160),
  cholesterol int not null check (cholesterol between 80 and 600),
  smoking boolean not null default false,
  diabetes boolean not null default false,
  family_history text[] not null default '{}',
  current_medications text[] not null default '{}',
  total_risk_score numeric(5, 2) not null,
  risk_level text not null,
  risk_factors jsonb not null default '{}'::jsonb,
  drug_interactions jsonb not null default '[]'::jsonb,
  recommendations text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists health_risk_session_created_idx
  on public.health_risk_assessments (client_session_id, created_at desc);

-- Security Invoker View for live hospital & doctor counts
create or replace view public.hospital_directory_view
with (security_invoker = true) as
select
  h.id,
  h.slug,
  h.name,
  h.city,
  h.image_url,
  h.google_url,
  h.rating,
  count(d.id)::int as doctor_count
from public.hospitals h
left join public.doctors d on d.hospital_id = h.id
group by h.id, h.slug, h.name, h.city, h.image_url, h.google_url, h.rating;

-- Enable Row-Level Security on ALL public tables
alter table public.medicines enable row level security;
alter table public.hospitals enable row level security;
alter table public.doctors enable row level security;
alter table public.appointments enable row level security;
alter table public.symptom_assessments enable row level security;
alter table public.chat_messages enable row level security;
alter table public.health_risk_assessments enable row level security;

-- Public Read Policies for medical catalogs
drop policy if exists "medicines_public_read" on public.medicines;
create policy "medicines_public_read"
  on public.medicines for select
  to anon, authenticated
  using (true);

drop policy if exists "hospitals_public_read" on public.hospitals;
create policy "hospitals_public_read"
  on public.hospitals for select
  to anon, authenticated
  using (true);

drop policy if exists "doctors_public_read" on public.doctors;
create policy "doctors_public_read"
  on public.doctors for select
  to anon, authenticated
  using (true);

-- Session-Isolated Policies using request header x-client-session
drop policy if exists "appointments_session_select" on public.appointments;
create policy "appointments_session_select"
  on public.appointments for select
  to anon, authenticated
  using (client_session_id = (select public.current_client_session()));

drop policy if exists "appointments_session_insert" on public.appointments;
create policy "appointments_session_insert"
  on public.appointments for insert
  to anon, authenticated
  with check (client_session_id = (select public.current_client_session()));

drop policy if exists "appointments_session_update" on public.appointments;
create policy "appointments_session_update"
  on public.appointments for update
  to anon, authenticated
  using (client_session_id = (select public.current_client_session()))
  with check (client_session_id = (select public.current_client_session()));

drop policy if exists "symptom_assessments_session_select" on public.symptom_assessments;
create policy "symptom_assessments_session_select"
  on public.symptom_assessments for select
  to anon, authenticated
  using (client_session_id = (select public.current_client_session()));

drop policy if exists "symptom_assessments_session_insert" on public.symptom_assessments;
create policy "symptom_assessments_session_insert"
  on public.symptom_assessments for insert
  to anon, authenticated
  with check (client_session_id = (select public.current_client_session()));

drop policy if exists "chat_messages_session_select" on public.chat_messages;
create policy "chat_messages_session_select"
  on public.chat_messages for select
  to anon, authenticated
  using (client_session_id = (select public.current_client_session()));

drop policy if exists "chat_messages_session_insert" on public.chat_messages;
create policy "chat_messages_session_insert"
  on public.chat_messages for insert
  to anon, authenticated
  with check (client_session_id = (select public.current_client_session()));

drop policy if exists "health_risk_session_select" on public.health_risk_assessments;
create policy "health_risk_session_select"
  on public.health_risk_assessments for select
  to anon, authenticated
  using (client_session_id = (select public.current_client_session()));

drop policy if exists "health_risk_session_insert" on public.health_risk_assessments;
create policy "health_risk_session_insert"
  on public.health_risk_assessments for insert
  to anon, authenticated
  with check (client_session_id = (select public.current_client_session()));

-- Minimal explicit Data API grants for anon & authenticated roles
grant usage on schema public to anon, authenticated;
grant select on public.medicines, public.hospitals, public.doctors, public.hospital_directory_view to anon, authenticated;
grant select, insert, update on public.appointments to anon, authenticated;
grant select, insert on public.symptom_assessments, public.chat_messages, public.health_risk_assessments to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on function public.current_client_session() to anon, authenticated;

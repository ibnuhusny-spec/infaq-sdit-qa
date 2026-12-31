-- ============================================================================
-- Skema Database Aplikasi Infaq SDIT Qurratu A'yun (Supabase / PostgreSQL)
-- Jalankan script ini di SQL Editor pada Dashboard Supabase Anda.
-- ============================================================================

-- 1. Tabel Data Siswa & Tarif Infaq Khusus
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nis text default '',
  class_name text not null,
  parent_name text not null,
  parent_wa text not null,
  monthly_infaq integer not null check (monthly_infaq >= 0),
  infaq_category text not null default 'Reguler',
  notes text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Tabel Pembayaran Infaq Bulanan
create table if not exists public.infaq_payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  billing_month text not null, -- Format: YYYY-MM (contoh: 2026-12)
  amount_paid integer not null check (amount_paid > 0),
  expected_amount integer not null check (expected_amount >= 0),
  payment_date date not null default current_date,
  payment_method text not null default 'Transfer',
  receipt_no text not null,
  notes text default '',
  created_at timestamptz not null default now()
);

-- 3. Tabel Log Pengingat WA (agar tidak mengirim pengingat ganda)
create table if not exists public.reminder_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  billing_month text not null,
  template_type text not null,
  sent_at timestamptz not null default now()
);

-- Index untuk pencarian cepat per bulan & siswa
create index if not exists idx_payments_month on public.infaq_payments(billing_month);
create index if not exists idx_payments_student on public.infaq_payments(student_id);
create index if not exists idx_reminders_month on public.reminder_logs(billing_month, student_id);

-- Aktifkan Row Level Security (RLS)
alter table public.students enable row level security;
alter table public.infaq_payments enable row level security;
alter table public.reminder_logs enable row level security;

-- Kebijakan akses prototipe (mengizinkan akses baca/tulis dengan anon key).
-- Untuk produksi, disarankan mengaktifkan Supabase Auth & membatasi ke role 'authenticated'.
create policy "Allow all access to students" on public.students
  for all using (true) with check (true);

create policy "Allow all access to infaq_payments" on public.infaq_payments
  for all using (true) with check (true);

create policy "Allow all access to reminder_logs" on public.reminder_logs
  for all using (true) with check (true);

-- Izin akses tabel untuk role anon & authenticated (wajib pada project Supabase terbaru)
grant usage on schema public to anon, authenticated;
grant all on table public.students to anon, authenticated;
grant all on table public.infaq_payments to anon, authenticated;
grant all on table public.reminder_logs to anon, authenticated;

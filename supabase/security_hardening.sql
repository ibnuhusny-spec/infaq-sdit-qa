-- ============================================================================
-- Pengamanan Produksi (RLS Authenticated-Only)
-- Jalankan script ini di SQL Editor Supabase setelah akun Admin didaftarkan.
-- ============================================================================

-- 1. Cabut seluruh hak akses dari pengunjung anonim (belum login)
revoke all on table public.students from anon;
revoke all on table public.infaq_payments from anon;
revoke all on table public.reminder_logs from anon;

-- 2. Berikan hak akses hanya kepada pengguna yang sudah login (authenticated)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.students to authenticated;
grant select, insert, update, delete on table public.infaq_payments to authenticated;
grant select, insert, update, delete on table public.reminder_logs to authenticated;

-- 3. Hapus policy lama yang terbuka
drop policy if exists "Allow all access to students" on public.students;
drop policy if exists "Allow all access to infaq_payments" on public.infaq_payments;
drop policy if exists "Allow all access to reminder_logs" on public.reminder_logs;

-- 4. Terapkan policy ketat: hanya Admin yang sudah login
create policy "Authenticated access to students" on public.students
  for all to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "Authenticated access to infaq_payments" on public.infaq_payments
  for all to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "Authenticated access to reminder_logs" on public.reminder_logs
  for all to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

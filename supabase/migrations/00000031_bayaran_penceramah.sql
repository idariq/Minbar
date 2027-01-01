-- Maklumat bayaran penceramah (akaun bank dan/atau gambar QR) untuk memberi saguhati secara dalam talian.
-- Jadual berasingan daripada biro_penceramah supaya tidak pernah ikut dibaca bersama senarai penceramah atau pautan.
-- Hanya pengguna yang log masuk boleh membaca dan menulis; tiada RPC portal yang menyentuhnya. Gambar QR disimpan dalam baris itu
-- sendiri (data URL), bukan dalam storan gambar penceramah yang awam.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create table if not exists public.penceramah_bayaran (
  id_penceramah  uuid primary key references public.biro_penceramah(id) on delete cascade,
  bank           text,
  no_akaun       text check (no_akaun ~ '^[0-9]{5,20}$'),
  nama_akaun     text,
  qr             text check (qr like 'data:image/%' and length(qr) < 2000000),
  dikemas_pada   timestamptz not null default now(),
  constraint ada_maklumat check (no_akaun is not null or qr is not null)
);

alter table public.penceramah_bayaran enable row level security;
drop policy if exists "admin_penuh" on public.penceramah_bayaran;
create policy "admin_penuh" on public.penceramah_bayaran for all to authenticated using (true) with check (true);
revoke all on table public.penceramah_bayaran from public, anon;
grant all on table public.penceramah_bayaran to authenticated, service_role;

notify pgrst, 'reload schema';

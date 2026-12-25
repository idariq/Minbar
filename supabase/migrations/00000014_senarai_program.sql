-- Benarkan jenis program sendiri (cth. Budaya Al-Quran) dalam senarai rujukan, di samping pengisian dan kitab.
-- Tiada data diubah atau dipadam. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

alter table public.biro_senarai drop constraint if exists biro_senarai_jenis_check;
alter table public.biro_senarai add constraint biro_senarai_jenis_check check (jenis in ('pengisian', 'kitab', 'program'));

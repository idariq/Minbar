-- Tetapan Biro Pendidikan dikongsi semua peranti (sebelum ini hanya dalam localStorage setiap telefon):
--   templat_jadual : templat jadual tetap mingguan (TemplatView)
--   masa_waktu     : masa lalai setiap waktu (Subuh, Duha, ...)
--   masa_program   : masa khas ikut nama topik (Wirid Khujakan, ...)
-- NULL = guna nilai lalai dalam kod. Baris tunggal `tetapan` sedia ada; RLS "admin_penuh" kekal.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

alter table public.tetapan add column if not exists templat_jadual jsonb;
alter table public.tetapan add column if not exists masa_waktu jsonb;
alter table public.tetapan add column if not exists masa_program jsonb;

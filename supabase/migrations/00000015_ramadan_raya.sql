-- Tetapan "Ramadan dan raya": tarikh, kuliah yang diteruskan dan penceramah Kuliah Asar, dikongsi semua peranti.
-- NULL = belum ditetapkan (jadual dijana daripada templat biasa sahaja). Tiada data sedia ada diubah.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

alter table public.tetapan add column if not exists musim_ramadan jsonb;

-- Pertukaran imam, bilal, noja dan pengerusi: senarai [{ jawatan, nama, mula: "YYYY-MM" }], dikongsi semua peranti.
-- NULL = tiada pertukaran (nama asal digunakan). Tiada data sedia ada diubah.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

alter table public.tetapan add column if not exists pertukaran_pegawai jsonb;

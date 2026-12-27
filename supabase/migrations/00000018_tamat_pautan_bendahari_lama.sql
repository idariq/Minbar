-- Pautan bendahari lama (`?bendahari=<token>`) ditamatkan: laporan tidak lagi boleh dibaca tanpa log masuk melalui token itu.
-- Fungsinya kekal untuk pentadbir yang log masuk (Bendahari → Paparan bendahari → Lihat).
-- Pautan portal bendahari (`?portal=`) tidak terjejas. Tiada data dipadam atau diubah.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

revoke execute on function public.get_laporan_bendahari(text, uuid) from public, anon;
grant execute on function public.get_laporan_bendahari(text, uuid) to authenticated, service_role;

-- Program yang dikendalikan imam (atau imam dan bilal) yang bertugas Maghrib.
--   biro_senarai.kendali: pilihan biro bagi setiap program tambahan (kosong = penceramah biasa). Majlis Yasin dan Tahlil sentiasa imam.
--   portal_program: senarai program itu untuk pautan imam, bilal, noja dan Pengerusi, dengan nama yang bertugas jika jadual pegawai sudah dikunci.
--     Hanya tarikh, waktu, nama program dan nama pegawai dihantar; tiada kewangan atau butiran kuliah lain.
-- Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

alter table public.biro_senarai add column if not exists kendali text;
alter table public.biro_senarai drop constraint if exists biro_senarai_kendali_check;
alter table public.biro_senarai add constraint biro_senarai_kendali_check check (kendali is null or (jenis = 'program' and kendali in ('imam', 'imam_bilal')));

create or replace function public.portal_program(p_token uuid, p_pin text default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare r record;
begin
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;

  return (
    with kuliah as (
      select b.bulan, s.isi ->> 'id' as slot, s.isi ->> 'waktu' as waktu, s.isi ->> 'status' as status, coalesce(s.isi ->> 'tarikh', '') as t,
             case when s.isi ->> 'status' = 'Ganti' and coalesce(s.isi ->> 'ganti', '') <> '' then s.isi ->> 'ganti' else s.isi ->> 'penceramah' end as nama,
             coalesce(case when s.isi ->> 'status' = 'Ganti' and coalesce(s.isi ->> 'ganti', '') <> '' then nullif(s.isi ->> 'programGanti', '') end, s.isi ->> 'jenisProgram', '') as program
      from public.biro_bulan b,
           jsonb_array_elements(coalesce(b.data -> 'minggu', '[]'::jsonb)) m(isi),
           jsonb_array_elements(coalesce(m.isi -> 'slots', '[]'::jsonb)) s(isi)
      where b.bulan >= '2027-01'
        and coalesce(s.isi ->> 'ditangguhJadual', 'false') <> 'true' and coalesce(s.isi ->> 'kewanganSahaja', 'false') <> 'true'
    ), pilih as (
      select k.*,
             case when k.program = 'Majlis Yasin dan Tahlil' then 'imam'
                  else (select l.kendali from public.biro_senarai l where l.jenis = 'program' and l.kendali is not null
                          and lower(btrim(regexp_replace(l.nilai, '\s+', ' ', 'g'))) = lower(btrim(regexp_replace(k.program, '\s+', ' ', 'g'))) limit 1) end as kendali,
             case when k.t ~ '^\d{4}-\d{2}-\d{2}$' then k.t
                  when k.t ~ '^\d{1,2}\s+\w+' then k.bulan || '-' || lpad(substring(k.t from '^\d{1,2}'), 2, '0') end as tarikh,
             k.t ~ '^\d{4}-' or split_part(regexp_replace(k.t, '\s+', ' ', 'g'), ' ', 2)
               = (array['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogos','Sep','Okt','Nov','Dis'])[right(k.bulan, 2)::int] as sebulan
      from kuliah k
      where lower(btrim(coalesce(k.nama, ''))) = 'pegawai bertugas'
    )
    select coalesce(json_agg(json_build_object('slot', p.slot, 'tarikh', p.tarikh, 'waktu', p.waktu, 'program', p.program, 'kendali', p.kendali,
                                               'tangguh', coalesce(p.status, '') = 'Tangguh', 'imam', g.imam, 'bilal', g.bilal) order by p.tarikh), '[]'::json)
    from pilih p
    left join lateral (
      select x.isi ->> 'imam' as imam, x.isi ->> 'bilal' as bilal
      from public.pegawai_bulan pb,
           jsonb_array_elements(coalesce(pb.data -> 'minggu', '[]'::jsonb)) m(isi),
           jsonb_array_elements(coalesce(m.isi -> 'slots', '[]'::jsonb)) x(isi)
      where pb.bulan = left(p.tarikh, 7) and pb.data ->> 'dikunci' is not null
        and x.isi ->> 'tarikh' = p.tarikh and x.isi ->> 'waktu' = 'Maghrib'
      limit 1
    ) g on true
    where p.kendali is not null and p.tarikh is not null and p.sebulan
  );
end;
$function$;

revoke all on function public.portal_program(uuid, text) from public;
grant execute on function public.portal_program(uuid, text) to anon, authenticated;

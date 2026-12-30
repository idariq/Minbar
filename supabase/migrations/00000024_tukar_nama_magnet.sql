-- Tukar nama magnet orang yang SAMA (cth. ejaan atau panggilan): semua jadual mulai Januari 2027 (termasuk yang sudah dikunci),
-- senarai pertukaran dan pautannya ditukar serentak; jika satu gagal, tiada apa-apa berubah.
-- Untuk pertukaran ORANG, guna Tetapan → Pegawai bertugas. Tiada data diubah sehingga fungsi ini dipanggil.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create or replace function public.tukar_nama_magnet(p_lama text, p_baru text)
 returns text -- ok | ada (nama itu sudah digunakan) | tidak_sah
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  asal constant jsonb := '{"imam1":"Firdaus","imam2":"Haziq","imam3":"Hazim","bilal1":"Yusof","bilal2":"Tussin","bilal3":"Hazim","noja":"Adris","pengerusi":"Asri"}';
  baru text := regexp_replace(trim(p_baru), '\s+', ' ', 'g'); lama_j text := to_jsonb(p_lama)::text; baru_j text := to_jsonb(baru)::text;
  tukar jsonb; k text;
begin
  if auth.uid() is null then raise exception 'Perlu log masuk'; end if;
  if coalesce(p_lama, '') = '' or coalesce(length(baru), 0) not between 1 and 12 or baru ~ '["\\]' or baru = p_lama then return 'tidak_sah'; end if;

  insert into public.tetapan (id) values (true) on conflict (id) do nothing;
  select coalesce(pertukaran_pegawai, '[]') into tukar from public.tetapan where id = true for update;
  perform 1 from public.pegawai_bulan where bulan >= '2027-01' order by bulan for update;

  -- Nama baharu yang sudah wujud akan mencampurkan dua orang. Nama asal yang sudah ditukar ejaannya boleh digunakan semula.
  if lower(baru) <> lower(p_lama) and (
       exists (select 1 from public.pegawai_bulan where bulan >= '2027-01' and position(lower(baru_j) in lower(data::text)) > 0)
    or exists (select 1 from public.akses_portal where aktif and lower(pegawai) = lower(baru))
    or exists (select 1 from jsonb_array_elements(tukar) x where lower(x ->> 'nama') = lower(baru))
    or exists (select 1 from jsonb_each_text(asal) a where lower(a.value) = lower(baru)
               and not exists (select 1 from jsonb_array_elements(tukar) x where x ->> 'jawatan' = a.key and x ? 'ejaan'))) then
    return 'ada';
  end if;

  tukar := replace(tukar::text, lama_j, baru_j)::jsonb;
  for k in select a.key from jsonb_each_text(asal) a where a.value = p_lama loop
    if not exists (select 1 from jsonb_array_elements(tukar) x where x ->> 'jawatan' = k and x ? 'ejaan') then
      tukar := tukar || jsonb_build_array(jsonb_build_object('jawatan', k, 'nama', baru, 'mula', '2026-12', 'ejaan', true));
    end if;
  end loop;
  update public.tetapan set pertukaran_pegawai = tukar where id = true;

  -- Hanya nilai yang sama tepat dengan nama itu diganti ("Yusof", bukan "Yusof bin Ahmad")
  update public.pegawai_bulan
     set data = replace((case when data ? 'tim' then data else data || jsonb_build_object('tim', asal) end)::text, lama_j, baru_j)::jsonb,
         dikemas_pada = date_trunc('milliseconds', clock_timestamp())
   where bulan >= '2027-01' and (position(lama_j in data::text) > 0 or not data ? 'tim');

  update public.akses_portal set nama = case when nama = p_lama then baru else nama end, pegawai = baru where pegawai = p_lama;
  return 'ok';
end;
$function$;

revoke all on function public.tukar_nama_magnet(text, text) from public, anon;
grant execute on function public.tukar_nama_magnet(text, text) to authenticated;

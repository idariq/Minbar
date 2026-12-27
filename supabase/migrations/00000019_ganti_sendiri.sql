-- "Saya ganti": pegawai, noja dan pengerusi menanda sendiri melalui pautan peribadi bahawa mereka menggantikan imam atau bilal.
-- Had (disemak di sini, bukan di telefon sahaja):
--   nama sendiri sahaja · jadual yang sudah dikunci · waktu hari ini yang sudah hampir masuk, dan semalam ·
--   noja: bilal sahaja · pengerusi: imam dan bilal · pegawai lain: peranan gilirannya ·
--   tidak menimpa penggantian yang sudah ada · hanya tanda sendiri boleh dibatalkan.
-- Setiap tanda menyimpan nama dan masa dalam slot itu: imamTanda / bilalTanda = { oleh, pada }.
-- Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create or replace function public.portal_ganti(p_token uuid, p_pin text, p_bulan_id uuid, p_slot_id text, p_peranan text, p_batal boolean default false)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; tim jsonb; laluan text[]; s jsonb; v_status text := 'ok';
  asal text; kini text; lawan text; kini_my timestamp := now() at time zone 'Asia/Kuala_Lumpur'; mula time; boleh boolean;
begin
  if p_peranan is null or p_peranan not in ('imam', 'bilal') then return null; end if;
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;
  select a.pegawai into v_nama from public.akses_portal a where a.token = p_token and a.aktif;
  if coalesce(v_nama, '') = '' then return null; end if;

  -- Baris bulan dikunci sehingga selesai, jadi dua orang yang menekan serentak tidak saling menimpa
  select * into b from public.pegawai_bulan where id = p_bulan_id and bulan >= '2027-01' and data ->> 'dikunci' is not null for update;
  if not found then return null; end if;

  select array['minggu', (m.ke - 1)::text, 'slots', (x.ke - 1)::text], x.isi into laluan, s
    from jsonb_array_elements(b.data -> 'minggu') with ordinality m(isi, ke),
         jsonb_array_elements(m.isi -> 'slots') with ordinality x(isi, ke)
    where x.isi ->> 'id' = p_slot_id limit 1;
  if s is null then return null; end if;

  tim := coalesce(b.data -> 'tim', '{"imam1":"Firdaus","imam2":"Haziq","imam3":"Hazim","bilal1":"Yusof","bilal2":"Tussin","bilal3":"Hazim","noja":"Adris","pengerusi":"Asri"}'::jsonb);
  asal := s ->> (p_peranan || 'Asal');
  kini := s ->> p_peranan;
  lawan := s ->> (case p_peranan when 'imam' then 'bilal' else 'imam' end);

  -- Sempadan kasar: lebih awal sedikit daripada 15 minit sebelum azan paling awal di Muar sepanjang tahun
  mula := case s ->> 'waktu' when 'Subuh' then '05:10' when 'Zohor' then '12:30' when 'Asar' then '15:30' when 'Maghrib' then '18:30' else '19:40' end;
  if not (s ->> 'tarikh' = to_char(kini_my, 'YYYY-MM-DD') and kini_my::time >= mula)
     and s ->> 'tarikh' <> to_char(kini_my - interval '1 day', 'YYYY-MM-DD') then
    v_status := 'luar_masa';
  elsif coalesce(asal, '') = '' then
    v_status := 'tidak_boleh';
  elsif p_batal then
    if kini = v_nama and kini <> asal and s -> (p_peranan || 'Tanda') ->> 'oleh' = v_nama then
      s := jsonb_set(s, array[p_peranan], to_jsonb(asal)) - (p_peranan || 'Tanda');
    elsif kini <> asal then
      v_status := 'tidak_boleh';
    end if;
  elsif kini <> asal then
    if kini <> v_nama then v_status := 'sudah_diganti'; end if;
  else
    boleh := v_nama = tim ->> 'pengerusi'
      or (p_peranan = 'bilal' and v_nama = tim ->> 'noja' and lawan is distinct from v_nama)
      or (v_nama in (tim ->> (p_peranan || '1'), tim ->> (p_peranan || '2'), tim ->> (p_peranan || '3'))
          and (p_peranan = 'imam' or lawan is distinct from v_nama)); -- bilal boleh turut menjadi imam, imam tidak turut menjadi bilal
    if boleh is not true or v_nama = asal then
      v_status := 'tidak_boleh';
    else
      s := s || jsonb_build_object(p_peranan, v_nama, p_peranan || 'Tanda', jsonb_build_object('oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')));
    end if;
  end if;

  if s is distinct from b.data #> laluan then
    update public.pegawai_bulan set data = jsonb_set(data, laluan, s), dikemas_pada = date_trunc('milliseconds', clock_timestamp()) where id = b.id returning * into b;
  end if;
  return json_build_object('status', v_status, 'bulan', json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data));
end;
$function$;

revoke all on function public.portal_ganti(uuid, text, uuid, text, text, boolean) from public;
grant execute on function public.portal_ganti(uuid, text, uuid, text, text, boolean) to anon, authenticated, service_role;

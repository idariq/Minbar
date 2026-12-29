-- "Paparan awal": bahagian imam atau bilal yang sudah ditanda siap terus kelihatan di pautan peribadi pegawai lain,
-- tanpa menunggu bahagian yang satu lagi dan sebelum Biro Pendidikan mengunci jadual.
--   Bahagian yang belum siap DIKOSONGKAN di pelayan, jadi nama yang masih dirancang tidak keluar ke telefon.
--   `data.awal` = { imam, bilal } → "siap" | "belum" | "dibetulkan", hanya bagi jadual yang belum dikunci.
--   `data.pernahSiap` = { imam: true, … } disimpan supaya bahagian yang diubah semula dipaparkan sebagai sedang dibetulkan.
-- Pautan peribadi sahaja; pautan portal biasa kekal melihat jadual yang sudah dikunci. "Saya ganti" (00000019) kekal menunggu jadual dikunci.
-- Perlu 00000020 dijalankan dahulu. Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

-- Jadual belum dikunci → versi untuk pegawai lain; NULL jika tiada bahagian yang pernah ditanda siap
create or replace function public._pegawai_awal(p_data jsonb)
 returns jsonb
 language plpgsql
 immutable
 set search_path = public, pg_temp
as $function$
declare p text; awal jsonb := '{}'; kosong jsonb := '{}'; siap jsonb := coalesce(p_data -> 'siap', '{}'); pernah jsonb := coalesce(p_data -> 'pernahSiap', '{}');
begin
  if siap = '{}' and pernah = '{}' then return null; end if;
  foreach p in array array['imam', 'bilal'] loop
    awal := awal || jsonb_build_object(p, case when siap ? p then 'siap' when pernah ? p then 'dibetulkan' else 'belum' end);
    if not siap ? p then kosong := kosong || jsonb_build_object(p, ''); end if;
  end loop;
  return jsonb_strip_nulls(jsonb_build_object('tim', p_data -> 'tim')) || jsonb_build_object('awal', awal, 'minggu', (
    select coalesce(jsonb_agg(m.isi || jsonb_build_object('slots', (
        select coalesce(jsonb_agg(s.isi || kosong order by s.ke), '[]') from jsonb_array_elements(coalesce(m.isi -> 'slots', '[]')) with ordinality s(isi, ke))) order by m.ke), '[]')
    from jsonb_array_elements(coalesce(p_data -> 'minggu', '[]')) with ordinality m(isi, ke)));
end;
$function$;
revoke all on function public._pegawai_awal(jsonb) from public, anon, authenticated;

create or replace function public.portal_pegawai(p_token uuid, p_pin text default null, p_bulan_id uuid default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare r record; v_peribadi boolean;
begin
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;
  select coalesce(a.pegawai, '') <> '' into v_peribadi from public.akses_portal a where a.token = p_token and a.aktif;

  if p_bulan_id is null then
    return (select coalesce(json_agg(row_to_json(t) order by t.bulan desc), '[]'::json)
            from (select b.id, b.bulan, b.label from public.pegawai_bulan b
                  where b.bulan < '2027-01' or b.data ->> 'dikunci' is not null
                     or (v_peribadi and public._pegawai_awal(b.data) is not null)) t);
  end if;
  return (select json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', case when b.bulan < '2027-01' or b.data ->> 'dikunci' is not null then b.data else public._pegawai_awal(b.data) end)
          from public.pegawai_bulan b
          where b.id = p_bulan_id and (b.bulan < '2027-01' or b.data ->> 'dikunci' is not null
                                       or (v_peribadi and public._pegawai_awal(b.data) is not null)));
end;
$function$;

-- Sama seperti 00000020, ditambah `pernahSiap`
create or replace function public.portal_isi_simpan(p_token uuid, p_pin text, p_bulan_id uuid, p_isi jsonb, p_siap boolean default false)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; v_peranan text[]; p text; tim jsonb; baharu jsonb; tanda jsonb; pernah jsonb; penuh boolean; v_status text := 'ok';
begin
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;
  select a.pegawai into v_nama from public.akses_portal a where a.token = p_token and a.aktif;
  if coalesce(jsonb_typeof(p_isi), '') <> 'object' then return null; end if;

  -- Baris bulan dikunci sehingga selesai: simpanan serentak menunggu giliran dan membaca versi terkini
  select * into b from public.pegawai_bulan where id = p_bulan_id and bulan >= '2027-01' and bulan >= to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM') for update;
  if not found then return null; end if;
  v_peranan := public._peranan_isi(b.data, v_nama);
  if cardinality(v_peranan) = 0 then return null; end if;
  if b.data ->> 'dikunci' is not null then return json_build_object('status', 'dikunci'); end if;

  tim := coalesce(b.data -> 'tim', '{"imam1":"Firdaus","imam2":"Haziq","imam3":"Hazim","bilal1":"Yusof","bilal2":"Tussin","bilal3":"Hazim","noja":"Adris","pengerusi":"Asri"}'::jsonb);
  for p in select jsonb_object_keys(p_isi) loop
    if not p = any (v_peranan) or jsonb_typeof(p_isi -> p) <> 'object' then return json_build_object('status', 'tidak_boleh'); end if;
    if exists (select 1 from jsonb_each(p_isi -> p) x
               where jsonb_typeof(x.value) <> 'string'
                  or (x.value #>> '{}' <> ''
                      and not exists (select 1 from jsonb_each_text(tim) t where t.value = x.value #>> '{}')
                      and not exists (select 1 from jsonb_path_query(b.data, '$.minggu[*].slots[*]') s where s ->> p = x.value #>> '{}'))) then
      return json_build_object('status', 'tidak_boleh');
    end if;
  end loop;

  select jsonb_set(b.data, '{minggu}', coalesce(jsonb_agg(m.isi || jsonb_build_object('slots', (
      select coalesce(jsonb_agg(s.isi
          || case when p_isi -> 'imam' ? (s.isi ->> 'id') then jsonb_build_object('imam', p_isi -> 'imam' -> (s.isi ->> 'id')) else '{}'::jsonb end
          || case when p_isi -> 'bilal' ? (s.isi ->> 'id') then jsonb_build_object('bilal', p_isi -> 'bilal' -> (s.isi ->> 'id')) else '{}'::jsonb end
        order by s.ke), '[]'::jsonb)
      from jsonb_array_elements(coalesce(m.isi -> 'slots', '[]'::jsonb)) with ordinality s(isi, ke))) order by m.ke), '[]'::jsonb))
    into baharu
    from jsonb_array_elements(coalesce(b.data -> 'minggu', '[]'::jsonb)) with ordinality m(isi, ke);

  tanda := coalesce(baharu -> 'siap', '{}'::jsonb);
  pernah := coalesce(baharu -> 'pernahSiap', '{}'::jsonb);
  foreach p in array v_peranan loop
    penuh := not exists (select 1 from jsonb_path_query(baharu, '$.minggu[*].slots[*]') s where coalesce(s ->> p, '') = '');
    if p_siap is true and not penuh then v_status := 'belum_lengkap'; end if;
    if tanda ? p or (p_siap is true and penuh) then pernah := pernah || jsonb_build_object(p, true); end if;
    tanda := case when p_siap is true and penuh
      then tanda || jsonb_build_object(p, jsonb_build_object('oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))
      else tanda - p end;
  end loop;
  baharu := case when tanda = '{}'::jsonb then baharu - 'siap' else jsonb_set(baharu, '{siap}', tanda) end;
  if pernah <> '{}'::jsonb then baharu := jsonb_set(baharu, '{pernahSiap}', pernah); end if;

  if baharu is distinct from b.data then
    update public.pegawai_bulan set data = baharu, dikemas_pada = date_trunc('milliseconds', clock_timestamp()) where id = b.id returning * into b;
  end if;
  return json_build_object('status', v_status, 'bulan', json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data, 'peranan', to_json(v_peranan)));
end;
$function$;

revoke all on function public.portal_pegawai(uuid, text, uuid) from public;
grant execute on function public.portal_pegawai(uuid, text, uuid) to anon, authenticated, service_role;

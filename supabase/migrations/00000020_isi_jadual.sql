-- "Isi jadual": Imam 1 mengisi giliran imam dan Bilal 1 mengisi giliran bilal melalui pautan peribadi masing-masing.
-- Had (disemak di sini, bukan di telefon sahaja):
--   pemegang jawatan Imam 1 / Bilal 1 bulan itu sahaja · peranannya sendiri sahaja · jadual yang BELUM dikunci, bulan ini dan seterusnya ·
--   nama pegawai dalam tim (atau nama yang sudah digunakan bagi peranan itu) · tidak boleh mengunci.
-- Hanya kotak yang berubah dihantar, jadi dua orang yang mengisi serentak tidak saling memadam.
-- `data.siap` = { imam: { oleh, pada }, bilal: { oleh, pada } } apabila bahagian itu ditanda siap; dibuang jika diubah semula.
-- Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

-- Peranan yang boleh diisi oleh seseorang bagi satu bulan, cth. {imam}
create or replace function public._peranan_isi(p_data jsonb, p_nama text)
 returns text[]
 language sql
 immutable
 set search_path = public, pg_temp
as $function$
  select coalesce(array_agg(p), '{}') from unnest(array['imam', 'bilal']) p
  where coalesce(p_nama, '') <> ''
    and p_nama = coalesce(p_data -> 'tim', '{"imam1":"Firdaus","bilal1":"Yusof"}'::jsonb) ->> (p || '1');
$function$;
revoke all on function public._peranan_isi(jsonb, text) from public, anon, authenticated;

-- Semua bulan yang boleh diisi oleh pemegang pautan ini; [] bagi pegawai lain
create or replace function public.portal_isi(p_token uuid, p_pin text default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare r record; v_nama text;
begin
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;
  select a.pegawai into v_nama from public.akses_portal a where a.token = p_token and a.aktif;
  return (select coalesce(json_agg(json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data, 'peranan', to_json(public._peranan_isi(b.data, v_nama))) order by b.bulan), '[]'::json)
          from public.pegawai_bulan b
          where b.bulan >= '2027-01' and b.bulan >= to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM')
            and b.data ->> 'dikunci' is null and cardinality(public._peranan_isi(b.data, v_nama)) > 0);
end;
$function$;

-- p_isi = { "imam": { "<id waktu>": "<nama atau kosong>" } }; p_siap = tandakan bahagian ini siap
create or replace function public.portal_isi_simpan(p_token uuid, p_pin text, p_bulan_id uuid, p_isi jsonb, p_siap boolean default false)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; v_peranan text[]; p text; tim jsonb; baharu jsonb; tanda jsonb; penuh boolean; v_status text := 'ok';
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
  foreach p in array v_peranan loop
    penuh := not exists (select 1 from jsonb_path_query(baharu, '$.minggu[*].slots[*]') s where coalesce(s ->> p, '') = '');
    if p_siap is true and not penuh then v_status := 'belum_lengkap'; end if;
    tanda := case when p_siap is true and penuh
      then tanda || jsonb_build_object(p, jsonb_build_object('oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))
      else tanda - p end;
  end loop;
  baharu := case when tanda = '{}'::jsonb then baharu - 'siap' else jsonb_set(baharu, '{siap}', tanda) end;

  if baharu is distinct from b.data then
    update public.pegawai_bulan set data = baharu, dikemas_pada = date_trunc('milliseconds', clock_timestamp()) where id = b.id returning * into b;
  end if;
  return json_build_object('status', v_status, 'bulan', json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data, 'peranan', to_json(v_peranan)));
end;
$function$;

revoke all on function public.portal_isi(uuid, text) from public;
revoke all on function public.portal_isi_simpan(uuid, text, uuid, jsonb, boolean) from public;
grant execute on function public.portal_isi(uuid, text) to anon, authenticated, service_role;
grant execute on function public.portal_isi_simpan(uuid, text, uuid, jsonb, boolean) to anon, authenticated, service_role;

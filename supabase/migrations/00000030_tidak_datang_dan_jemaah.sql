-- Pengganti yang berjanji tetapi tidak datang, dan jemaah yang mengisi tempat pegawai. Mengganti portal_ganti (00000029) dan menambah portal_ganti_jemaah.
-- imamPatut / bilalPatut = { nama, tanda, urus }: yang sepatutnya mengganti tetapi tidak datang; yang mengisi tempatnya disimpan seperti biasa.
-- Had tambahan (yang lain kekal seperti 00000029):
--   "tidak datang" hanya bagi penggantian yang ditanda SEBELUM waktunya (selepas itu ia rekod kehadiran), dan hanya selepas waktunya bermula ·
--   jemaah direkod oleh bilal yang bertugas waktu itu (imam sahaja) atau pengerusi, semalam dan hari ini, selepas waktunya bermula.
-- Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

-- Sempadan kasar: lebih awal sedikit daripada 15 minit sebelum azan paling awal di Muar sepanjang tahun (sama dalam gantiSendiri.js)
create or replace function public._mula_waktu(s jsonb)
 returns timestamptz language sql stable set search_path = public, pg_temp
as $function$
  select ((s ->> 'tarikh') || ' ' || case s ->> 'waktu' when 'Subuh' then '05:10' when 'Zohor' then '12:30' when 'Asar' then '15:30' when 'Maghrib' then '18:30' else '19:40' end)::timestamp at time zone 'Asia/Kuala_Lumpur'
$function$;

-- Penggantian yang ditanda sendiri sebelum waktunya, dan belum ditanda tidak datang
create or replace function public._janji_sahaja(s jsonb, p text, mula timestamptz)
 returns boolean language sql stable set search_path = public, pg_temp
as $function$
  select coalesce(s ->> p <> s ->> (p || 'Asal') and not s ? (p || 'Patut') and s -> (p || 'Tanda') ->> 'oleh' = s ->> p and (s -> (p || 'Tanda') ->> 'pada')::timestamptz < mula, false)
$function$;

revoke all on function public._mula_waktu(jsonb) from public, anon, authenticated;
revoke all on function public._janji_sahaja(jsonb, text, timestamptz) from public, anon, authenticated;

create or replace function public.portal_ganti(p_token uuid, p_pin text, p_bulan_id uuid, p_slot_id text, p_peranan text, p_batal boolean default false)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; tim jsonb; laluan text[]; s jsonb; v_status text := 'ok';
  asal text; kini text; lawan text; hari_ini text := to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD'); semalam text := to_char(now() at time zone 'Asia/Kuala_Lumpur' - interval '1 day', 'YYYY-MM-DD'); bergiliran boolean; segiliran boolean;
  tanda text := p_peranan || 'Tanda'; urus text := p_peranan || 'Urus'; patut text := p_peranan || 'Patut'; janji boolean; mula timestamptz;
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

  bergiliran := coalesce(v_nama in (tim ->> 'imam1', tim ->> 'imam2', tim ->> 'imam3', tim ->> 'bilal1', tim ->> 'bilal2', tim ->> 'bilal3'), false);
  segiliran := coalesce(v_nama in (tim ->> (p_peranan || '1'), tim ->> (p_peranan || '2'), tim ->> (p_peranan || '3')), false);

  mula := public._mula_waktu(s);
  janji := public._janji_sahaja(s, p_peranan, mula);

  if coalesce(s ->> 'tarikh', '') < semalam then
    v_status := 'luar_masa';
  elsif coalesce(asal, '') = '' then
    v_status := 'tidak_boleh';
  elsif p_batal then
    if kini <> asal and s -> tanda ->> 'oleh' = v_nama then
      if s ? patut then -- kembali kepada pengganti yang ditanda tidak datang
        s := ((s - tanda - urus - patut) || jsonb_build_object(p_peranan, s -> patut -> 'nama'))
             || jsonb_strip_nulls(jsonb_build_object(tanda, s -> patut -> 'tanda', urus, s -> patut -> 'urus'));
      else
        s := (s - tanda - urus) || jsonb_build_object(p_peranan, asal);
      end if;
    elsif kini <> asal then
      v_status := 'tidak_boleh';
    end if;
  elsif kini <> asal and kini = v_nama then
    null; -- sudah ditanda
  elsif kini <> asal and not janji then
    v_status := 'sudah_diganti';
  elsif kini <> asal and now() < mula then
    v_status := 'luar_masa';
  else
    if asal = v_nama or (v_nama = tim ->> 'pengerusi'
         or ((bergiliran or (p_peranan = 'bilal' and v_nama = tim ->> 'noja')) and (case p_peranan when 'imam' then segiliran or lawan = v_nama else lawan is distinct from v_nama end))) is not true then
      v_status := 'tidak_boleh';
    else
      if janji then s := s || jsonb_build_object(patut, jsonb_strip_nulls(jsonb_build_object('nama', kini, 'tanda', s -> tanda, 'urus', s -> urus))); else s := s - patut; end if;
      s := (s - urus) || jsonb_build_object(p_peranan, v_nama, p_peranan || 'Tanda', jsonb_build_object('oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')));
      if segiliran and s ->> 'tarikh' > hari_ini then
        s := s || jsonb_build_object(p_peranan || 'Urus', jsonb_build_object('cara', 'awal', 'bagi', v_nama, 'oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')));
      end if;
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

-- Jemaah yang mengisi tempat imam atau bilal. Nama boleh kosong. Dibatalkan melalui portal_ganti (p_batal) oleh orang yang merekodnya.
create or replace function public.portal_ganti_jemaah(p_token uuid, p_pin text, p_bulan_id uuid, p_slot_id text, p_peranan text, p_nama text default '')
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; tim jsonb; laluan text[]; s jsonb; v_status text := 'ok'; asal text; kini text; janji boolean; mula timestamptz;
  semalam text := to_char(now() at time zone 'Asia/Kuala_Lumpur' - interval '1 day', 'YYYY-MM-DD');
  jemaah text := coalesce(nullif(regexp_replace(trim(p_nama), '\s+', ' ', 'g'), ''), 'Jemaah');
  tanda text := p_peranan || 'Tanda'; urus text := p_peranan || 'Urus'; patut text := p_peranan || 'Patut';
begin
  if p_peranan is null or p_peranan not in ('imam', 'bilal') or length(jemaah) > 12 or jemaah ~ '["\\]' then return null; end if;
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
  mula := public._mula_waktu(s);
  janji := public._janji_sahaja(s, p_peranan, mula);

  if coalesce(s ->> 'tarikh', '') < semalam or now() < mula then
    v_status := 'luar_masa';
  elsif exists (select 1 from jsonb_each_text(tim) x where lower(x.value) = lower(jemaah)) then
    v_status := 'nama_pegawai';
  elsif coalesce(asal, '') = '' or kini = v_nama or (v_nama = tim ->> 'pengerusi' or (p_peranan = 'imam' and s ->> 'bilal' = v_nama)) is not true then
    v_status := 'tidak_boleh';
  elsif kini <> asal and not janji then
    v_status := 'sudah_diganti';
  else
    if janji then s := s || jsonb_build_object(patut, jsonb_strip_nulls(jsonb_build_object('nama', kini, 'tanda', s -> tanda, 'urus', s -> urus))); else s := s - patut; end if;
    s := (s - urus) || jsonb_build_object(p_peranan, jemaah, tanda, jsonb_build_object('oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')));
    update public.pegawai_bulan set data = jsonb_set(data, laluan, s), dikemas_pada = date_trunc('milliseconds', clock_timestamp()) where id = b.id returning * into b;
  end if;
  return json_build_object('status', v_status, 'bulan', json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data));
end;
$function$;

revoke all on function public.portal_ganti_jemaah(uuid, text, uuid, text, text, text) from public;
grant execute on function public.portal_ganti_jemaah(uuid, text, uuid, text, text, text) to anon, authenticated, service_role;

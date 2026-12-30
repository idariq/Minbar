-- "Tukar tugas": pegawai yang bergiliran merekod sendiri, melalui pautan peribadi, pertukaran tugas yang sudah dibincangkan dengan rakannya.
-- Tiada kelulusan pihak kedua; salah seorang boleh merekod dan salah seorang boleh membatalkannya.
-- Had (disemak di sini, bukan di telefon sahaja):
--   tugas sendiri sahaja · rakan yang bergiliran dalam peranan yang sama · bilangan waktu sama · bulan yang sama dan sudah dikunci ·
--   waktu yang belum tiba · waktu yang sudah diganti orang lain tidak boleh ditukar.
-- Rancangan (imamAsal / bilalAsal) turut bertukar, dan tukaran disimpan dalam data.tukaran = [{ id, peranan, a, b, slotA, slotB, oleh, pada }].
-- Perlu 00000017 dijalankan dahulu. Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create or replace function public.portal_tukar(p_token uuid, p_pin text, p_bulan_id uuid, p_peranan text default null, p_dengan text default null, p_beri text[] default null, p_ambil text[] default null, p_batal text default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; tim jsonb; t jsonb; ke int; tukaran jsonb; baharu jsonb; v_status text := 'ok';
  p text := p_peranan; beri text[] := p_beri; ambil text[] := p_ambil; milik_beri text; milik_ambil text; n int; sah int; lewat int;
  kini_my timestamp := now() at time zone 'Asia/Kuala_Lumpur';
begin
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;
  select a.pegawai into v_nama from public.akses_portal a where a.token = p_token and a.aktif;
  if coalesce(v_nama, '') = '' then return null; end if;

  -- Baris bulan dikunci sehingga selesai, jadi dua orang yang menekan serentak tidak saling menimpa
  select * into b from public.pegawai_bulan where id = p_bulan_id and bulan >= '2027-01' and data ->> 'dikunci' is not null for update;
  if not found then return null; end if;
  tim := coalesce(b.data -> 'tim', '{"imam1":"Firdaus","imam2":"Haziq","imam3":"Hazim","bilal1":"Yusof","bilal2":"Tussin","bilal3":"Hazim","noja":"Adris","pengerusi":"Asri"}'::jsonb);
  tukaran := coalesce(b.data -> 'tukaran', '[]');

  if p_batal is not null then
    select x.isi, x.no into t, ke from jsonb_array_elements(tukaran) with ordinality x(isi, no) where x.isi ->> 'id' = p_batal limit 1;
    if t is null then
      v_status := 'berubah';
    elsif v_nama not in (t ->> 'a', t ->> 'b') then
      v_status := 'tidak_boleh';
    else
      p := t ->> 'peranan';
      select array_agg(x) into beri from jsonb_array_elements_text(t -> 'slotA') x;
      select array_agg(x) into ambil from jsonb_array_elements_text(t -> 'slotB') x;
      -- Kini slotA milik b dan slotB milik a
      milik_beri := t ->> 'b'; milik_ambil := t ->> 'a';
      -- Sudah ditukar sekali lagi selepas itu: tukaran yang terbaru perlu dibatalkan dahulu
      if exists (select 1 from jsonb_array_elements(tukaran) with ordinality x(isi, no), jsonb_array_elements_text((x.isi -> 'slotA') || (x.isi -> 'slotB')) s
                 where x.no > ke and x.isi ->> 'peranan' = p and s = any (beri || ambil)) then v_status := 'berubah'; end if;
    end if;
  else
    milik_beri := v_nama; milik_ambil := p_dengan;
    n := cardinality(beri);
    if p is null or p not in ('imam', 'bilal') or p_dengan is null or p_dengan = v_nama or coalesce(n, 0) not between 1 and 5 or cardinality(ambil) is distinct from n
       or (v_nama in (tim ->> (p || '1'), tim ->> (p || '2'), tim ->> (p || '3'))) is not true
       or (p_dengan in (tim ->> (p || '1'), tim ->> (p || '2'), tim ->> (p || '3'))) is not true then
      v_status := 'tidak_boleh';
    end if;
  end if;

  if v_status = 'ok' then
    -- Setiap waktu mesti wujud sekali, masih dipegang oleh pemiliknya sendiri, dan belum tiba (sempadan kasar: selepas azan paling lewat di Muar sepanjang tahun)
    select count(distinct s ->> 'id') filter (where s ->> p = m.nama and s ->> (p || 'Asal') = m.nama),
           count(*) filter (where s ->> 'tarikh' < to_char(kini_my, 'YYYY-MM-DD') or (s ->> 'tarikh' = to_char(kini_my, 'YYYY-MM-DD')
             and kini_my::time > case s ->> 'waktu' when 'Subuh' then '06:20' when 'Zohor' then '13:35' when 'Asar' then '16:55' when 'Maghrib' then '19:35' else '20:50' end::time))
      into sah, lewat
      from jsonb_path_query(b.data, '$.minggu[*].slots[*]') s
      join lateral (select milik_beri nama where s ->> 'id' = any (beri) union all select milik_ambil where s ->> 'id' = any (ambil)) m on true;
    if sah <> cardinality(beri) + cardinality(ambil) then v_status := 'berubah';
    elsif lewat > 0 then v_status := 'luar_masa';
    end if;
  end if;

  if v_status = 'ok' then
    select jsonb_set(b.data, '{minggu}', jsonb_agg(m.isi || jsonb_build_object('slots', (
        select coalesce(jsonb_agg(s.isi || case
            when s.isi ->> 'id' = any (beri) then jsonb_build_object(p, milik_ambil, p || 'Asal', milik_ambil)
            when s.isi ->> 'id' = any (ambil) then jsonb_build_object(p, milik_beri, p || 'Asal', milik_beri)
            else '{}'::jsonb end order by s.ke), '[]'::jsonb)
        from jsonb_array_elements(coalesce(m.isi -> 'slots', '[]'::jsonb)) with ordinality s(isi, ke))) order by m.ke))
      into baharu
      from jsonb_array_elements(b.data -> 'minggu') with ordinality m(isi, ke);
    if p_batal is not null then
      tukaran := tukaran - (ke - 1);
    else
      tukaran := tukaran || jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'peranan', p, 'a', v_nama, 'b', p_dengan, 'slotA', to_jsonb(beri), 'slotB', to_jsonb(ambil),
        'oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')));
    end if;
    baharu := case when tukaran = '[]'::jsonb then baharu - 'tukaran' else jsonb_set(baharu, '{tukaran}', tukaran) end;
    update public.pegawai_bulan set data = baharu, dikemas_pada = date_trunc('milliseconds', clock_timestamp()) where id = b.id returning * into b;
  end if;
  return json_build_object('status', v_status, 'bulan', json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data));
end;
$function$;

revoke all on function public.portal_tukar(uuid, text, uuid, text, text, text[], text[], text) from public;
grant execute on function public.portal_tukar(uuid, text, uuid, text, text, text[], text[], text) to anon, authenticated, service_role;

-- "Tidak dapat bertugas": pegawai yang bergiliran menanda, melalui pautan peribadi, waktu yang dia tidak dapat bertugas bulan ini atau bulan hadapan.
-- Imam 1 / Bilal 1 yang mengisi jadual melihat tandaan itu, dan pelayan tidak menerima nama tersebut pada waktu itu.
--   Boleh ditanda sebelum jadual bulan itu dibuka, sehingga semua bahagian pegawai itu ditanda siap atau jadual dikunci · mulai esok sahaja.
--   Waktu dalam bahagian yang sudah siap dan sudah memegang namanya tidak boleh ditanda (dia perlu berbincang dahulu).
--   Bahagian tidak boleh ditanda siap selagi ada nama pada waktu yang orangnya tidak dapat bertugas.
--   Pentadbir melihat tandaan yang sama; paparannya memberi amaran sahaja.
-- Perlu 00000016, 00000021 dan 00000024 dijalankan dahulu. Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create table if not exists public.pegawai_tidak_dapat (
  nama   text not null, -- nama magnet
  tarikh date not null,
  waktu  text[] not null check (cardinality(waktu) between 1 and 5 and waktu <@ array['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak']),
  pada   timestamptz not null default now(),
  primary key (nama, tarikh)
);
alter table public.pegawai_tidak_dapat enable row level security;
drop policy if exists "admin_penuh" on public.pegawai_tidak_dapat;
create policy "admin_penuh" on public.pegawai_tidak_dapat for all to authenticated using (true) with check (true);
revoke all on table public.pegawai_tidak_dapat from anon;
grant select, insert, update, delete on table public.pegawai_tidak_dapat to authenticated, service_role;

-- Tukar nama magnet (00000024) mengubah akses_portal.pegawai; tandaan orang itu turut bertukar
create or replace function public._tidak_dapat_ikut_nama()
 returns trigger
 language plpgsql
 security definer
 set search_path = public, pg_temp
as $function$
begin
  if coalesce(old.pegawai, '') <> '' and coalesce(new.pegawai, '') <> '' and old.pegawai <> new.pegawai then
    delete from public.pegawai_tidak_dapat b where b.nama = new.pegawai and exists (select 1 from public.pegawai_tidak_dapat l where l.nama = old.pegawai and l.tarikh = b.tarikh);
    update public.pegawai_tidak_dapat set nama = new.pegawai where nama = old.pegawai;
  end if;
  return new;
end;
$function$;
revoke all on function public._tidak_dapat_ikut_nama() from public, anon, authenticated;
drop trigger if exists tidak_dapat_ikut_nama on public.akses_portal;
create trigger tidak_dapat_ikut_nama after update of pegawai on public.akses_portal for each row execute function public._tidak_dapat_ikut_nama();

-- Pemegang jawatan sebulan: salinan dalam jadual bulan itu, atau dikira daripada pertukaran jika jadualnya belum dibuka
create or replace function public._tim_bulan(p_bulan text)
 returns jsonb
 language plpgsql
 stable
 set search_path = public, pg_temp
as $function$
declare asal constant jsonb := '{"imam1":"Firdaus","imam2":"Haziq","imam3":"Hazim","bilal1":"Yusof","bilal2":"Tussin","bilal3":"Hazim","noja":"Adris","pengerusi":"Asri"}';
  d jsonb; tim jsonb := asal; x jsonb;
begin
  select data into d from public.pegawai_bulan where bulan = p_bulan;
  if found then return coalesce(d -> 'tim', asal); end if;
  for x in select t.isi from public.tetapan s, jsonb_array_elements(coalesce(s.pertukaran_pegawai, '[]')) with ordinality t(isi, ke) where s.id = true order by t.isi ->> 'mula', t.ke loop
    if x ->> 'mula' <= p_bulan and asal ? (x ->> 'jawatan') then tim := tim || jsonb_build_object(x ->> 'jawatan', x -> 'nama'); end if;
  end loop;
  return tim;
end;
$function$;
revoke all on function public._tim_bulan(text) from public, anon, authenticated;

-- Tandaan pegawai yang bergiliran dalam peranan itu, untuk orang yang mengisi jadual: [{ nama, tarikh, waktu }]
create or replace function public._tidak_dapat(p_bulan text, p_data jsonb, p_peranan text[])
 returns json
 language sql
 stable
 set search_path = public, pg_temp
as $function$
  select coalesce(json_agg(json_build_object('nama', t.nama, 'tarikh', to_char(t.tarikh, 'YYYY-MM-DD'), 'waktu', t.waktu) order by t.tarikh, t.nama), '[]'::json)
  from public.pegawai_tidak_dapat t
  where to_char(t.tarikh, 'YYYY-MM') = p_bulan
    and exists (select 1 from unnest(p_peranan) p, generate_series(1, 3) n
                where t.nama = coalesce(p_data -> 'tim', '{"imam1":"Firdaus","imam2":"Haziq","imam3":"Hazim","bilal1":"Yusof","bilal2":"Tussin","bilal3":"Hazim"}'::jsonb) ->> (p || n));
$function$;
revoke all on function public._tidak_dapat(text, jsonb, text[]) from public, anon, authenticated;

-- Baca (p_bulan kosong) atau simpan tandaan sendiri bagi satu bulan. p_tanda = { "2027-02-04": ["Isyak"], … } menggantikan semua tandaan bulan itu mulai esok.
-- Pulangan: { status, bulan: [{ bulan, peranan, ketua: { imam, bilal }, tanda }] }, hanya bulan yang masih boleh ditanda.
create or replace function public.portal_tidak_dapat(p_token uuid, p_pin text default null, p_bulan text default null, p_tanda jsonb default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; v_nama text; v_status text := 'ok'; hari date := (now() at time zone 'Asia/Kuala_Lumpur')::date; bl text; d jsonb; tim jsonb; v_peranan text[]; hasil jsonb := '[]'; kena text;
begin
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;
  select a.pegawai into v_nama from public.akses_portal a where a.token = p_token and a.aktif;
  if coalesce(v_nama, '') = '' then return null; end if;

  for bl in select to_char(date_trunc('month', hari) + make_interval(months => n), 'YYYY-MM') from generate_series(0, 1) n order by 1 loop
    continue when bl < '2027-01' or to_char(hari + 1, 'YYYY-MM') > bl;
    d := null;
    -- Baris bulan dikunci semasa menyimpan, supaya tidak berselisih dengan orang yang sedang mengisi jadual
    if bl = p_bulan then select data into d from public.pegawai_bulan where bulan = bl for update;
    else select data into d from public.pegawai_bulan where bulan = bl; end if;
    tim := public._tim_bulan(bl);
    select coalesce(array_agg(p), '{}') into v_peranan from unnest(array['imam', 'bilal']) p where v_nama in (tim ->> (p || '1'), tim ->> (p || '2'), tim ->> (p || '3'));
    if cardinality(v_peranan) = 0 or d ->> 'dikunci' is not null or not exists (select 1 from unnest(v_peranan) p where not coalesce(d -> 'siap', '{}') ? p) then
      if bl = p_bulan then v_status := 'tutup'; end if;
      continue;
    end if;

    if bl = p_bulan and p_tanda is not null then
      if jsonb_typeof(p_tanda) <> 'object' or exists (
          select 1 from jsonb_each(p_tanda) x
          where jsonb_typeof(x.value) <> 'array' or jsonb_array_length(x.value) not between 1 and 5
             or not x.value <@ '["Subuh","Zohor","Asar","Maghrib","Isyak"]'::jsonb
             or x.key not in (select to_char(h, 'YYYY-MM-DD') from generate_series((bl || '-01')::date, (bl || '-01')::date + interval '1 month - 1 day', interval '1 day') h)) then
        return json_build_object('status', 'tidak_boleh');
      end if;
      -- Hanya waktu yang baru ditanda disemak: namanya mungkin sudah ada dalam bahagian yang siap
      select (s ->> 'tarikh') || ' ' || (s ->> 'waktu') into kena
        from unnest(v_peranan) p, jsonb_path_query(coalesce(d, '{}'), '$.minggu[*].slots[*]') s
        where coalesce(d -> 'siap', '{}') ? p and s ->> p = v_nama and s ->> 'tarikh' > to_char(hari, 'YYYY-MM-DD')
          and p_tanda -> (s ->> 'tarikh') ? (s ->> 'waktu')
          and not exists (select 1 from public.pegawai_tidak_dapat t where t.nama = v_nama and to_char(t.tarikh, 'YYYY-MM-DD') = s ->> 'tarikh' and s ->> 'waktu' = any (t.waktu))
        order by 1 limit 1;
      if kena is not null then
        v_status := 'sudah_siap';
      else
        delete from public.pegawai_tidak_dapat t where t.nama = v_nama and t.tarikh > hari and to_char(t.tarikh, 'YYYY-MM') = bl and not p_tanda ? to_char(t.tarikh, 'YYYY-MM-DD');
        insert into public.pegawai_tidak_dapat as t (nama, tarikh, waktu)
          select v_nama, x.key::date, array(select w from unnest(array['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak']) with ordinality u(w, ke) where x.value ? w order by ke)
          from jsonb_each(p_tanda) x where x.key > to_char(hari, 'YYYY-MM-DD')
          on conflict (nama, tarikh) do update set waktu = excluded.waktu, pada = now() where t.waktu is distinct from excluded.waktu;
      end if;
    end if;

    hasil := hasil || jsonb_build_array(jsonb_build_object('bulan', bl, 'peranan', to_jsonb(v_peranan), 'ketua', jsonb_build_object('imam', tim -> 'imam1', 'bilal', tim -> 'bilal1'),
      'tanda', (select coalesce(jsonb_object_agg(to_char(t.tarikh, 'YYYY-MM-DD'), to_jsonb(t.waktu)), '{}') from public.pegawai_tidak_dapat t where t.nama = v_nama and to_char(t.tarikh, 'YYYY-MM') = bl)));
  end loop;
  return json_build_object('status', case when p_bulan is not null and v_status = 'ok' and not hasil @> jsonb_build_array(jsonb_build_object('bulan', p_bulan)) then 'tutup' else v_status end, 'bulan', hasil, 'kena', kena);
end;
$function$;

-- Sama seperti 00000020, ditambah `tidakDapat`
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
  return (select coalesce(json_agg(json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data, 'peranan', to_json(public._peranan_isi(b.data, v_nama)),
            'tidakDapat', public._tidak_dapat(b.bulan, b.data, public._peranan_isi(b.data, v_nama))) order by b.bulan), '[]'::json)
          from public.pegawai_bulan b
          where b.bulan >= '2027-01' and b.bulan >= to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM')
            and b.data ->> 'dikunci' is null and cardinality(public._peranan_isi(b.data, v_nama)) > 0);
end;
$function$;

-- Sama seperti 00000021, ditambah semakan tidak dapat bertugas: nama pada waktu itu tidak disimpan (status `tidak_dapat`), isian lain tetap disimpan
create or replace function public.portal_isi_simpan(p_token uuid, p_pin text, p_bulan_id uuid, p_isi jsonb, p_siap boolean default false)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; v_peranan text[]; p text; tim jsonb; baharu jsonb; tanda jsonb; pernah jsonb; penuh boolean; bersih jsonb; v_status text := 'ok';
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

  for p in select jsonb_object_keys(p_isi) loop
    select coalesce(jsonb_object_agg(x.key, x.value), '{}') into bersih from jsonb_each(p_isi -> p) x
      where not exists (select 1 from jsonb_path_query(b.data, '$.minggu[*].slots[*]') s join public.pegawai_tidak_dapat t
                          on t.nama = x.value #>> '{}' and to_char(t.tarikh, 'YYYY-MM-DD') = s ->> 'tarikh' and s ->> 'waktu' = any (t.waktu) where s ->> 'id' = x.key);
    if bersih <> p_isi -> p then v_status := 'tidak_dapat'; p_isi := jsonb_set(p_isi, array[p], bersih); end if;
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
    -- Ditanda selepas namanya diletakkan: perlu ditukar dahulu
    if p_siap is true and penuh and exists (select 1 from jsonb_path_query(baharu, '$.minggu[*].slots[*]') s join public.pegawai_tidak_dapat t
         on t.nama = s ->> p and to_char(t.tarikh, 'YYYY-MM-DD') = s ->> 'tarikh' and s ->> 'waktu' = any (t.waktu)
         where t.tarikh >= (now() at time zone 'Asia/Kuala_Lumpur')::date) then
      v_status := 'tidak_dapat'; penuh := false;
    end if;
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
  return json_build_object('status', v_status, 'bulan', json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data, 'peranan', to_json(v_peranan),
    'tidakDapat', public._tidak_dapat(b.bulan, b.data, v_peranan)));
end;
$function$;

revoke all on function public.portal_tidak_dapat(uuid, text, text, jsonb) from public;
grant execute on function public.portal_tidak_dapat(uuid, text, text, jsonb) to anon, authenticated, service_role;

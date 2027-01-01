-- Log perubahan jadual imam dan bilal, untuk biro: siapa mengubah apa, dan bila. Direkod oleh pangkalan data sendiri setiap kali jadual disimpan,
-- jadi perubahan melalui pautan pegawai dan aplikasi biro turut direkod, termasuk pembatalan. Bermula dari hari SQL ini dijalankan.
--   Selepas dikunci: tukar tugas, ganti, tidak datang, jawapan "dimaklumkan awal", dan pembatalannya · sebelum dikunci: bahagian ditanda siap atau dibuka semula ·
--   kunci dan buka semula · tandaan "tidak dapat bertugas" yang disimpan oleh pegawai. Isian satu per satu semasa merancang tidak direkod.
-- Hanya pengguna yang log masuk boleh membaca; tiada sesiapa boleh menulis, mengubah atau memadam melalui aplikasi. Jika log gagal ditulis, jadual tetap disimpan.
-- Perlu 00000017, 00000023 dan 00000027 dijalankan dahulu. Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create table if not exists public.pegawai_log (
  id       bigint generated always as identity primary key,
  bulan    text not null,
  oleh     text not null,                  -- nama magnet pemegang pautan, "Biro" atau "Sistem"
  biro     boolean not null default false, -- bukan melalui pautan pegawai
  jenis    text not null,                  -- kunci | buka | nama | siap | siap_batal | tukar | tukar_batal | ganti | ganti_batal | tidak_datang | tidak_datang_batal | urus | tanda
  butiran  jsonb not null default '{}',
  pada     timestamptz not null default now()
);
create index if not exists pegawai_log_bulan on public.pegawai_log (bulan, id desc);
alter table public.pegawai_log enable row level security;
drop policy if exists "admin_baca" on public.pegawai_log;
create policy "admin_baca" on public.pegawai_log for select to authenticated using (true);
revoke all on table public.pegawai_log from public, anon, authenticated;
grant select on table public.pegawai_log to authenticated, service_role;

-- Sama seperti 00000023, ditambah nama pemegang pautan untuk log
create or replace function public._portal_semak(p_token uuid, p_pin text, p_skop text, out v_nama text, out v_skop text[], out v_status text)
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare r public.akses_portal;
begin
  select * into r from public.akses_portal where token = p_token and aktif;
  if not found then v_status := 'tidak_sah'; return; end if;

  if r.pin_hash is not null then
    if r.cuba_gagal >= 5 then v_status := 'terkunci'; return; end if;
    if p_pin is null or p_pin = '' then v_status := 'perlu_pin'; return; end if;
    if crypt(p_pin, r.pin_hash) <> r.pin_hash then
      update public.akses_portal set cuba_gagal = cuba_gagal + 1 where id = r.id;
      v_status := case when r.cuba_gagal + 1 >= 5 then 'terkunci' else 'pin_salah' end;
      return;
    end if;
    if r.cuba_gagal > 0 then update public.akses_portal set cuba_gagal = 0 where id = r.id; end if;
  end if;

  if p_skop is not null and not (p_skop = any (r.skop)) then v_status := 'tidak_sah'; return; end if;

  -- Biro yang sedang log masuk (cth. "Lihat seperti …") tidak dikira sebagai dibuka oleh penerimanya
  if coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') <> 'authenticated'
    and (r.terakhir_guna is null or r.terakhir_guna < now() - interval '1 minute') then
    update public.akses_portal set terakhir_guna = now() where id = r.id;
  end if;
  perform set_config('minbar.pegawai', coalesce(r.pegawai, ''), true); -- sehingga transaksi ini tamat; dibaca oleh log di bawah
  v_nama := r.nama; v_skop := r.skop; v_status := 'ok';
end;
$function$;
revoke all on function public._portal_semak(uuid, text, text) from public, anon, authenticated;

create or replace function public._log_oleh(out oleh text, out biro boolean)
 language sql stable set search_path = public, pg_temp
as $function$
  select coalesce(p, case when coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'authenticated' then 'Biro' else 'Sistem' end), p is null
  from (select nullif(current_setting('minbar.pegawai', true), '') p) x
$function$;

create or replace function public._log_pegawai_bulan()
 returns trigger
 language plpgsql
 security definer
 set search_path = public, pg_temp
as $function$
declare o jsonb := old.data; n jsonb := new.data; w record; p text; t0 jsonb; t1 jsonb;
begin
  if new.bulan < '2027-01' or o is not distinct from n then return null; end if;
  select * into w from public._log_oleh();

  if (o ->> 'dikunci' is null) <> (n ->> 'dikunci' is null) then
    insert into public.pegawai_log (bulan, oleh, biro, jenis) values (new.bulan, w.oleh, w.biro, case when n ->> 'dikunci' is null then 'buka' else 'kunci' end);
    return null;
  end if;
  -- Pertukaran orang atau nama magnet mengubah nama di seluruh jadual: satu baris sahaja
  if o -> 'tim' is distinct from n -> 'tim' then
    if o ? 'tim' then insert into public.pegawai_log (bulan, oleh, biro, jenis) values (new.bulan, w.oleh, w.biro, 'nama'); end if;
    return null;
  end if;

  if n ->> 'dikunci' is null then
    foreach p in array array['imam', 'bilal'] loop
      if coalesce(o -> 'siap', '{}') ? p <> coalesce(n -> 'siap', '{}') ? p then
        insert into public.pegawai_log (bulan, oleh, biro, jenis, butiran)
          values (new.bulan, w.oleh, w.biro, case when coalesce(n -> 'siap', '{}') ? p then 'siap' else 'siap_batal' end, jsonb_build_object('peranan', p));
      end if;
    end loop;
    return null;
  end if;

  -- Tukaran yang baru atau dibuang: { peranan, a, b, bahagian: [{ tarikh, waktu, asal, kini }] } (asal dan kini seperti selepas ditukar)
  t0 := coalesce(o -> 'tukaran', '[]'); t1 := coalesce(n -> 'tukaran', '[]');
  insert into public.pegawai_log (bulan, oleh, biro, jenis, butiran)
    select new.bulan, w.oleh, w.biro, x.jenis, jsonb_build_object('peranan', x.t ->> 'peranan', 'a', x.t ->> 'a', 'b', x.t ->> 'b', 'bahagian', (
        select jsonb_agg(jsonb_build_object('tarikh', h.tarikh, 'waktu', h.waktu, 'asal', h.asal, 'kini', h.kini) order by h.tarikh, h.asal) from (
          select s ->> 'tarikh' tarikh, k.asal, k.kini, jsonb_agg(s -> 'waktu' order by array_position(array['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak'], s ->> 'waktu')) waktu
          from jsonb_path_query(n, '$.minggu[*].slots[*]') s
          join (values ('slotA', x.t ->> 'a', x.t ->> 'b'), ('slotB', x.t ->> 'b', x.t ->> 'a')) k(kunci, asal, kini) on x.t -> k.kunci ? (s ->> 'id')
          group by 1, 2, 3) h))
    from (select 'tukar' jenis, t from jsonb_array_elements(t1) t where not exists (select 1 from jsonb_array_elements(t0) l where l ->> 'id' = t ->> 'id')
          union all select 'tukar_batal', t from jsonb_array_elements(t0) t where not exists (select 1 from jsonb_array_elements(t1) l where l ->> 'id' = t ->> 'id')) x;

  -- Penggantian: { peranan, tarikh, waktu: […], asal, pengganti, dahulu, patut, cara, jemaah }. Waktu yang rancangannya turut berubah ialah tukaran, sudah direkod di atas.
  insert into public.pegawai_log (bulan, oleh, biro, jenis, butiran)
    select new.bulan, w.oleh, w.biro, y.jenis, jsonb_strip_nulls(jsonb_build_object('peranan', y.p, 'tarikh', y.tarikh, 'waktu', jsonb_agg(y.waktu order by y.ke), 'asal', y.asal,
        'pengganti', y.pengganti, 'dahulu', y.dahulu, 'patut', y.patut, 'cara', y.cara,
        'jemaah', case when n ? 'tim' and not exists (select 1 from jsonb_each_text(n -> 'tim') m where m.value = y.pengganti) then true end))
    from (
      select z.p, z.tarikh, z.waktu, z.ke, z.asal, j.jenis,
        case when j.jenis = 'ganti_batal' then z.n0 when j.jenis = 'urus' then coalesce(z.q1, z.n1) else z.n1 end pengganti,
        case when j.jenis in ('ganti', 'tidak_datang') and z.n0 not in (z.asal, z.n1, coalesce(z.q1, '')) then z.n0 end dahulu,
        case j.jenis when 'tidak_datang' then z.q1 when 'tidak_datang_batal' then z.q0 end patut,
        case when j.jenis = 'urus' then z.c1 end cara
      from (
        select k p, b ->> 'tarikh' tarikh, b ->> 'waktu' waktu, array_position(array['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak'], b ->> 'waktu') ke, b ->> (k || 'Asal') asal,
          a ->> k n0, b ->> k n1, a -> (k || 'Patut') ->> 'nama' q0, b -> (k || 'Patut') ->> 'nama' q1,
          coalesce(a -> (k || 'Patut') -> 'urus', a -> (k || 'Urus')) ->> 'cara' c0, coalesce(b -> (k || 'Patut') -> 'urus', b -> (k || 'Urus')) ->> 'cara' c1
        from jsonb_path_query(o, '$.minggu[*].slots[*]') a
        join jsonb_path_query(n, '$.minggu[*].slots[*]') b on a ->> 'id' = b ->> 'id' and a <> b
        cross join unnest(array['imam', 'bilal']) k
        where a ->> (k || 'Asal') = b ->> (k || 'Asal')
      ) z
      cross join lateral (select case
        when z.n0 is distinct from z.n1 or z.q0 is distinct from z.q1 then case
          when z.n1 = z.asal then 'ganti_batal'
          when z.q1 is distinct from z.q0 and z.q1 is not null then 'tidak_datang'
          when z.q0 is not null and z.q1 is null and z.n1 = z.q0 then 'tidak_datang_batal'
          else 'ganti' end
        when z.c1 is distinct from z.c0 and z.c1 is not null then 'urus' end jenis) j
      where j.jenis is not null
    ) y
    group by y.jenis, y.p, y.tarikh, y.asal, y.pengganti, y.dahulu, y.patut, y.cara
    order by y.tarikh, y.p desc;
  return null;
exception when others then
  raise warning 'Log perubahan tidak ditulis: %', sqlerrm; -- jadual tetap disimpan
  return null;
end;
$function$;

-- Tandaan "tidak dapat bertugas" oleh pegawai sendiri: satu baris log bagi satu simpanan. { tx, tanda: [{ tarikh, waktu }], buang: [tarikh] }
create or replace function public._log_tidak_dapat()
 returns trigger
 language plpgsql
 security definer
 set search_path = public, pg_temp
as $function$
declare w record; bl text; kunci text := case when tg_op = 'DELETE' then 'buang' else 'tanda' end; isi jsonb; v_id bigint;
begin
  select * into w from public._log_oleh();
  if w.biro then return null; end if;
  if tg_op = 'DELETE' then
    bl := to_char(old.tarikh, 'YYYY-MM'); isi := to_jsonb(to_char(old.tarikh, 'YYYY-MM-DD'));
  else
    if tg_op = 'UPDATE' then if new.waktu = old.waktu then return null; end if; end if;
    bl := to_char(new.tarikh, 'YYYY-MM'); isi := jsonb_build_object('tarikh', to_char(new.tarikh, 'YYYY-MM-DD'), 'waktu', new.waktu);
  end if;
  select id into v_id from public.pegawai_log where bulan = bl and jenis = 'tanda' and butiran ->> 'tx' = txid_current()::text order by id desc limit 1;
  if v_id is null then
    insert into public.pegawai_log (bulan, oleh, biro, jenis, butiran) values (bl, w.oleh, false, 'tanda', jsonb_build_object('tx', txid_current()::text, kunci, jsonb_build_array(isi)));
  else
    update public.pegawai_log set butiran = jsonb_set(butiran, array[kunci], coalesce(butiran -> kunci, '[]') || jsonb_build_array(isi)) where id = v_id;
  end if;
  return null;
exception when others then
  raise warning 'Log perubahan tidak ditulis: %', sqlerrm;
  return null;
end;
$function$;

revoke all on function public._log_oleh() from public, anon, authenticated;
revoke all on function public._log_pegawai_bulan() from public, anon, authenticated;
revoke all on function public._log_tidak_dapat() from public, anon, authenticated;

drop trigger if exists log_pegawai_bulan on public.pegawai_bulan;
create trigger log_pegawai_bulan after update of data on public.pegawai_bulan for each row execute function public._log_pegawai_bulan();
drop trigger if exists log_tidak_dapat on public.pegawai_tidak_dapat;
create trigger log_tidak_dapat after insert or update or delete on public.pegawai_tidak_dapat for each row execute function public._log_tidak_dapat();

notify pgrst, 'reload schema';

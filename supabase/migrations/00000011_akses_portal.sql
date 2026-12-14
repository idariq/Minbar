-- Akses Portal — pautan baca-sahaja berasingan untuk setiap penerima (ganti token Bendahari tunggal).
-- Setiap pautan: nama penerima, skop paparan (jadual / pegawai / bendahari), PIN pilihan (di-hash bcrypt),
-- boleh dibatalkan, rekod "terakhir dibuka", dan PIN dikunci selepas 5 percubaan salah.
-- Tiada akses tulis: semua data keluar melalui fungsi baca-sahaja di bawah (security definer).
-- Token Bendahari lama (`tetapan.bendahari_token` + get_laporan_bendahari) KEKAL berfungsi.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create extension if not exists pgcrypto;

create table if not exists public.akses_portal (
  id            uuid primary key default gen_random_uuid(),
  nama          text not null check (length(trim(nama)) > 0),
  token         uuid not null unique default gen_random_uuid(),
  skop          text[] not null default '{}' check (skop <@ array['jadual', 'pegawai', 'bendahari']::text[]),
  pin_hash      text,
  perlu_pin     boolean generated always as (pin_hash is not null) stored,
  aktif         boolean not null default true,
  cuba_gagal    int not null default 0,
  dicipta_pada  timestamptz not null default now(),
  terakhir_guna timestamptz
);

alter table public.akses_portal enable row level security;
drop policy if exists "admin_penuh" on public.akses_portal;
create policy "admin_penuh" on public.akses_portal for all to authenticated using (true) with check (true);
grant all on table public.akses_portal to authenticated, service_role;
-- pin_hash tidak boleh dibaca walaupun oleh klien admin
revoke all on table public.akses_portal from anon;
revoke select on table public.akses_portal from authenticated;
grant select (id, nama, token, skop, perlu_pin, aktif, cuba_gagal, dicipta_pada, terakhir_guna) on public.akses_portal to authenticated;

-- ── Pembantu dalaman: semak token + PIN + skop. Tidak boleh dipanggil terus oleh klien. ──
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

  if r.terakhir_guna is null or r.terakhir_guna < now() - interval '1 minute' then
    update public.akses_portal set terakhir_guna = now() where id = r.id;
  end if;
  v_nama := r.nama; v_skop := r.skop; v_status := 'ok';
end;
$function$;
revoke all on function public._portal_semak(uuid, text, text) from public, anon, authenticated;

-- ── Buka portal: pulangkan status + nama + skop (tiada data kandungan) ──
create or replace function public.portal_buka(p_token uuid, p_pin text default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare r record;
begin
  select * into r from public._portal_semak(p_token, p_pin, null);
  if r.v_status = 'ok' then
    return json_build_object('status', 'ok', 'nama', r.v_nama, 'skop', to_json(r.v_skop));
  end if;
  return json_build_object('status', r.v_status);
end;
$function$;

-- ── Jadual kuliah (tanpa data kewangan: kadar, sarapan, agihan, baki) ──
create or replace function public.portal_jadual(p_token uuid, p_pin text default null, p_bulan_id uuid default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare r record;
begin
  select * into r from public._portal_semak(p_token, p_pin, 'jadual');
  if r.v_status <> 'ok' then return null; end if;

  if p_bulan_id is null then
    return (select coalesce(json_agg(row_to_json(t) order by t.bulan desc), '[]'::json)
            from (select id, bulan, label from public.biro_bulan) t);
  end if;

  return (
    select json_build_object(
      'id', b.id, 'bulan', b.bulan, 'label', b.label,
      'data', jsonb_build_object(
        'masjid', b.data -> 'masjid',
        'minggu', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', m.elem -> 'id', 'label', m.elem -> 'label',
            'slots', coalesce((
              select jsonb_agg(s.elem - 'kadar' - 'sarapan' order by s.ord)
              from jsonb_array_elements(coalesce(m.elem -> 'slots', '[]'::jsonb)) with ordinality as s(elem, ord)
              where coalesce((s.elem ->> 'kewanganSahaja')::boolean, false) = false
            ), '[]'::jsonb)
          ) order by m.ord)
          from jsonb_array_elements(coalesce(b.data -> 'minggu', '[]'::jsonb)) with ordinality as m(elem, ord)
        ), '[]'::jsonb)
      )
    )
    from public.biro_bulan b where b.id = p_bulan_id
  );
end;
$function$;

-- ── Jadual pegawai ──
create or replace function public.portal_pegawai(p_token uuid, p_pin text default null, p_bulan_id uuid default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare r record;
begin
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;

  if p_bulan_id is null then
    return (select coalesce(json_agg(row_to_json(t) order by t.bulan desc), '[]'::json)
            from (select id, bulan, label from public.pegawai_bulan) t);
  end if;
  return (select json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data)
          from public.pegawai_bulan b where b.id = p_bulan_id);
end;
$function$;

-- ── Laporan kewangan (bentuk sama dengan get_laporan_bendahari) ──
create or replace function public.portal_bendahari(p_token uuid, p_pin text default null, p_bulan_id uuid default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare r record;
begin
  select * into r from public._portal_semak(p_token, p_pin, 'bendahari');
  if r.v_status <> 'ok' then return null; end if;

  if p_bulan_id is not null then
    return (select row_to_json(b) from public.biro_bulan b where b.id = p_bulan_id);
  end if;
  return (select coalesce(json_agg(row_to_json(t) order by t.bulan desc), '[]'::json)
          from (select id, bulan, label from public.biro_bulan) t);
end;
$function$;

grant execute on function public.portal_buka(uuid, text) to anon, authenticated;
grant execute on function public.portal_jadual(uuid, text, uuid) to anon, authenticated;
grant execute on function public.portal_pegawai(uuid, text, uuid) to anon, authenticated;
grant execute on function public.portal_bendahari(uuid, text, uuid) to anon, authenticated;

-- ── Pentadbir: cipta pautan / tetapkan PIN (PIN di-hash di pelayan; tidak pernah disimpan atau dibaca semula) ──
create or replace function public.portal_cipta(p_nama text, p_skop text[], p_pin text default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare v public.akses_portal;
begin
  if auth.uid() is null then raise exception 'Perlu log masuk'; end if;
  if p_nama is null or length(trim(p_nama)) = 0 then raise exception 'Nama diperlukan'; end if;
  if p_skop is null or cardinality(p_skop) = 0 then raise exception 'Pilih sekurang-kurangnya satu skop'; end if;
  if p_pin is not null and p_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN mesti 4 hingga 8 digit'; end if;
  insert into public.akses_portal (nama, skop, pin_hash)
    values (trim(p_nama), p_skop, case when p_pin is null then null else crypt(p_pin, gen_salt('bf')) end)
    returning * into v;
  return json_build_object('id', v.id, 'token', v.token);
end;
$function$;

create or replace function public.portal_tetap_pin(p_id uuid, p_pin text default null)
 returns void
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
begin
  if auth.uid() is null then raise exception 'Perlu log masuk'; end if;
  if p_pin is not null and p_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN mesti 4 hingga 8 digit'; end if;
  update public.akses_portal
     set pin_hash = case when p_pin is null then null else crypt(p_pin, gen_salt('bf')) end, cuba_gagal = 0
   where id = p_id;
end;
$function$;

revoke all on function public.portal_cipta(text, text[], text) from public, anon;
revoke all on function public.portal_tetap_pin(uuid, text) from public, anon;
grant execute on function public.portal_cipta(text, text[], text) to authenticated;
grant execute on function public.portal_tetap_pin(uuid, text) to authenticated;

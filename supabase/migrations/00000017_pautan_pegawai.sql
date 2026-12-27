-- Pautan peribadi imam, bilal dan noja: `pegawai` = nama pegawai seperti dalam jadual; NULL = pautan portal biasa.
-- Portal hanya memaparkan jadual imam dan bilal yang SUDAH DIKUNCI mulai Januari 2027 (rancangan tidak keluar dari pelayan).
-- Tiada data sedia ada diubah. Pautan sedia ada kekal berfungsi.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

alter table public.akses_portal add column if not exists pegawai text;
grant select (pegawai) on public.akses_portal to authenticated;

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
    return json_build_object('status', 'ok', 'nama', r.v_nama, 'skop', to_json(r.v_skop),
      'pegawai', (select a.pegawai from public.akses_portal a where a.token = p_token));
  end if;
  return json_build_object('status', r.v_status);
end;
$function$;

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
            from (select b.id, b.bulan, b.label from public.pegawai_bulan b
                  where b.bulan < '2027-01' or b.data ->> 'dikunci' is not null) t);
  end if;
  return (select json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data)
          from public.pegawai_bulan b
          where b.id = p_bulan_id and (b.bulan < '2027-01' or b.data ->> 'dikunci' is not null));
end;
$function$;

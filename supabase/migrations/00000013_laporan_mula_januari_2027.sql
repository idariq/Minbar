-- Laporan bendahari bermula Januari 2027: bulan sebelumnya disorokkan daripada kedua-dua pautan bendahari.
-- TIADA rekod dipadam atau diubah; pentadbir yang log masuk masih melihat semua bulan.
-- Selaraskan dengan BULAN_MULA_LAPORAN dalam src/biro/lejar.js. Selamat dijalankan berulang kali.

create or replace function public.get_laporan_bendahari(p_token text, p_bulan_id uuid default null)
 returns json
 language plpgsql
 security definer
 set search_path = public
as $function$
declare
  v_token text;
begin
  select bendahari_token into v_token from public.tetapan;
  if p_token is null or p_token <> v_token then
    return null;
  end if;

  if p_bulan_id is not null then
    return (select row_to_json(b) from public.biro_bulan b where b.id = p_bulan_id and b.bulan >= '2027-01');
  end if;

  return (
    select coalesce(json_agg(row_to_json(t) order by t.bulan desc), '[]'::json)
    from (select id, bulan, label from public.biro_bulan where bulan >= '2027-01') t
  );
end;
$function$;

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
    return (select row_to_json(b) from public.biro_bulan b where b.id = p_bulan_id and b.bulan >= '2027-01');
  end if;
  return (select coalesce(json_agg(row_to_json(t) order by t.bulan desc), '[]'::json)
          from (select id, bulan, label from public.biro_bulan where bulan >= '2027-01') t);
end;
$function$;

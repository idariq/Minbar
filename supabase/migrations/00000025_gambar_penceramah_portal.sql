-- Pautan Kuliah (termasuk Pengerusi) memaparkan gambar penceramah seperti dalam aplikasi.
-- Hanya nama dan gambar dihantar (kedua-duanya sudah ada pada poster); no. telefon dan butiran lain tidak dihantar.
-- Hanya portal_jadual (00000011) diganti; semakan token, PIN dan skop serta tapisan kewangan kekal sama.
-- Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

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
        'penceramah', coalesce((
          select jsonb_agg(jsonb_build_object('nama', p.nama, 'gambar_url', p.gambar_url) order by p.nama)
          from public.biro_penceramah p where coalesce(p.gambar_url, '') <> ''
        ), '[]'::jsonb),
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

revoke all on function public.portal_jadual(uuid, text, uuid) from public;
grant execute on function public.portal_jadual(uuid, text, uuid) to anon, authenticated;

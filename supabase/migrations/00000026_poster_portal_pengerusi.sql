-- Pautan Pengerusi boleh memuat turun poster kuliah dan jadual (WhatsApp, A2, Kuliah Asar, Qiamullail).
-- Fungsi baharu ini hanya memberi maklumat yang memang tercetak pada poster: masa kuliah, tetapan Ramadan (tanpa saguhati),
-- dan nama, gambar serta kitab penceramah. No. telefon dan kewangan tidak dihantar. Pautan lain menerima null.
-- Tiada data atau fungsi sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create or replace function public.portal_poster(p_token uuid, p_pin text default null)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record;
  t record;
  musim jsonb;
begin
  select * into r from public._portal_semak(p_token, p_pin, 'jadual');
  if r.v_status <> 'ok' or not (r.v_skop @> array['jadual', 'pegawai', 'bendahari']) then return null; end if;
  if not exists (select 1 from public.akses_portal a where a.token = p_token and a.pegawai is not null) then return null; end if;

  select masa_waktu, masa_program, musim_ramadan into t from public.tetapan limit 1;
  musim := t.musim_ramadan;
  if jsonb_typeof(musim -> 'asar') = 'array' then
    musim := jsonb_set(musim, '{asar}', (select coalesce(jsonb_agg(x.e - 'kadar' order by x.n), '[]'::jsonb) from jsonb_array_elements(musim -> 'asar') with ordinality x(e, n)));
  end if;
  if jsonb_typeof(musim #> '{qiam,malam}') = 'array' then
    musim := jsonb_set(musim, '{qiam,malam}', (select coalesce(jsonb_agg(x.e - 'kadar' order by x.n), '[]'::jsonb) from jsonb_array_elements(musim #> '{qiam,malam}') with ordinality x(e, n)));
  end if;

  return json_build_object(
    'masa_waktu', t.masa_waktu, 'masa_program', t.masa_program, 'musim', musim,
    'penceramah', (
      select coalesce(json_agg(json_build_object('id', p.id, 'nama', p.nama, 'gambar_url', p.gambar_url, 'aktif', p.aktif, 'pengisian_list', p.pengisian_list) order by p.nama), '[]'::json)
      from public.biro_penceramah p
    )
  );
end;
$function$;

revoke all on function public.portal_poster(uuid, text) from public;
grant execute on function public.portal_poster(uuid, text) to anon, authenticated;

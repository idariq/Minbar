-- "Dimaklumkan awal?": pengganti menjawab, melalui pautan peribadinya, bagaimana waktu yang digantikannya diselesaikan.
--   cara: tiba = tiba-tiba tidak hadir (wajib ganti balik) · awal = dimaklumkan awal, belum diputuskan · balik = dimaklumkan awal, akan ganti balik · bayar
-- Had (disemak di sini, bukan di telefon sahaja):
--   pengganti waktu itu sahaja · penggantinya bergiliran (noja dan pengerusi sentiasa saguhati) ·
--   jadual yang sudah dikunci · sehingga 7 hari selepas bulan itu tamat.
-- Disimpan dalam slot: imamUrus / bilalUrus = { cara, bagi, oleh, pada }; tidak dipakai jika penggantinya bertukar selepas itu.
-- Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create or replace function public.portal_urus_ganti(p_token uuid, p_pin text, p_bulan_id uuid, p_slot_id text, p_peranan text, p_cara text)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; tim jsonb; laluan text[]; s jsonb; v_status text := 'ok';
begin
  if p_peranan is null or p_peranan not in ('imam', 'bilal') or p_cara is null or p_cara not in ('tiba', 'awal', 'balik', 'bayar') then return null; end if;
  select * into r from public._portal_semak(p_token, p_pin, 'pegawai');
  if r.v_status <> 'ok' then return null; end if;
  select a.pegawai into v_nama from public.akses_portal a where a.token = p_token and a.aktif;
  if coalesce(v_nama, '') = '' then return null; end if;

  select * into b from public.pegawai_bulan where id = p_bulan_id and bulan >= '2027-01' and data ->> 'dikunci' is not null for update;
  if not found then return null; end if;
  select array['minggu', (m.ke - 1)::text, 'slots', (x.ke - 1)::text], x.isi into laluan, s
    from jsonb_array_elements(b.data -> 'minggu') with ordinality m(isi, ke),
         jsonb_array_elements(m.isi -> 'slots') with ordinality x(isi, ke)
    where x.isi ->> 'id' = p_slot_id limit 1;
  if s is null then return null; end if;

  tim := coalesce(b.data -> 'tim', '{"imam1":"Firdaus","imam2":"Haziq","imam3":"Hazim","bilal1":"Yusof","bilal2":"Tussin","bilal3":"Hazim","noja":"Adris","pengerusi":"Asri"}'::jsonb);
  if s ->> p_peranan is distinct from v_nama or coalesce(s ->> (p_peranan || 'Asal'), '') in ('', v_nama)
     or (v_nama in (tim ->> 'imam1', tim ->> 'imam2', tim ->> 'imam3', tim ->> 'bilal1', tim ->> 'bilal2', tim ->> 'bilal3')) is not true then
    v_status := 'tidak_boleh';
  elsif (now() at time zone 'Asia/Kuala_Lumpur')::date > ((b.bulan || '-01')::date + interval '1 month + 6 days')::date then
    v_status := 'luar_masa';
  else
    s := s || jsonb_build_object(p_peranan || 'Urus', jsonb_build_object('cara', p_cara, 'bagi', v_nama, 'oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')));
    update public.pegawai_bulan set data = jsonb_set(data, laluan, s), dikemas_pada = date_trunc('milliseconds', clock_timestamp()) where id = b.id returning * into b;
  end if;
  return json_build_object('status', v_status, 'bulan', json_build_object('id', b.id, 'bulan', b.bulan, 'label', b.label, 'data', b.data));
end;
$function$;

revoke all on function public.portal_urus_ganti(uuid, text, uuid, text, text, text) from public;
grant execute on function public.portal_urus_ganti(uuid, text, uuid, text, text, text) to anon, authenticated, service_role;

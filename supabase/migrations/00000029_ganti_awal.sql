-- "Saya ganti" lebih awal, dan imam / bilal boleh menggantikan kedua-dua peranan. Mengganti fungsi portal_ganti (00000019) dan portal_urus_ganti (00000028).
-- Had (disemak di sini, bukan di telefon sahaja):
--   nama sendiri sahaja · jadual yang sudah dikunci · semalam, hari ini dan hari akan datang ·
--   imam, bilal dan pengerusi: imam dan bilal · noja: bilal sahaja ·
--   bilal menggantikan imam hanya pada waktu dia sendiri bertugas sebagai bilal; imam yang bertugas tidak turut menjadi bilal ·
--   tidak menimpa penggantian yang sudah ada · hanya tanda sendiri boleh dibatalkan.
-- Ganti balik hanya antara pegawai yang sama giliran; bilal menggantikan imam atau sebaliknya = dibayar, jadi portal_urus_ganti (00000028) menolaknya.
-- Ditanda sekurang-kurangnya sehari lebih awal oleh pegawai yang sama giliran = "dimaklumkan awal" (imamUrus / bilalUrus, lihat 00000028).
-- Tiada data sedia ada diubah. Jalankan manual di Supabase SQL Editor. Selamat dijalankan berulang kali.

create or replace function public.portal_ganti(p_token uuid, p_pin text, p_bulan_id uuid, p_slot_id text, p_peranan text, p_batal boolean default false)
 returns json
 language plpgsql
 security definer
 set search_path = public, extensions, pg_temp
as $function$
declare
  r record; b public.pegawai_bulan; v_nama text; tim jsonb; laluan text[]; s jsonb; v_status text := 'ok';
  asal text; kini text; lawan text; hari_ini text := to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYYY-MM-DD'); semalam text := to_char(now() at time zone 'Asia/Kuala_Lumpur' - interval '1 day', 'YYYY-MM-DD'); bergiliran boolean; segiliran boolean;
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

  if coalesce(s ->> 'tarikh', '') < semalam then
    v_status := 'luar_masa';
  elsif coalesce(asal, '') = '' then
    v_status := 'tidak_boleh';
  elsif p_batal then
    if kini = v_nama and kini <> asal and s -> (p_peranan || 'Tanda') ->> 'oleh' = v_nama then
      s := jsonb_set(s, array[p_peranan], to_jsonb(asal)) - (p_peranan || 'Tanda') - (p_peranan || 'Urus');
    elsif kini <> asal then
      v_status := 'tidak_boleh';
    end if;
  elsif kini <> asal then
    if kini <> v_nama then v_status := 'sudah_diganti'; end if;
  else
    if asal = v_nama or (v_nama = tim ->> 'pengerusi'
         or ((bergiliran or (p_peranan = 'bilal' and v_nama = tim ->> 'noja')) and (case p_peranan when 'imam' then segiliran or lawan = v_nama else lawan is distinct from v_nama end))) is not true then
      v_status := 'tidak_boleh';
    else
      s := (s - (p_peranan || 'Urus')) || jsonb_build_object(p_peranan, v_nama, p_peranan || 'Tanda', jsonb_build_object('oleh', v_nama, 'pada', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')));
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

-- "Dimaklumkan awal?" hanya jika penggantinya sama giliran dalam peranan itu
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
     or (v_nama in (tim ->> (p_peranan || '1'), tim ->> (p_peranan || '2'), tim ->> (p_peranan || '3'))) is not true then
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

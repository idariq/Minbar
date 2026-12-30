-- "Kali terakhir dibuka" bagi pautan portal hanya dikira apabila penerimanya sendiri membukanya, bukan biro yang sedang log masuk.
-- Hanya _portal_semak (00000011) diganti; semua semakan token, PIN dan skop kekal sama. Selamat dijalankan berulang kali.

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
  v_nama := r.nama; v_skop := r.skop; v_status := 'ok';
end;
$function$;
revoke all on function public._portal_semak(uuid, text, text) from public, anon, authenticated;

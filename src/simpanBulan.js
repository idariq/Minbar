import { supabase } from "./supabase.js"

/**
 * Simpan data satu bulan dengan semakan "kunci optimistik": kemas kini hanya
 * berjaya jika `dikemas_pada` dalam DB masih sama dengan versi yang kita muat.
 * Jika orang lain sudah menyimpan bulan yang sama, 0 baris dikemas kini →
 * "konflik" (bukannya menimpa senyap kerja orang itu).
 *
 * Pulangan: { ok: true, dikemas_pada } | { ok: false, jenis: "konflik" | "ralat", mesej? }
 */
export async function simpanBulan(jadual, rekod, data) {
  const baru = new Date().toISOString()
  let q = supabase.from(jadual).update({ data, dikemas_pada: baru }).eq("id", rekod.id)
  q = rekod.dikemas_pada ? q.eq("dikemas_pada", rekod.dikemas_pada) : q.is("dikemas_pada", null)
  const { data: baris, error } = await q.select("dikemas_pada")
  if (error) return { ok: false, jenis: "ralat", mesej: error.message }
  if (!baris?.length) return { ok: false, jenis: "konflik" }
  return { ok: true, dikemas_pada: baris[0].dikemas_pada }
}

/** Ambil versi (`dikemas_pada`) terkini sesuatu bulan — untuk "timpa dengan versi saya". */
export async function versiTerkini(jadual, id) {
  const { data, error } = await supabase.from(jadual).select("dikemas_pada").eq("id", id).maybeSingle()
  if (error || !data) return null
  return data.dikemas_pada ?? null
}

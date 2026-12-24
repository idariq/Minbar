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

/**
 * Ubah satu bulan tanpa membukanya: baca versi terkini → `ubah(data)` (mengubah terus) → simpan.
 * Jika orang lain menyimpan serentak, baca semula dan ulang, jadi perubahan mereka tidak ditimpa.
 * `ubah` mengembalikan false jika tiada apa hendak disimpan / slot tidak ditemui.
 * Pulangan: { ok: true, rekod } | { ok: false, jenis: "tiada" | "konflik" | "ralat", mesej? }
 */
export async function ubahBulan(jadual, id, ubah) {
  for (let cuba = 0; cuba < 3; cuba++) {
    const { data: rekod, error } = await supabase.from(jadual).select("id,bulan,label,data,dikemas_pada").eq("id", id).maybeSingle()
    if (error) return { ok: false, jenis: "ralat", mesej: error.message }
    if (!rekod || ubah(rekod.data) === false) return { ok: false, jenis: "tiada" }
    const r = await simpanBulan(jadual, rekod, rekod.data)
    if (r.ok) return { ok: true, rekod: { ...rekod, dikemas_pada: r.dikemas_pada } }
    if (r.jenis !== "konflik") return r
  }
  return { ok: false, jenis: "konflik" }
}

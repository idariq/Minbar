import { supabase } from "../supabase.js"
import { tarikhPenuh } from "./tarikh.js"
import { sekarangMalaysia } from "./waktuSolat.js"

// Salinan semua rekod dalam satu fail JSON, untuk disimpan di luar Supabase. Dipulihkan dengan skrip/pulih-data.mjs.
// Token pautan, token bendahari dan PIN tidak pernah dibaca, jadi fail itu tidak boleh membuka pautan sesiapa.
// Jadual baharu dalam migrasi mesti ditambah di sini dan dalam skrip/pulih-data.mjs. [jadual, lajur kunci untuk susunan, lajur dibaca]
const JADUAL = [
  ["biro_bulan", ["id"]], ["biro_penceramah", ["id"]], ["penceramah_bayaran", ["id_penceramah"]], ["biro_senarai", ["id"]],
  ["tetapan", ["id"]], ["pegawai_bulan", ["id"]], ["pegawai_senarai", ["id"]], ["pegawai_tidak_dapat", ["nama", "tarikh"]], ["pegawai_log", ["id"]],
  ["akses_portal", ["id"], "id,nama,pegawai,skop,aktif,dicipta_pada,terakhir_guna"],
]
const MUKA = 500 // Supabase memulangkan paling banyak 1000 baris setiap kali
const KUNCI = "minbar_salinan_data"
export const HARI_PERINGATAN = 30

async function bacaJadual(nama, kunci, lajur = "*") {
  const semua = []
  for (;;) {
    let q = supabase.from(nama).select(lajur)
    for (const k of kunci) q = q.order(k)
    const { data, error } = await q.range(semua.length, semua.length + MUKA - 1)
    if (error) throw new Error(`${nama}: ${error.message}`)
    semua.push(...data)
    if (data.length < MUKA) return semua
  }
}

/** Alamat setiap gambar dalam storan awam yang disebut dalam rekod: { laluan: url }. */
export function gambarDalam(jadual) {
  const peta = {}
  for (const [url, laluan] of JSON.stringify(jadual).matchAll(/https?:\/\/[^"\\\s]+?\/storage\/v1\/object\/public\/penceramah\/([^"\\\s?]+)[^"\\\s]*/g)) peta[decodeURIComponent(laluan)] = url
  return peta
}

const keDataUrl = blob => new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => gagal(r.error); r.readAsDataURL(blob) })

/** Baca semua rekod dan gambar. `maju(teks)` = kemajuan. Gagal membaca satu jadual = gagal semuanya; gambar yang gagal dikira sahaja.
 *  Pulangkan { fail, bil: { bulan, pegawai, penceramah, gambar }, gagal }. */
export async function buatSalinan(maju) {
  maju("Membaca rekod…")
  const jadual = Object.fromEntries(await Promise.all(JADUAL.map(async ([nama, ...x]) => [nama, await bacaJadual(nama, ...x)])))
  for (const t of jadual.tetapan) delete t.bendahari_token

  const baki = Object.entries(gambarDalam(jadual)), jumlah = baki.length, gambar = {}
  let siap = 0, gagal = 0
  await Promise.all([1, 2, 3, 4].map(async () => {
    for (let x; (x = baki.shift());) {
      try {
        const r = await fetch(x[1], { signal: AbortSignal.timeout(20000) })
        if (!r.ok) throw new Error(r.status)
        gambar[x[0]] = await keDataUrl(await r.blob())
      } catch { gagal++ }
      maju(`Mengambil gambar ${++siap} daripada ${jumlah}…`)
    }
  }))
  const { iso } = sekarangMalaysia()
  const fail = new File([JSON.stringify({ aplikasi: "Minbar", versi: 1, dibuat: new Date().toISOString(), gambar_gagal: gagal, jadual, gambar })], `Salinan data Minbar ${iso}.json`, { type: "application/json" })
  return { fail, gagal, bil: { bulan: jadual.biro_bulan.length, pegawai: jadual.pegawai_bulan.length, penceramah: jadual.biro_penceramah.length, gambar: Object.keys(gambar).length } }
}

/** Tarikh (ISO) salinan terakhir yang disimpan dari peranti ini, atau "". */
export const salinanTerakhir = () => { try { const t = localStorage.getItem(KUNCI) || ""; return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : "" } catch { return "" } }
export const tandaSalinan = () => { try { localStorage.setItem(KUNCI, sekarangMalaysia().iso) } catch { /* storan disekat: peringatan kekal */ } }

/** Peringatan pada Hari ini: "" jika salinan masih baharu. */
export function peringatanSalinan(terakhir, hariISO) {
  if (!terakhir) return "Belum ada salinan data"
  const hari = Math.round((Date.parse(hariISO) - Date.parse(terakhir)) / 864e5)
  return hari >= HARI_PERINGATAN ? `Salinan data terakhir ${hari} hari lalu` : ""
}
export const labelSalinan = terakhir => terakhir ? `Terakhir pada ${tarikhPenuh(terakhir)} ${terakhir.slice(0, 4)}` : "Belum pernah dibuat pada peranti ini"

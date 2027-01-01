// Saguhati dalam talian: siapa yang dibayar bagi satu kuliah, dan maklumat bayarannya (jadual penceramah_bayaran, biro sahaja).
import { supabase } from "../supabase.js"
import { saguhatiPengerusi, tetamuSlot } from "./programBesar.js"
import { namaSebenar, pegawaiBertugas } from "./slot.js"

export const BANK = ["Maybank", "CIMB Bank", "Bank Islam", "Bank Rakyat", "BSN", "RHB Bank", "Public Bank", "Hong Leong Bank", "AmBank", "Bank Muamalat", "Affin Bank", "Alliance Bank", "Agrobank", "Al Rajhi Bank", "HSBC", "MBSB Bank", "OCBC Bank", "Standard Chartered", "UOB", "Kuwait Finance House", "GXBank", "Touch 'n Go eWallet", "DuitNow (nombor telefon)"]

/** Penceramah dalam senarai yang menerima saguhati daripada Biro bagi kuliah ini: [{ id, nama }]. Kosong jika tiada apa untuk dibayar. */
export function penerimaSaguhati(slot, semuaPenceramah) {
  if (!(Number(slot.kadar) > 0) || slot.muslimat || slot.ditangguhJadual || slot.status === "Tangguh" || saguhatiPengerusi(slot)) return []
  const diganti = slot.status === "Ganti" && slot.ganti
  const orang = slot.programRasmi && !diganti ? tetamuSlot(slot).map(t => [t.idPenceramah, t.nama]) : [[diganti ? "" : slot.idPenceramah, namaSebenar(slot)]]
  return orang.map(([id, nama]) => semuaPenceramah.find(p => id && p.id === id) || semuaPenceramah.find(p => p.nama === nama))
    .filter((p, i, a) => p && !pegawaiBertugas(p.nama) && a.indexOf(p) === i).map(({ id, nama }) => ({ id, nama }))
}

export const angkaSahaja = teks => String(teks || "").replace(/\D/g, "")
/** Nombor akaun dalam kumpulan empat angka supaya mudah disemak. */
export const akaunBerkumpulan = no => String(no || "").replace(/(\d{4})(?=\d)/g, "$1 ")

/** Mesej ralat bagi borang, atau "" jika boleh disimpan. */
export function semakBayaran({ bank, no_akaun, nama_akaun, qr }) {
  if (!no_akaun && !qr) return "Isi nombor akaun atau pilih gambar QR."
  if (!no_akaun) return ""
  if (!bank) return "Pilih bank."
  if (!/^\d{5,20}$/.test(no_akaun)) return "Semak nombor akaun. Panjangnya antara 5 hingga 20 angka."
  return nama_akaun?.trim() ? "" : "Isi nama pemegang akaun, supaya boleh disemak sebelum wang dihantar."
}

const ralat = e => new Error(["PGRST205", "42P01"].includes(e.code) ? "Ciri ini belum sedia. SQL 00000031 perlu dijalankan dahulu." : "Semak sambungan internet, kemudian cuba lagi.")
const jadual = () => supabase.from("penceramah_bayaran")

export async function muatBayaran(id) {
  const { data, error } = await jadual().select("bank,no_akaun,nama_akaun,qr").eq("id_penceramah", id)
  if (error) throw ralat(error)
  return data?.[0] || null
}
export async function simpanBayaran(id, { bank, no_akaun, nama_akaun, qr }) {
  const baris = { bank: (no_akaun && bank) || null, no_akaun: no_akaun || null, nama_akaun: nama_akaun?.trim() || null, qr: qr || null }
  const { error } = await jadual().upsert({ id_penceramah: id, ...baris, dikemas_pada: new Date().toISOString() })
  if (error) throw ralat(error)
  return baris
}
export async function padamBayaran(id) {
  const { error } = await jadual().delete().eq("id_penceramah", id)
  if (error) throw ralat(error)
}

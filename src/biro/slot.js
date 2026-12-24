// Logik satu slot kuliah yang dikongsi antara halaman Hari Ini dan skrin bulan (Jadual/Laporan).
import { getNamaProgram, kitabTeks, programTopikDariPengisian } from "./program.js"
import { hariDari, tarikhKeISO } from "./tarikh.js"
import { tarikhPanjang } from "./ringkasan.js"
import { kelasPegawai, patutHadirAuto } from "./waktuSolat.js"

const normNama = s => (s || "").replace(/\./g, "").replace(/\s+/g, " ").trim().toLowerCase()

/** Cari penceramah dengan nama (sokong perbezaan kecil: titik, spasi berganda). */
export const cariPenceramahDalam = (senarai, nama) => senarai.find(p => p.nama === nama || normNama(p.nama) === normNama(nama))

/** Teks pengisian slot: jika penceramah hanya ada satu pengisian dalam Rujukan, ikut Rujukan. */
export function pengisianSlot(slot, penceramahAktif) {
  const senarai = (cariPenceramahDalam(penceramahAktif, slot.penceramah)?.pengisian_list || []).filter(x => x.pengisian || kitabTeks(x))
  if (senarai.length === 1 && !slot.programRasmi) return [senarai[0].pengisian, kitabTeks(senarai[0])].filter(Boolean).join(" – ")
  return slot.pengisian || ""
}

/** Teks masa slot: masa khas slot → (bulan drpd templat: kosong) → masa program → masa waktu. */
export function masaSlot(slot, { data, pengisian, masaWaktu, masaProgram }) {
  if (slot.masaKustom) return slot.masaKustom
  if (data?.masaTemplat) return ""
  const topik = programTopikDariPengisian(pengisian)
  if (topik && masaProgram[topik]) return masaProgram[topik]
  return masaWaktu[slot.waktu] || ""
}

/** Tetapkan status kehadiran (mengubah `s` terus). Ketuk status yang sama = kosongkan;
 *  Hadir (auto) yang diketuk Hadir semula = disahkan. Mengembalikan status baharu. */
export function terapStatus(s, val) {
  const baru = s.hadirAuto && val === "Hadir" ? "Hadir" : s.status === val ? "" : val
  s.hadirAuto = false
  s.autoTutup = baru === "" // dikosongkan sendiri oleh pengguna → jangan ditanda auto semula
  s.status = baru
  s.sebenar = baru === "Hadir" || baru === "Ganti"
  if (baru === "Tangguh") s.ganti = "Tiada Pengganti"
  else if (s.ganti === "Tiada Pengganti") s.ganti = ""
  return baru
}

/** Tanda Hadir (auto) pada slot yang masanya sudah lepas (mengubah `data` terus). Mengembalikan bilangan slot ditanda. */
export function terapHadirAuto(data, bulan, getMasa, sekarang) {
  let n = 0
  for (const m of data?.minggu || []) for (const s of m.slots || []) {
    if (!patutHadirAuto(s, tarikhKeISO(s.tarikh, bulan), getMasa(s), sekarang)) continue
    s.status = "Hadir"; s.sebenar = true; s.hadirAuto = true
    n++
  }
  return n
}

/** Penceramah sebenar: pengganti jika slot berstatus Ganti dan namanya sudah dipilih. */
export const namaSebenar = s => (s.status === "Ganti" && s.ganti ? s.ganti : s.penceramah)

/** Teks paparan satu slot: majlis/program rasmi diketuai nama program, kuliah biasa diketuai nama penceramah. */
export function butiranSlot(slot, penceramahAktif) {
  const pengisian = pengisianSlot(slot, penceramahAktif)
  const nama = namaSebenar(slot)
  const majlis = kelasPegawai(slot) || slot.programRasmi
  return { tajuk: majlis ? getNamaProgram(slot) : nama || "Belum ada penceramah", sub: majlis ? nama : pengisian || getNamaProgram(slot) }
}

/** Poster hanya untuk kuliah yang berlangsung dan penceramah bergambar. */
export const adaPosterSlot = (slot, semPenceramah) =>
  !slot.programRasmi && !slot.ditangguhJadual && slot.status !== "Tangguh" && !!semPenceramah.find(p => p.nama === namaSebenar(slot))?.gambar_url

/** Buka WhatsApp dengan teks hebahan satu kuliah. */
export function hebahWhatsApp(slot, iso, { masa, pengisian, masjid }) {
  const tangguh = slot.status === "Tangguh" || slot.ditangguhJadual
  const teks = [
    `*${getNamaProgram(slot)}*${tangguh ? " (DITANGGUHKAN)" : ""}`,
    iso ? `${hariDari(iso)}, ${tarikhPanjang(iso)}` : slot.hari,
    masa || slot.waktu,
    "", namaSebenar(slot), pengisian, "", masjid || "Masjid Parit Setongkat",
  ].filter((t, i, a) => t || (t === "" && a[i - 1])).join("\n")
  window.open(`https://wa.me/?text=${encodeURIComponent(teks)}`, "_blank", "noopener")
}

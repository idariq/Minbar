// Logik satu slot kuliah yang dikongsi antara halaman Hari Ini dan skrin bulan (Jadual/Laporan).
import { getNamaProgram, kitabTeks, programTopikDariPengisian } from "./program.js"
import { tarikhKeISO } from "./tarikh.js"
import { majlisYasin, patutHadirAuto } from "./waktuSolat.js"

const normNama = s => (s || "").replace(/\./g, "").replace(/\s+/g, " ").trim().toLowerCase()

/** Cari penceramah dengan nama (sokong perbezaan kecil: titik, spasi berganda). */
export const cariPenceramahDalam = (senarai, nama) => senarai.find(p => p.nama === nama || normNama(p.nama) === normNama(nama))

const teksPengisian = x => [x.pengisian, kitabTeks(x)].filter(Boolean).join(" – ")
const pengisianPenceramah = (senarai, nama) => (cariPenceramahDalam(senarai, nama)?.pengisian_list || []).map(teksPengisian).filter(Boolean)

/** Pengisian yang dibawa oleh pengganti; "" jika pengisian asal diteruskan. */
const pengisianPengganti = s => (s.status === "Ganti" && s.ganti && s.pengisianGanti) || ""

/** Pengisian seperti direkodkan dalam jadual (tanpa merujuk senarai penceramah), untuk laporan dan portal. */
export const pengisianRekod = s => pengisianPengganti(s) || (typeof s.pengisian === "string" ? s.pengisian : "")

/** Teks pengisian slot: pengisian pengganti jika dipilih; jika penceramah hanya ada satu pengisian dalam Rujukan, ikut Rujukan. */
export function pengisianSlot(slot, penceramahAktif) {
  if (pengisianPengganti(slot)) return pengisianPengganti(slot)
  const senarai = pengisianPenceramah(penceramahAktif, slot.penceramah)
  if (senarai.length === 1 && !slot.programRasmi) return senarai[0]
  return slot.pengisian || ""
}

/** Masa khas pengisian dipadankan ikut nama sahaja, jadi masa pagi tidak boleh terpakai pada kuliah malam (dan sebaliknya). */
const masaSesuai = (waktu, teks) => !(["Maghrib", "Isyak"].includes(waktu) ? /\bpagi\b/i : ["Subuh", "Duha"].includes(waktu) ? /\bmalam\b/i : /\b(pagi|malam)\b/i).test(teks)

/** Teks masa slot: masa khas slot → (bulan drpd templat: kosong) → masa khas pengisian yang sesuai → masa waktu. */
export function masaSlot(slot, { data, pengisian, masaWaktu, masaProgram }) {
  if (slot.masaKustom) return slot.masaKustom
  if (data?.masaTemplat) return ""
  const topik = programTopikDariPengisian(pengisian)
  if (topik && masaProgram[topik] && masaSesuai(slot.waktu, masaProgram[topik])) return masaProgram[topik]
  return masaWaktu[slot.waktu] || ""
}

/** Tetapkan status kehadiran (mengubah `s` terus). Ketuk status yang sama = kosongkan;
 *  Hadir (auto) yang diketuk Hadir semula = disahkan. Mengembalikan status baharu. */
export function terapStatus(s, val) {
  const baru = s.hadirAuto && val === "Hadir" ? "Hadir" : s.status === val ? "" : val
  // Pengganti mesti dipilih setiap kali: nama/nota lama tidak dibawa masuk atau keluar daripada status Ganti
  if ((s.status === "Ganti") !== (baru === "Ganti")) { s.ganti = ""; s.pengisianGanti = "" }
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

/** Nama umum "Pegawai Bertugas", bukan seorang penceramah. */
export const pegawaiBertugas = nama => /^pegawai bertugas$/i.test((nama || "").trim())

/** Pilih pengganti (mengubah `s` terus). Pengisian asal diteruskan, kecuali Pegawai Bertugas yang membawa programnya sendiri jika hanya satu dalam Rujukan. */
export function terapGanti(s, nama, penceramahAktif) {
  s.ganti = nama
  const senarai = pegawaiBertugas(nama) ? pengisianPenceramah(penceramahAktif, nama) : []
  s.pengisianGanti = senarai.length === 1 ? senarai[0] : ""
}

/** Pilihan pengisian bagi kuliah yang diganti: pengisian asal, pengisian pengganti dalam Rujukan, kemudian pengisian lain. */
export function pilihanPengisianGanti(slot, penceramahAktif) {
  const asal = pengisianSlot({ ...slot, ganti: "" }, penceramahAktif)
  const lain = penceramahAktif.flatMap(p => (p.pengisian_list || []).map(x => x.pengisian)).filter(Boolean).sort((a, b) => a.localeCompare(b))
  const nilai = [...new Set([slot.pengisianGanti, ...pengisianPenceramah(penceramahAktif, slot.ganti), ...lain].filter(x => x && x !== asal))]
  return [{ nilai: "", label: asal ? `Kekal: ${asal}` : "Kekal seperti asal" }, ...nilai]
}

/** "Kelas Pegawai" jika kelas itu ada pengajar sendiri (dipaparkan di sebelah waktu); selainnya "". */
export const labelKelas = slot => (slot.jenisProgram === "Kelas Pegawai" && !slot.programRasmi && namaSebenar(slot) && !pegawaiBertugas(namaSebenar(slot)) ? "Kelas Pegawai" : "")

/** Program yang menjadi tajuk utama, dengan nama orang di bawahnya: Majlis Yasin dan Tahlil, atau program Pegawai Bertugas (cth. Budaya Al-Quran).
 *  "" jika nama penceramah ialah tajuknya. Kitab yang diteruskan oleh pegawai kekal di bawah nama. */
export function programUtama(slot, pengisian) {
  if (!namaSebenar(slot)) return ""
  if (majlisYasin(slot)) return getNamaProgram(slot)
  return !slot.programRasmi && pegawaiBertugas(namaSebenar(slot)) && pengisian && !pengisian.includes(" – ") ? pengisian : ""
}

/** Ikon Al-Quran menggantikan gambar orang: Majlis Yasin dan Tahlil, dan kuliah oleh Pegawai Bertugas. */
export const ikonQuran = slot => majlisYasin(slot) || pegawaiBertugas(namaSebenar(slot))

/** Teks paparan satu slot: majlis/program rasmi (dan Kelas Pegawai tanpa pengajar) diketuai nama program, kuliah lain diketuai nama penceramah. */
export function butiranSlot(slot, penceramahAktif) {
  const pengisian = pengisianSlot(slot, penceramahAktif)
  const nama = namaSebenar(slot), utama = programUtama(slot, pengisian)
  if (utama) return { tajuk: utama, sub: nama }
  const majlis = majlisYasin(slot) || slot.programRasmi || (slot.jenisProgram === "Kelas Pegawai" && !labelKelas(slot))
  return { tajuk: majlis ? getNamaProgram(slot) : nama || "Belum ada penceramah", sub: majlis ? nama : pengisian || getNamaProgram(slot) }
}

/** Seperti butiranSlot tetapi kekal dengan penceramah asal, untuk helaian tempat pengganti dipilih. */
export const butiranAsal = (slot, penceramahAktif) => butiranSlot({ ...slot, ganti: "" }, penceramahAktif)

/** Penceramah asal yang digantikan; "" jika tiada (atau pengganti belum dipilih). */
export const digantikan = s => (s.status === "Ganti" && s.ganti && s.ganti !== s.penceramah && s.penceramah) || ""

/** Poster hanya untuk kuliah yang berlangsung dan penceramah bergambar. */
export const adaPosterSlot = (slot, semPenceramah) =>
  !slot.programRasmi && !slot.ditangguhJadual && slot.status !== "Tangguh" && !(slot.status === "Ganti" && !slot.ganti) && !!semPenceramah.find(p => p.nama === namaSebenar(slot))?.gambar_url

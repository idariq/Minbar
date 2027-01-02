// Program yang dikendalikan oleh imam (atau imam dan bilal) yang bertugas pada Maghrib hari itu.
// Jadual kuliah dan templat kekal menyimpan "Pegawai Bertugas"; nama dibaca daripada jadual imam dan bilal setiap kali dipaparkan, jadi penggantian dan tukar tugas ikut sendiri.
import { JEMAAH, adaRancangan, semuaSlot } from "./pegawai.js"
import { getNamaProgram, kunciNama, programSlot } from "./program.js"
import { butiranSlot, namaSebenar, pegawaiBertugas } from "./slot.js"
import { majlisYasin } from "./waktuSolat.js"

/** Siapa yang mengendalikan satu program tambahan (`biro_senarai.kendali`, "" = penceramah biasa). */
export const KENDALI = [
  { nilai: "", label: "Penceramah" },
  { nilai: "imam", label: "Imam yang bertugas Maghrib" },
  { nilai: "imam_bilal", label: "Imam dan bilal yang bertugas Maghrib" },
]
export const labelKendali = v => (v && KENDALI.find(k => k.nilai === v)?.label) || ""

/** Sebutan pada Jadual A2, yang kekal sebulan selepas dicetak: jawatan sahaja, kerana orangnya boleh bertukar. */
export const gelaranKendali = v => ({ imam: "Imam bertugas", imam_bilal: "Imam dan bilal bertugas" })[v] || ""

/** Baris Rujukan (jenis "program") → { nama program: kendali }. */
export const petaKendali = baris => Object.fromEntries((baris || []).filter(x => x.kendali).map(x => [kunciNama(x.nilai), x.kendali]))

/** "imam" | "imam_bilal" jika kuliah ini diisi "Pegawai Bertugas" dan programnya dikendalikan mereka; selainnya "". */
export function kendaliSlot(slot, peta) {
  if (!pegawaiBertugas(namaSebenar(slot))) return ""
  return majlisYasin(slot) ? "imam" : peta?.[kunciNama(programSlot(slot))] || ""
}

/** Waktu Maghrib mengikut tarikh ISO; kosong jika jadual belum dimuktamadkan. */
export const petaMaghrib = (data, bulan) => (data && (data.dikunci || !adaRancangan(bulan)) ? Object.fromEntries(semuaSlot(data).filter(s => s.waktu === "Maghrib").map(s => [s.tarikh, s])) : {})

const sebut = (jawatan, nama) => (nama === JEMAAH ? `${jawatan}: jemaah` : `${jawatan} ${nama}`)
/** "Imam Firdaus" atau "Imam Firdaus, Bilal Yusof"; "" jika namanya belum lengkap. */
export function namaKendali(kendali, maghrib) {
  const perlu = kendali === "imam" ? [["Imam", maghrib?.imam]] : [["Imam", maghrib?.imam], ["Bilal", maghrib?.bilal]]
  return perlu.every(([, n]) => n) ? perlu.map(([j, n]) => sebut(j, n)).join(", ") : ""
}

/** Seperti butiranSlot, tetapi program pegawai ditulis dengan nama program dan orang yang bertugas ("Pegawai Bertugas" jika belum diketahui). */
export function butiranTugas(slot, penceramah, kendali, maghrib) {
  return kendali ? { tajuk: getNamaProgram(slot), sub: namaKendali(kendali, maghrib) || namaSebenar(slot) } : butiranSlot(slot, penceramah)
}

/** Ayat siapa yang mengendalikan, dari sudut seorang pegawai: "Anda mengetuai majlis ini." atau "Bersama Bilal Yusof." */
export function ayatKendali(kendali, maghrib, nama) {
  const { imam, bilal } = maghrib || {}
  if (kendali === "imam") return imam === nama ? "Anda yang mengetuainya sebagai imam Maghrib." : imam ? `Diketuai ${sebut("Imam", imam)}.` : ""
  if (imam === nama || bilal === nama) { const lain = imam === nama ? bilal && sebut("Bilal", bilal) : imam && sebut("Imam", imam); return `Anda yang mengendalikannya${lain ? ` bersama ${lain}` : ""}.` }
  return imam && bilal ? `Dikendalikan ${sebut("Imam", imam)} dan ${sebut("Bilal", bilal)}.` : ""
}

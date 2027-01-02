// Logik satu slot kuliah yang dikongsi antara halaman Hari Ini dan skrin bulan (Jadual/Laporan).
import { PENGAJIAN_AM, PROGRAM_OPTS, QIAM } from "./konstanta.js"
import { getNamaProgram, kitabTeks, programPengganti, programSlot, programTopikDariPengisian } from "./program.js"
import { tarikhKeISO } from "./tarikh.js"
import { majlisYasin, patutHadirAuto, sudahBerlangsung } from "./waktuSolat.js"

const normNama = s => (s || "").replace(/\./g, "").replace(/\s+/g, " ").trim().toLowerCase()

/** Cari penceramah dengan nama (sokong perbezaan kecil: titik, spasi berganda). */
export const cariPenceramahDalam = (senarai, nama) => senarai.find(p => p.nama === nama || normNama(p.nama) === normNama(nama))

export const teksPengisian = x => [x.pengisian, kitabTeks(x)].filter(Boolean).join(" – ")
const pengisianPenceramah = (senarai, nama) => (cariPenceramahDalam(senarai, nama)?.pengisian_list || []).map(teksPengisian).filter(Boolean)

/** Pengisian yang dibawa oleh pengganti; "" jika pengisian asal diteruskan. */
const pengisianPengganti = s => (s.status === "Ganti" && s.ganti && s.pengisianGanti) || ""

/** Pengisian seperti direkodkan dalam jadual (tanpa merujuk senarai penceramah; nama program jika programnya ditukar), untuk laporan dan portal. */
export const pengisianRekod = s => pengisianPengganti(s) || programPengganti(s) || (typeof s.pengisian === "string" ? s.pengisian : "")

/** Kuliah Asar ada pengisiannya sendiri (Ramadan dan raya, atau butiran kuliah), bukan pengisian kuliah biasa penceramah itu dalam Rujukan. */
export const kuliahAsarSlot = s => s.waktu === "Asar" && !s.programRasmi && getNamaProgram(s) === "Kuliah Asar"

/** Teks pengisian slot: pengisian pengganti jika dipilih; kosong jika programnya ditukar (pengisian asal tidak diteruskan); jika penceramah hanya ada satu pengisian dalam Rujukan, ikut Rujukan. */
export function pengisianSlot(slot, penceramahAktif) {
  if (pengisianPengganti(slot) || programPengganti(slot)) return pengisianPengganti(slot)
  if (kuliahAsarSlot(slot)) return slot.pengisian || PENGAJIAN_AM
  const senarai = pengisianPenceramah(penceramahAktif, slot.penceramah)
  if (senarai.length === 1 && !slot.programRasmi && slot.waktu !== QIAM) return senarai[0]
  return slot.pengisian || ""
}

/** Masa khas pengisian dipadankan ikut nama sahaja, jadi masa pagi tidak boleh terpakai pada kuliah malam (dan sebaliknya). */
const masaSesuai = (waktu, teks) => !(["Maghrib", "Isyak"].includes(waktu) ? /\bpagi\b/i : ["Subuh", "Duha", QIAM].includes(waktu) ? /\bmalam\b/i : /\b(pagi|malam)\b/i).test(teks)

/** Teks masa slot: masa khas slot → (bulan drpd templat: kosong) → masa khas pengisian yang sesuai → masa waktu. */
export function masaSlot(slot, { data, pengisian, masaWaktu, masaProgram }) {
  if (slot.masaKustom) return slot.masaKustom
  if (data?.masaTemplat) return ""
  const topik = programTopikDariPengisian(pengisian)
  if (topik && masaProgram[topik] && masaSesuai(slot.waktu, masaProgram[topik])) return masaProgram[topik]
  return masaWaktu[slot.waktu] || ""
}

/** Status untuk paparan. Batal dan Tangguh berbeza:
 *  Batal (`ditangguhJadual`, dirancang): tiada peruntukan, tiada dalam jadual A2 dan poster; dimaklumkan dalam kad penceramah. `ganti` = sebabnya.
 *  Tangguh (tiba-tiba): peruntukan kekal dalam baki, dicop dalam jadual A2, dan ada poster makluman. */
export const statusSlot = s => (s.ditangguhJadual ? "Batal" : s.status)

/** Tetapkan status kehadiran (mengubah `s` terus). Ketuk status yang sama = kosongkan;
 *  Hadir (auto) yang diketuk Hadir semula = disahkan. `berlangsung` = kuliah sudah lepas. Mengembalikan status baharu. */
export function terapStatus(s, val, berlangsung) {
  if (val === "Batal" && !s.ditangguhJadual) {
    Object.assign(s, { ditangguhJadual: true, status: "", ganti: "", pengisianGanti: "", programGanti: "", sebenar: false, hadirAuto: false, autoTutup: false })
    return "Batal"
  }
  if (s.ditangguhJadual) { s.ditangguhJadual = false; s.ganti = ""; s.status = val === "Batal" ? val : "" } // Batal diketuk semula, atau diganti status lain
  const baru = s.hadirAuto && val === "Hadir" ? "Hadir" : s.status === val ? "" : val
  // Pengganti mesti dipilih setiap kali: nama/nota lama tidak dibawa masuk atau keluar daripada status Ganti
  if ((s.status === "Ganti") !== (baru === "Ganti")) { s.ganti = ""; s.pengisianGanti = ""; s.programGanti = "" }
  s.hadirAuto = false
  // Dikosongkan selepas kuliah → jangan ditanda auto semula. Sebelum kuliah (cth. Ganti dibatalkan), auto kekal berfungsi.
  s.autoTutup = baru === "" && berlangsung
  s.status = baru
  s.sebenar = baru === "Hadir" || baru === "Ganti"
  if (baru === "Tangguh") s.ganti = "Tiada Pengganti"
  else if (s.ganti === "Tiada Pengganti") s.ganti = ""
  return baru
}

/** Program besar yang masih berjalan pada hari dan waktu yang sama dengan slot ini, atau undefined. */
export function programTindih(slot, data, bulan) {
  const iso = tarikhKeISO(slot.tarikh, bulan)
  return iso ? (data?.minggu || []).flatMap(m => m.slots || []).find(s => s.programRasmi && s.id !== slot.id && s.waktu === slot.waktu && !ditangguh(s) && tarikhKeISO(s.tarikh, bulan) === iso) : undefined
}
/** Program besar yang bertindih dengan kuliah biasa yang belum diputuskan (tiada status): pengguna diingatkan supaya membatalkannya. */
export const perluBatal = (slot, data, bulan) => (slot.programRasmi || slot.status || slot.ditangguhJadual ? undefined : programTindih(slot, data, bulan))

/** Tanda Hadir (auto) pada slot yang masanya sudah lepas (mengubah `data` terus), dan pulihkan auto yang termati
 *  sebelum kuliahnya berlangsung. Mengembalikan { tanda, ubah }: bilangan ditanda Hadir, dan bilangan slot yang berubah. */
export function terapHadirAuto(data, bulan, getMasa, sekarang) {
  let tanda = 0, ubah = 0
  for (const m of data?.minggu || []) for (const s of m.slots || []) {
    const iso = tarikhKeISO(s.tarikh, bulan)
    if (s.autoTutup && iso && !sudahBerlangsung(s, iso, getMasa(s), sekarang)) { s.autoTutup = false; ubah++ }
    if (!patutHadirAuto(s, iso, getMasa(s), sekarang) || perluBatal(s, data, bulan)) continue // yang bertindih menunggu keputusan pengguna
    s.status = "Hadir"; s.sebenar = true; s.hadirAuto = true
    tanda++; ubah++
  }
  return { tanda, ubah }
}

/** Ganti yang sudah berlangsung dengan nama pengganti direkodkan: lencananya "✓ Ganti", pada saat yang sama Hadir ditanda automatik. */
export const gantiSelesai = (s, iso, kini) => s.status === "Ganti" && !!s.ganti && sudahBerlangsung(s, iso, s.masaKustom || "", kini)

/** Penceramah sebenar: pengganti jika slot berstatus Ganti dan namanya sudah dipilih. */
export const namaSebenar = s => (s.status === "Ganti" && s.ganti ? s.ganti : s.penceramah)

/** Nama umum "Pegawai Bertugas", bukan seorang penceramah. */
export const pegawaiBertugas = nama => /^pegawai bertugas$/i.test((nama || "").trim())

/** Ikon yang menggantikan gambar orang: "yasin" untuk Majlis Yasin; "yasin" atau "quran" ikut program/pengisian yang dikendalikan Pegawai Bertugas; selainnya "". */
export function ikonSlot(slot) {
  if (majlisYasin(slot)) return "yasin"
  const tanpaOrang = slot.programRasmi && !namaSebenar(slot) // majlis tanpa penceramah, cth. khatam
  if (!tanpaOrang && !pegawaiBertugas(namaSebenar(slot))) return ""
  const teks = `${getNamaProgram(slot)} ${pengisianRekod(slot)}`
  return /yasin/i.test(teks) ? "yasin" : tanpaOrang || /qur['’]?an/i.test(teks) ? "quran" : ""
}

/** Pilih pengganti (mengubah `s` terus). Pengisian asal diteruskan, kecuali Pegawai Bertugas yang membawa programnya sendiri jika hanya satu dalam Rujukan. */
export function terapGanti(s, nama, penceramahAktif) {
  s.ganti = nama
  const senarai = pegawaiBertugas(nama) ? pengisianPenceramah(penceramahAktif, nama) : []
  s.pengisianGanti = senarai.length === 1 ? senarai[0] : ""
  s.programGanti = ""
}

/** Tukar program bagi kuliah yang diganti (mengubah `s` terus); "" = program asal. Pengisian yang sama dengan nama program tidak diulang. */
export function terapProgramGanti(s, program, penceramahAktif) {
  if (!program && !s.pengisianGanti) return terapGanti(s, s.ganti, penceramahAktif)
  s.programGanti = program
  if (s.pengisianGanti === program) s.pengisianGanti = ""
}

/** Pilihan pengisian bagi kuliah yang diganti: pengisian asal (atau tiada, jika programnya ditukar), pengisian pengganti dalam Rujukan, kemudian pengisian lain. */
export function pilihanPengisianGanti(slot, penceramahAktif) {
  const asal = pengisianSlot({ ...slot, ganti: "" }, penceramahAktif)
  const lain = penceramahAktif.flatMap(p => (p.pengisian_list || []).map(x => x.pengisian)).filter(Boolean).sort((a, b) => a.localeCompare(b))
  const nilai = [...new Set([slot.pengisianGanti, ...pengisianPenceramah(penceramahAktif, slot.ganti), ...lain, slot.programGanti && asal].filter(x => x && (slot.programGanti || x !== asal)))]
  if (slot.programGanti) return [{ nilai: "", label: "Tiada" }, ...nilai]
  return [{ nilai: "", label: asal ? `Kekal: ${asal}` : "Kekal seperti asal" }, ...nilai]
}

/** Nama program di sebelah waktu: "Program besar", "Kelas Pegawai" jika ada pengajar sendiri, atau program tambahan yang belum disebut oleh pengisiannya; selainnya "". */
export function labelKelas(slot) {
  const program = programSlot(slot)
  if (slot.programRasmi) return "Program besar"
  if (program && !PROGRAM_OPTS.includes(program)) return pengisianRekod(slot) && pengisianRekod(slot) !== program ? program : ""
  return program === "Kelas Pegawai" && namaSebenar(slot) && !pegawaiBertugas(namaSebenar(slot)) ? "Kelas Pegawai" : ""
}

/** Teks apabila nama belum diisi. Qiamullail diketuai imam, bukan penceramah. */
export const belumAda = slot => (slot.waktu === QIAM ? "Belum ada imam" : "Belum ada penceramah")

/** Teks paparan satu slot: majlis/program rasmi (dan Kelas Pegawai tanpa pengajar) diketuai nama program, kuliah lain diketuai nama penceramah. */
export function butiranSlot(slot, penceramahAktif) {
  const pengisian = pengisianSlot(slot, penceramahAktif)
  const nama = namaSebenar(slot)
  const majlis = majlisYasin(slot) || slot.programRasmi || (programSlot(slot) === "Kelas Pegawai" && !labelKelas(slot))
  return { tajuk: majlis ? getNamaProgram(slot) : nama || belumAda(slot), sub: majlis ? nama || (slot.programRasmi ? pengisian : nama) : pengisian || getNamaProgram(slot) }
}

/** Satu kuliah atau program dalam ayat, cth. "Ahad, 3 Jan, Maghrib (Ustaz Ali)". `hari` = teks hari dan tarikhnya. */
export function sebutSlot(slot, hari, penceramahAktif) {
  const { tajuk } = butiranSlot(slot, penceramahAktif)
  return `${[hari, slot.waktu].filter(Boolean).join(", ")} (${tajuk === belumAda(slot) ? tajuk.toLowerCase() : tajuk})`
}

/** Seperti butiranSlot tetapi kekal dengan penceramah asal, untuk helaian tempat pengganti dipilih. */
export const butiranAsal = (slot, penceramahAktif) => butiranSlot({ ...slot, ganti: "" }, penceramahAktif)

/** Penceramah asal yang digantikan; "" jika tiada (atau pengganti belum dipilih). */
export const digantikan = s => (s.status === "Ganti" && s.ganti && s.ganti !== s.penceramah && s.penceramah) || ""

export const LABEL_POSTER = { poster: "Poster", makluman: "Poster makluman" }
export const ditangguh = s => s.ditangguhJadual || s.status === "Tangguh"

/** Poster yang boleh dijana: tiada bagi kuliah yang dibatalkan; "makluman" bagi yang ditangguhkan (hari ini dan akan datang sahaja),
 *  "poster" bagi kuliah yang berlangsung dan penceramahnya bergambar (program besar: sentiasa, dengan poster siap atau poster yang dijana; Qiamullail: asalkan ada imam); "" jika tiada. */
export function jenisPoster(slot, iso, hariIni, semPenceramah) {
  if (slot.ditangguhJadual) return ""
  if (ditangguh(slot)) return iso >= hariIni && namaSebenar(slot) ? "makluman" : ""
  return posterSiap(slot) || adaPosterSlot(slot, semPenceramah) ? "poster" : ""
}
/** Poster siap program besar masih boleh digunakan (program berlangsung, penceramahnya tidak diganti). */
export const posterSiap = s => !!s.programRasmi && !!s.posterUrl && !ditangguh(s) && s.status !== "Ganti"
const adaPosterSlot = (slot, semPenceramah) =>
  !(slot.status === "Ganti" && !slot.ganti) && (slot.waktu === QIAM ? !!namaSebenar(slot) : slot.programRasmi ? !!slot.jenisProgram : !!semPenceramah.find(p => p.nama === namaSebenar(slot))?.gambar_url)

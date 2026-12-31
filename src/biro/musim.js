// Ramadan dan raya: mengubah templat biasa antara dua tarikh Masihi yang ditetapkan pengguna setiap tahun.
//   mula … (raya − 1)    : Ramadan. Hanya program dalam `terus` ikut templat, tanpa sarapan; Kuliah Asar setiap hari.
//   raya … (sambung − 1) : cuti, tiada kuliah.
//   Malam ganjil 21 … 29  : Qiamullail, awal pagi tarikh Ramadan yang sama (malam 23 = sebelum Subuh 23 Ramadan).
import { PENGAJIAN_AM, QIAM } from "./konstanta.js"
import { awalRejab } from "./hijri.js"
import { getNamaProgram } from "./program.js"
import { cariPenceramahDalam, teksPengisian } from "./slot.js"
import { hariDari, tambahHari, tarikhKeISO } from "./tarikh.js"

export const HARI_MINGGU = ["Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu", "Ahad"]
const TERUS_LALAI = ["Kuliah Subuh", "Kuliah Duha", "Tazkirah Jumaat", "Majlis Zikir", "Kelas Muslimat"]
const ASAR_LALAI = ["Ustaz Hasmadi bin Omar", "Ustaz Dr. Mohd Shafiq bin Sahimi", "Ustaz Hj. Mohamad bin Abdullah", "Ustaz Hafizul Izani bin Lutfi Amir", "Ustaz Faiz bin Abd Rashid", "Ustaz Hj. Omar bin Abu Bakar", "Ustaz Hj. Ishak bin Nor"]
const KADAR_ASAR = 100, KADAR_QIAM = 100, MALAM_QIAM = [21, 23, 25, 27, 29], HARI_RAMADAN = 30, HARI_CUTI = 9

const selisih = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
const kata = nama => (nama || "").toLowerCase().replace(/[.']/g, "").split(/\s+/).filter(k => k && !["ustaz", "ustazah", "hj", "haji", "hajah", "dr", "bin", "binti"].includes(k))

/** Penceramah tunggal yang namanya mengandungi semua perkataan `nama` (gelaran diabaikan); undefined jika tiada atau lebih daripada seorang. */
function padanLonggar(senarai, nama) {
  const calon = senarai.filter(p => { const k = kata(p.nama); return kata(nama).every(x => k.includes(x)) })
  return calon.length === 1 ? calon[0] : undefined
}

/** Pembaca tarikh Hijri (kalendar Umm al-Qura dalam pelayar): iso → { day, month, year }; null jika tidak disokong. */
function pembacaHijri() {
  try {
    const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" })
    if (!f.resolvedOptions().calendar.startsWith("islamic")) return null
    return iso => Object.fromEntries(f.formatToParts(new Date(iso + "T00:00:00Z")).map(x => [x.type, x.value]))
  } catch { return null }
}

/** Anggaran 1 Ramadan akan datang; "" jika tidak disokong. */
export function anggaranRamadan(dariISO) {
  const baca = pembacaHijri()
  if (baca) for (let i = 0, iso = dariISO; i < 400; i++, iso = tambahHari(iso, 1)) {
    const { day, month } = baca(iso)
    if (month === "9" && day === "1") return iso
  }
  return ""
}

/** "1448" bagi Ramadan yang bermula pada `mula`; "" jika tidak disokong. */
export const tahunHijri = mula => pembacaHijri()?.(tambahHari(mula, 10)).year || ""

export function tarikhLalai(hariIni) {
  const mula = anggaranRamadan(hariIni)
  return mula ? { mula, raya: tambahHari(mula, HARI_RAMADAN), sambung: tambahHari(mula, HARI_RAMADAN + HARI_CUTI) } : { mula: "", raya: "", sambung: "" }
}

export const qiamLalai = () => ({
  masa: "4.10 – 5.30 pagi",
  tentatif: "4.00 pagi: Kehadiran jemaah\n4.10 pagi: Solat sunat tahajjud, taubat, hajat dan tasbih\n5.15 pagi: Selesai dan jamuan sahur",
  malam: MALAM_QIAM.map(malam => ({ malam, penceramah: "", idPenceramah: "", kadar: KADAR_QIAM })),
})
/** Tarikh (awal pagi) bagi satu malam Ramadan; "" jika 1 Ramadan belum diisi. */
export const tarikhQiam = (mula, malam) => (mula ? tambahHari(mula, malam - 1) : "")

/** Semua hari Ramadan: [{ ke, iso }, …]. */
export function hariRamadan({ mula, raya }) {
  const hari = []
  for (let iso = mula, ke = 1; iso < raya; iso = tambahHari(iso, 1), ke++) hari.push({ ke, iso })
  return hari
}

/** Tetapan permulaan untuk skrin; belum berkuat kuasa sehingga disimpan. */
export function musimLalai(hariIni, penceramahAktif) {
  return {
    ...tarikhLalai(hariIni), terus: TERUS_LALAI, masaAsar: "", qiam: qiamLalai(),
    asar: HARI_MINGGU.map((hari, i) => {
      const p = padanLonggar(penceramahAktif, ASAR_LALAI[i])
      return { hari, penceramah: p?.nama || "", idPenceramah: p?.id || "", kadar: KADAR_ASAR }
    }),
  }
}

/** Nama penceramah Asar dan imam Qiamullail mengikut Rujukan semasa (nama mungkin sudah ditukar selepas tetapan disimpan). */
export function segarkanMusim(musim, senarai) {
  const segar = x => ({ ...x, penceramah: senarai.find(p => p.id === x.idPenceramah)?.nama || x.penceramah })
  return musim && { ...musim, asar: (musim.asar || []).map(segar), ...(musim.qiam ? { qiam: { ...musim.qiam, malam: musim.qiam.malam.map(segar) } } : {}) }
}

/** Masalah pada tarikh (tidak boleh disimpan); "" jika betul. */
export function ralatMusim(m) {
  if (!m.mula || !m.raya || !m.sambung) return "Isi ketiga-tiga tarikh."
  const puasa = selisih(m.mula, m.raya)
  if (puasa !== 29 && puasa !== 30) return "Hari raya mesti 29 atau 30 hari selepas 1 Ramadan."
  if (m.sambung < m.raya) return "Kuliah bersambung mesti selepas hari raya."
  return ""
}
export const kiraHari = m => ({ puasa: selisih(m.mula, m.raya), cuti: selisih(m.raya, m.sambung) })

/** "ramadan" | "cuti" | "" (hari biasa) untuk satu tarikh ISO. */
export function fasa(iso, musim) {
  if (!iso || !musim || ralatMusim(musim) || iso < musim.mula || iso >= musim.sambung) return ""
  return iso < musim.raya ? "ramadan" : "cuti"
}

const ditangguh = (slot, iso, musim) => { const f = fasa(iso, musim); return f === "cuti" || (f === "ramadan" && !musim.terus.includes(getNamaProgram(slot))) }

/** Slot templat pada satu tarikh selepas musim diambil kira; null jika kuliah itu tidak diadakan. */
export function slotMusim(slot, iso, musim) {
  if (ditangguh(slot, iso, musim)) return null
  return fasa(iso, musim) === "ramadan" && slot.sarapan ? { ...slot, sarapan: 0 } : slot
}

/** Pengisian dan kitab khusus Kuliah Asar satu hari ("Tafsir – Kitab …"); "" jika Pengajian Am tanpa kitab. */
export const pengisianAsar = a => (a.kitab || (a.pengisian && a.pengisian !== PENGAJIAN_AM) ? teksPengisian({ pengisian: a.pengisian || PENGAJIAN_AM, kitab: a.kitab }) : "")

/** Kuliah Asar Ramadan pada satu tarikh; null jika bukan Ramadan. */
export function kuliahAsar(iso, musim) {
  const a = fasa(iso, musim) === "ramadan" && musim.asar.find(x => x.hari === hariDari(iso))
  return a ? { waktu: "Asar", hari: a.hari, penceramah: a.penceramah, idPenceramah: a.idPenceramah, pengisian: pengisianAsar(a), kadar: Number(a.kadar) || 0, masaKustom: musim.masaAsar || "", musim: "ramadan" } : null
}

/** Qiamullail pada awal pagi satu tarikh; null jika bukan malam ganjil 10 malam terakhir. */
export function qiamullail(iso, musim) {
  const q = fasa(iso, musim) === "ramadan" && musim.qiam?.malam.find(x => tarikhQiam(musim.mula, x.malam) === iso)
  return q ? { waktu: QIAM, hari: hariDari(iso), penceramah: q.penceramah, idPenceramah: q.idPenceramah, pengisian: `Malam ${q.malam} Ramadan`, kadar: Number(q.kadar) || 0, masaKustom: musim.qiam.masa || "", musim: "ramadan" } : null
}
/** Semua yang ditambah oleh musim pada satu tarikh. */
export const tambahanMusim = (iso, musim) => [qiamullail(iso, musim), kuliahAsar(iso, musim)].filter(Boolean)

export const bulanDalamMusim = (yyyymm, musim) => !!musim && !ralatMusim(musim) && yyyymm >= musim.mula.slice(0, 7) && yyyymm <= musim.sambung.slice(0, 7)

/** Gambar Ramadan (Kuliah Asar, Qiamullail) boleh dikongsi dari 1 Rejab hingga sehari sebelum raya, tanpa mengira bulan Masihi yang dibuka. */
export const musimKongsi = (hariIni, musim) => !!musim && !ralatMusim(musim) && hariIni >= awalRejab(musim.mula) && hariIni < musim.raya

/** Slot yang sudah direkod atau diuruskan oleh pengguna: tidak disentuh semasa jadual disusun semula. */
const direkod = s => !!(s.status || s.ganti || s.sebenar || s.ditangguhJadual || s.programRasmi || s.notaProgram || s.anjakanKe || s.anjakanDari || s.dariGanjak)

/**
 * Susun semula satu bulan yang sudah dijana supaya sepadan dengan `musim` (mengubah `data` terus).
 * Hanya hari ini dan ke hadapan, dan hanya kuliah yang masih sama seperti dijana. `biasa` / `baru` = data bulan yang
 * dijana daripada templat tanpa musim / dengan musim. `lama` = tetapan sebelum ini.
 * Pulangan: { tambah, buang, ubah, kekal } (bilangan; `kekal` = patut dikeluarkan tetapi sudah direkod atau diubah).
 */
export function susunSemula(data, { bulan, hariIni, lama, musim, biasa, baru }) {
  const kira = { tambah: 0, buang: 0, ubah: 0, kekal: 0 }
  const iso = s => tarikhKeISO(s.tarikh, bulan)
  const semua = d => d.minggu.flatMap(m => m.slots)
  const asal = s => semua(biasa).find(x => iso(x) === iso(s) && x.waktu === s.waktu && x.penceramah === s.penceramah && (x.pengisian || "") === (s.pengisian || "") && getNamaProgram(x) === getNamaProgram(s))
  const barisMusim = (s, m) => tambahanMusim(iso(s), m).find(x => x.waktu === s.waktu)

  for (const m of data.minggu) m.slots = m.slots.filter(s => {
    const t = iso(s)
    if (!t || t < hariIni) return true
    if (s.musim) {
      const a = barisMusim(s, musim), l = barisMusim(s, lama)
      if (direkod(s)) { if (!a) kira.kekal++; return true }
      if (!a) { kira.buang++; return false }
      let berubah = false
      const samakan = (...medan) => { if (l && s[medan[0]] === l[medan[0]] && s[medan[0]] !== a[medan[0]]) { medan.forEach(k => { s[k] = a[k] }); berubah = true } }
      samakan("penceramah", "idPenceramah"); samakan("kadar"); samakan("masaKustom"); samakan("pengisian")
      if (berubah) kira.ubah++
      return true
    }
    if (ditangguh(s, t, musim)) {
      if (!direkod(s) && asal(s)) { kira.buang++; return false }
      if (!s.programRasmi) kira.kekal++
      return true
    }
    if (direkod(s)) return true
    if (fasa(t, musim) === "ramadan" && Number(s.sarapan) > 0) { s.sarapan = 0; kira.ubah++ }
    else if (!fasa(t, musim) && fasa(t, lama) === "ramadan" && !Number(s.sarapan) && Number(asal(s)?.sarapan) > 0) { s.sarapan = asal(s).sarapan; kira.ubah++ }
    return true
  })

  for (const [i, m] of baru.minggu.entries()) for (const s of m.slots) {
    const t = iso(s)
    if (!t || t < hariIni || semua(data).some(x => iso(x) === t && x.waktu === s.waktu)) continue
    // Kuliah biasa yang tiada mungkin dipadam sendiri oleh pengguna: kembalikan hanya jika dahulu dikeluarkan oleh tetapan ini
    if (!s.musim && !ditangguh(s, t, lama)) continue
    while (data.minggu.length <= i) data.minggu.push({ id: crypto.randomUUID(), label: baru.minggu[data.minggu.length].label, agihan: 0, slots: [] })
    data.minggu[i].slots.push(s)
    kira.tambah++
  }
  return kira
}

/** Penceramah Asar yang sudah tiada atau tidak aktif dalam Rujukan. */
export const asarPerluSemak = (musim, penceramahAktif) => musim.asar.filter(a => !a.penceramah || !cariPenceramahDalam(penceramahAktif, a.penceramah))

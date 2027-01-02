import { QIAM } from "./konstanta.js"
import { programSlot } from "./program.js"
import { TAKWIM } from "./takwim.js"
import { tambahHari } from "./tarikh.js"

const NAMA_TAKWIM = ["Subuh", "Syuruk", "Zohor", "Asar", "Maghrib", "Isyak"]
const RASMI = new Map(TAKWIM.trim().split("\n").map(b => { const [t, ...w] = b.split(" "); return [t, w] }))
/** Adakah waktu tarikh ini daripada takwim rasmi (bukan kiraan)? */
export const adaTakwim = iso => RASMI.has(iso)

// Bagi tarikh di luar takwim (src/biro/takwim.js), waktu solat Muar dikira dalam aplikasi — tiada API luar.
// Kaedah: sudut Subuh/Isyak 18°, Asar mazhab Syafie, zon masa Malaysia (UTC+8).
// Ketepatan ± beberapa minit berbanding jadual rasmi JAKIM; memadai utk ambang "2 jam selepas masuk waktu".
const LAT = 2.0442, LONG = 102.5689, ZON = 8
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI

/** Waktu solat (minit sejak tengah malam, waktu Malaysia) utk tarikh ISO "YYYY-MM-DD". */
export function waktuSolatMuar(iso) {
  const rasmi = RASMI.get(iso)
  return rasmi ? Object.fromEntries(rasmi.map((x, i) => [NAMA_TAKWIM[i], Number(x.slice(0, 2)) * 60 + Number(x.slice(2))])) : kiraWaktuSolat(iso)
}

function kiraWaktuSolat(iso) {
  const [y, m, d] = iso.split("-").map(Number)
  const hariTahun = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5)
  const g = 2 * Math.PI / 365 * (hariTahun - 1)
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const dek = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const tengahHari = 720 - 4 * LONG - eqt + ZON * 60
  const sudutJam = altDeg => {
    const c = (Math.sin(rad(altDeg)) - Math.sin(rad(LAT)) * Math.sin(dek)) / (Math.cos(rad(LAT)) * Math.cos(dek))
    return deg(Math.acos(Math.max(-1, Math.min(1, c)))) * 4 // minit
  }
  const altAsar = deg(Math.atan(1 / (1 + Math.tan(Math.abs(rad(LAT) - dek)))))
  return {
    Subuh: Math.round(tengahHari - sudutJam(-18)),
    Syuruk: Math.round(tengahHari - sudutJam(-0.833)),
    Zohor: Math.round(tengahHari + 2),
    Asar: Math.round(tengahHari + sudutJam(altAsar)),
    Maghrib: Math.round(tengahHari + sudutJam(-0.833) + 1),
    Isyak: Math.round(tengahHari + sudutJam(-18)),
  }
}

/** Baca "9.00 pagi – 10.30 pagi" / "8:30 – 9:30 pagi" → { mula, akhir } dalam minit (null jika tak boleh dibaca). */
export function bacaMasa(teks) {
  if (!teks) return null
  const re = /(\d{1,2})\s*[.:]\s*(\d{2})\s*(pagi|tengah\s*hari|petang|malam)?/gi
  const padan = [...String(teks).matchAll(re)]
  if (padan.length < 2) return null // perlukan mula & tamat
  const kongsi = (padan.map(x => x[3]).filter(Boolean).pop() || "").toLowerCase().replace(/\s+/g, " ")
  const ubah = x => {
    let h = Number(x[1]); const min = Number(x[2])
    if (h > 23 || min > 59) return null
    const tempoh = (x[3] || kongsi).toLowerCase().replace(/\s+/g, " ")
    if (tempoh === "pagi") { if (h === 12) h = 0 }
    else if (tempoh === "tengah hari") { if (h >= 1 && h <= 5) h += 12 }
    else if (tempoh === "petang" || tempoh === "malam") { if (h < 12) h += 12 }
    else if (h >= 1 && h <= 6) h += 12 // tiada penanda: anggap petang utk jam kecil
    return h * 60 + min
  }
  let mula = ubah(padan[0]); const akhir = ubah(padan[padan.length - 1])
  if (mula == null || akhir == null) return null
  if (mula > akhir && !padan[0][3]) mula -= 12 * 60 // cth "11.00 – 1.00 petang"
  return { mula, akhir }
}
export const akhirMasaMinit = teks => bacaMasa(teks)?.akhir ?? null
export const mulaMasaMinit = teks => bacaMasa(teks)?.mula ?? null

const MAS_AMBANG_JAM = 2
const MULA_DUHA_LALAI = 9 * 60 // jika masa Duha tak boleh dibaca: anggap bermula 9.00 pagi

export const majlisYasin = slot => programSlot(slot) === "Majlis Yasin dan Tahlil"
/** Kelas Pegawai (sahaja): dikira Hadir tepat 12.00 tengah malam hari itu (iaitu bila hari itu sudah berlalu). */
export const kelasPegawai = slot => programSlot(slot) === "Kelas Pegawai"

/** Minit (waktu Malaysia) selepas itu slot ditanda Hadir secara automatik (kelas pegawai: lihat patutHadirAuto). */
export function ambangHadirAuto(slot, iso, teksMasa) {
  if (slot.waktu === "Duha" || slot.muslimat) {
    // Duha & kelas HELWA: 2 jam dari masa MULA slot
    const mula = mulaMasaMinit(teksMasa)
    if (mula != null) return mula + MAS_AMBANG_JAM * 60
    if (slot.waktu === "Duha") return MULA_DUHA_LALAI + MAS_AMBANG_JAM * 60
  }
  const w = waktuSolatMuar(iso)
  if (slot.waktu === QIAM) return w.Subuh // selesai sebelum Subuh
  const asas = { Subuh: w.Subuh, Asar: w.Asar, Maghrib: w.Maghrib, Isyak: w.Isyak, Jumaat: w.Zohor, Duha: w.Syuruk + 28 }[slot.waktu]
  return (asas ?? w.Zohor) + MAS_AMBANG_JAM * 60
}

/** Tarikh (YYYY-MM-DD) & minit semasa di Malaysia, tanpa bergantung pada zon peranti. */
export function sekarangMalaysia(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map(x => [x.type, x.value]))
  return { iso: `${p.year}-${p.month}-${p.day}`, minit: Number(p.hour) * 60 + Number(p.minute) }
}

/** Sudahkah kuliah ini berlangsung? (Kelas Pegawai: bila hari itu berlalu; Majlis Yasin ikut masa biasa) */
export function sudahBerlangsung(slot, iso, teksMasa, sekarang) {
  if (!iso || iso > sekarang.iso) return false
  if (iso < sekarang.iso) return true
  if (kelasPegawai(slot)) return false // tepat 12.00 tengah malam = apabila hari itu berlalu
  return sekarang.minit >= ambangHadirAuto(slot, iso, teksMasa)
}

/** Patutkah slot ini ditanda Hadir auto sekarang? (status kosong, ada penceramah, tarikh/ambang telah lepas; Kelas Pegawai = bila hari itu berlalu) */
export function patutHadirAuto(slot, iso, teksMasa, sekarang) {
  if (slot.status || slot.ditangguhJadual || slot.autoTutup) return false
  if (!(slot.penceramah || "").trim()) return false
  return sudahBerlangsung(slot, iso, teksMasa, sekarang)
}

/** Keadaan langit semasa untuk kepala skrin: fajar | siang | petang | senja | malam, ikut waktu solat Muar. */
export function langitSemasa({ iso, minit }) {
  const w = waktuSolatMuar(iso)
  if (minit < w.Subuh - 20 || minit >= w.Isyak) return "malam"
  if (minit < w.Syuruk) return "fajar"
  if (minit < w.Asar) return "siang"
  return minit < w.Maghrib - 20 ? "petang" : "senja"
}

const IQAMAH = { Subuh: 15, Syuruk: null, Zohor: 10, Asar: 10, Maghrib: 10, Isyak: 10 } // minit selepas azan; Syuruk tiada solat

const MASUK = 3, SEKARANG = 2 // minit ayat "Sudah masuk waktu" (tempoh azan) dan "Iqamah … Sekarang" dipaparkan

const hariJumaat = iso => new Date(iso + "T00:00:00Z").getUTCDay() === 5

/** Semua waktu pada satu hari: [{ waktu, minit, iqamah }]; `iqamah` null bagi Syuruk dan Jumaat, atau tanpa takwim rasmi. */
export function waktuSehari(iso) {
  const w = waktuSolatMuar(iso)
  return Object.keys(IQAMAH).map(n => {
    const waktu = n === "Zohor" && hariJumaat(iso) ? "Jumaat" : n
    return { waktu, minit: w[n], iqamah: IQAMAH[n] && waktu !== "Jumaat" && adaTakwim(iso) ? w[n] + IQAMAH[n] : null }
  })
}

/** Azan (atau Syuruk) seterusnya, atau keadaan selepas masuk waktu: { waktu, jenis, minit, lagi, rasmi, iso }; `iso` = tarikh waktu itu.
 *  jenis: "azan" → "masuk" (semasa azan) → "iqamah" (kiraan) → "sekarang" (iqamah) → azan seterusnya. `lagi` = minit ke azan atau iqamah; null jika tiada.
 *  Jumaat tiada kiraan iqamah kerana khutbah menyusul azan ("masuk" sahaja, `lagi` null). Syuruk: "azan" sebelum terbit, kemudian "syuruk" seketika.
 *  Tanpa takwim rasmi, tiada kiraan minit dipaparkan. */
export function solatSeterusnya({ iso, minit }) {
  const w = waktuSolatMuar(iso), jumaat = hariJumaat(iso), rasmi = adaTakwim(iso)
  for (const n of Object.keys(IQAMAH)) {
    const waktu = n === "Zohor" && jumaat ? "Jumaat" : n
    if (minit < w[n]) return { waktu, jenis: "azan", minit: w[n], lagi: w[n] - minit, rasmi, iso }
    if (!rasmi) continue
    const selepas = minit - w[n], lagi = IQAMAH[n] - selepas, x = { waktu, minit: w[n], lagi, rasmi, iso }
    if (n === "Syuruk") { if (selepas < MASUK) return { ...x, jenis: "syuruk", lagi: null } }
    else if (waktu === "Jumaat") { if (lagi > 0) return { ...x, jenis: "masuk", lagi: null } }
    else if (lagi > -SEKARANG) return { ...x, jenis: selepas < MASUK ? "masuk" : lagi > 0 ? "iqamah" : "sekarang" }
  }
  const esok = tambahHari(iso, 1), subuh = waktuSolatMuar(esok).Subuh
  return { waktu: "Subuh", jenis: "azan", minit: subuh, lagi: 1440 - minit + subuh, rasmi: adaTakwim(esok), iso: esok }
}

const TEMPOH_SOLAT = 30, TEMPOH_JUMAAT = 60 // minit selepas azan: solat waktu itu masih dikira sedang berlangsung
/** Waktu tugas yang sedang berlangsung atau seterusnya pada hari itu (Subuh … Isyak; Jumaat = Zohor), atau null selepas Isyak. */
export function waktuTugas({ iso, minit }) {
  const w = waktuSolatMuar(iso)
  return ["Subuh", "Zohor", "Asar", "Maghrib", "Isyak"].find(n => minit < w[n] + (n === "Zohor" && hariJumaat(iso) ? TEMPOH_JUMAAT : TEMPOH_SOLAT)) || null
}

/** 1158 → "7.18 malam" */
export const jam12 = m => { const j = Math.floor(m / 60); return `${j % 12 || 12}.${String(m % 60).padStart(2, "0")} ${j < 12 ? "pagi" : j < 14 ? "tengah hari" : j < 19 ? "petang" : "malam"}` }
/** 200 → "3 jam 20 minit lagi" */
export const tempohLagi = m => `${[m >= 60 && `${Math.floor(m / 60)} jam`, m % 60 > 0 && `${m % 60} minit`].filter(Boolean).join(" ")} lagi`

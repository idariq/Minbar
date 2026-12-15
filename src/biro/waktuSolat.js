// Waktu solat Muar, Johor (zon JAKIM JHR04) dikira dalam aplikasi — tiada API luar.
// Kaedah: sudut Subuh/Isyak 18°, Asar mazhab Syafie, zon masa Malaysia (UTC+8).
// Ketepatan ± beberapa minit berbanding jadual rasmi JAKIM; memadai utk ambang "2 jam selepas masuk waktu".
const LAT = 2.0442, LONG = 102.5689, ZON = 8
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI

/** Waktu solat (minit sejak tengah malam, waktu Malaysia) utk tarikh ISO "YYYY-MM-DD". */
export function waktuSolatMuar(iso) {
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

/** "9.00 pagi – 10.30 pagi" / "8:30 – 9:30 pagi" → minit tamat (10:30 → 630). null jika tak boleh dibaca. */
export function akhirMasaMinit(teks) {
  if (!teks) return null
  const re = /(\d{1,2})\s*[.:]\s*(\d{2})\s*(pagi|tengah\s*hari|petang|malam)?/gi
  const padan = [...String(teks).matchAll(re)]
  if (padan.length < 2) return null // perlukan mula & tamat
  const akhir = padan[padan.length - 1]
  let h = Number(akhir[1]); const min = Number(akhir[2])
  if (h > 23 || min > 59) return null
  const tempoh = (akhir[3] || padan.map(x => x[3]).filter(Boolean).pop() || "").toLowerCase().replace(/\s+/g, " ")
  if (tempoh === "pagi") { if (h === 12) h = 0 }
  else if (tempoh === "tengah hari") { if (h >= 1 && h <= 5) h += 12 }
  else if (tempoh === "petang" || tempoh === "malam") { if (h < 12) h += 12 }
  else if (h >= 1 && h <= 6) h += 12 // tiada penanda: anggap petang utk jam kecil
  return h * 60 + min
}

const MAS_AMBANG_JAM = 2
const CUTOFF_JAM = { Duha: 11 }

/** Minit (waktu Malaysia) selepas itu slot ditanda Hadir secara automatik. */
export function ambangHadirAuto(slot, iso, teksMasa) {
  if (slot.waktu === "Duha" || slot.muslimat) {
    const akhir = akhirMasaMinit(teksMasa)
    if (akhir != null) return akhir
    if (slot.waktu === "Duha") return CUTOFF_JAM.Duha * 60
  }
  const w = waktuSolatMuar(iso)
  const asas = { Subuh: w.Subuh, Asar: w.Asar, Maghrib: w.Maghrib, Isyak: w.Isyak, Jumaat: w.Zohor, Duha: w.Syuruk + 28 }[slot.waktu]
  return (asas ?? w.Zohor) + MAS_AMBANG_JAM * 60
}

/** Tarikh (YYYY-MM-DD) & minit semasa di Malaysia, tanpa bergantung pada zon peranti. */
export function sekarangMalaysia(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map(x => [x.type, x.value]))
  return { iso: `${p.year}-${p.month}-${p.day}`, minit: Number(p.hour) * 60 + Number(p.minute) }
}

/** Patutkah slot ini ditanda Hadir auto sekarang? (status kosong, ada penceramah, tarikh/ambang telah lepas) */
export function patutHadirAuto(slot, iso, teksMasa, sekarang) {
  if (slot.status || slot.ditangguhJadual || slot.autoTutup) return false
  if (!(slot.penceramah || "").trim() || !iso) return false
  if (iso < sekarang.iso) return true
  if (iso > sekarang.iso) return false
  return sekarang.minit >= ambangHadirAuto(slot, iso, teksMasa)
}

import { BULAN_MULA_LAPORAN, adaLejar, isninAhad, kiraLejar, kosSlot, slotLayak } from "./lejar.js"
import { WAKTU_SORT } from "./konstanta.js"
import { formatTarikh, tarikhKeISO } from "./tarikh.js"

/**
 * Serahan wang bendahari: jumlah dikira daripada jadual (slot mula → tarikh hingga) + wang sendiri yang belum diganti.
 * Serahan boleh merentas ke bulan seterusnya: ia direkod sekali dalam bulan yang dibuka, dan lebihannya masuk ke bulan
 * seterusnya sebagai baki bawaan (segerakBakiLalu).
 * Rekodnya ialah satu terimaan biasa dalam lejar dengan medan tambahan { mula, hingga (ISO), disahkan (masa ISO) }.
 */

/** Slot yang boleh dimulakan dengan serahan. */
export const bolehSerahan = (slot, data) => adaLejar(data) && slotLayak(slot) && kosSlot(slot) > 0 && slot.status !== "Tangguh"

/** Adakah baki bulan sebelumnya dibawa masuk secara automatik ke bulan ini? */
export const terimaBawaan = (data, bulan) => adaLejar(data) && !data.lejar.bukaanManual && bulan > BULAN_MULA_LAPORAN

/** Semua kuliah bersaguhati, ikut kronologi: [{ slot, iso, kos }]. `hadapan` = { data, bulan } bulan seterusnya (pilihan). */
export function slotSerahan(data, bulan, hadapan) {
  if (hadapan) return [...slotSerahan(data, bulan), ...slotSerahan(hadapan.data, hadapan.bulan)]
  return (data?.minggu || []).flatMap(m => m.slots || []).filter(s => bolehSerahan(s, data))
    .map(slot => ({ slot, iso: tarikhKeISO(slot.tarikh, bulan), kos: kosSlot(slot) })).filter(x => x.iso)
    .sort((a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9))
}

/** Slot mula cadangan (tanpa memilih slot): kuliah pertama dari hari ini yang belum diliputi serahan terdahulu.
 *  `terimaan` = serahan bulan ini serta serahan bulan lalu yang merentas ke bulan ini. */
export function mulaCadangan(terimaan, senarai, hariIni) {
  const liputi = (terimaan || []).map(t => t.hingga || "").sort().at(-1) || ""
  return senarai.find(x => x.iso >= hariIni && x.iso > liputi)?.slot.id ?? null
}

/** Tarikh hingga lalai: kuliah terakhir sebelum atau pada Ahad minggu slot mula. */
export function hinggaLalai(senarai, mulaId) {
  const i = senarai.findIndex(x => x.slot.id === mulaId)
  if (i < 0) return ""
  const { ahad } = isninAhad(senarai[i].iso)
  return senarai.slice(i).filter(x => x.iso <= ahad).at(-1).iso
}

/**
 * Kira satu serahan. Hasil: { dalam, hari: [{ iso, bil, kos }], kos, ganti, jumlah, bakiBebas, bertindih }.
 *  ganti     = wang sendiri untuk kuliah di LUAR julat (kuliah dalam julat yang sudah dibayar tidak dikira dua kali)
 *  bakiBebas = duit di tangan yang tiada kuliah menunggunya (cth. kuliah ditangguh); dimaklumkan, tidak ditolak
 *  bertindih = serahan terdahulu yang turut meliputi slot mula
 * Pilihan: `hadapan` = { data, bulan } bulan seterusnya; `lalu` = terimaan bulan sebelumnya.
 */
export function kiraSerahan(data, bulan, mulaId, hingga, { hadapan, lalu = [] } = {}) {
  const senarai = slotSerahan(data, bulan, hadapan)
  const i = senarai.findIndex(x => x.slot.id === mulaId)
  const dalam = i < 0 ? [] : senarai.slice(i).filter(x => x.iso <= hingga)
  const id = new Set(dalam.map(x => x.slot.id))
  const luar = kiraLejar({ ...data, minggu: (data.minggu || []).map(m => ({ ...m, slots: (m.slots || []).map(s => (id.has(s.id) ? { ...s, sebenar: false } : s)) })) }, bulan)
  const kos = dalam.reduce((a, x) => a + x.kos, 0)
  const menunggu = senarai.slice(0, Math.max(0, i)).filter(x => !x.slot.status).reduce((a, x) => a + x.kos, 0)
  const hari = []
  for (const x of dalam) {
    if (hari.at(-1)?.iso !== x.iso) hari.push({ iso: x.iso, bil: 0, kos: 0 })
    hari.at(-1).bil++; hari.at(-1).kos += x.kos
  }
  return {
    dalam, hari, kos, ganti: luar.tuntutanAkhir, jumlah: kos + luar.tuntutanAkhir, bakiBebas: Math.max(0, luar.bakiAkhir - menunggu),
    bertindih: i < 0 ? null : [...lalu, ...(data.terimaan || [])].find(t => t.mula && t.hingga && t.mula <= senarai[i].iso && t.hingga >= senarai[i].iso) || null,
  }
}

/** Jumlah yang ditaip sendiri cukup hingga kuliah mana (selepas menolak ganti)? null = tidak cukup untuk satu kuliah pun. */
export function cukupHingga(senarai, mulaId, wang) {
  const i = senarai.findIndex(x => x.slot.id === mulaId)
  let akhir = null
  for (const x of i < 0 ? [] : senarai.slice(i)) {
    if ((wang -= x.kos) < 0) break
    akhir = x
  }
  return akhir
}

/** Masa pengesahan → "6 Jan, 9.40 pagi" (waktu Malaysia). */
export function masaSah(isoMasa, format = formatTarikh) {
  const d = new Date(isoMasa || "")
  if (isNaN(d)) return ""
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map(x => [x.type, x.value]))
  const j = Number(p.hour)
  return `${format(`${p.year}-${p.month}-${p.day}`)}, ${j % 12 || 12}.${p.minute} ${j < 12 ? "pagi" : j < 14 ? "tengah hari" : j < 19 ? "petang" : "malam"}`
}

/** Teks ringkas untuk senarai dan laporan; "" jika belum disahkan. */
export const teksSah = t => (t?.disahkan ? `Disahkan bendahari ${masaSah(t.disahkan)}` : "")

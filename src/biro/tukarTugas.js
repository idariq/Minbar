// Tukar tugas secara sukarela: dua pegawai dalam peranan yang sama bertukar waktu yang sama banyak dalam bulan yang sama, selepas jadual dikunci.
// Bukan penggantian: rancangan (`imamAsal` / `bilalAsal`) turut bertukar, jadi kehadiran, "Saya ganti" dan laporan terus mengikut pegawai baharu.
// Setiap tukaran disimpan dalam `data.tukaran`: { id, peranan, a, b, slotA, slotB, oleh, pada } — slotA milik a kini milik b, dan sebaliknya; `oleh` "" = biro.
// Had yang sama disemak semula di pelayan (portal_tukar dalam 00000022_tukar_tugas.sql).
import { NAMA_WAKTU, semuaSlot } from "./pegawai.js"
import { waktuSolatMuar } from "./waktuSolat.js"

const LAWAN = { imam: "bilal", bilal: "imam" }

/** `kini` = { iso, minit }: waktu yang azannya sudah masuk tidak boleh ditukar. Tanpa `kini` (biro) semua waktu boleh. */
const belumTiba = (slot, kini) => !kini || slot.tarikh > kini.iso || (slot.tarikh === kini.iso && waktuSolatMuar(kini.iso)[slot.waktu] > kini.minit)
const milik = (slot, peranan, nama) => slot[peranan] === nama && slot[`${peranan}Asal`] === nama

/** Hari yang tugasnya boleh ditukar oleh seseorang: [{ tarikh, hari, slots }]. Waktu yang sudah diganti orang lain tidak termasuk. */
export function hariBoleh(data, peranan, nama, kini) {
  const hari = new Map()
  if (data?.dikunci && nama) for (const s of semuaSlot(data)) if (milik(s, peranan, nama) && belumTiba(s, kini)) {
    if (!hari.has(s.tarikh)) hari.set(s.tarikh, { tarikh: s.tarikh, hari: s.hari, slots: [] })
    hari.get(s.tarikh).slots.push(s)
  }
  return [...hari.values()].sort((x, y) => x.tarikh.localeCompare(y.tarikh))
}

/** Waktu balasan yang dicadangkan: waktu yang sama dengan yang diberi jika ada, kemudian waktu lain mengikut urutan. */
export function cadangBalas(beri, slots) {
  const sama = slots.filter(s => beri.some(b => b.waktu === s.waktu)), lain = slots.filter(s => !sama.includes(s))
  return [...sama, ...lain].slice(0, beri.length).map(s => s.id)
}

const cari = data => new Map(semuaSlot(data).map(s => [s.id, s]))

/** Waktu yang menyebabkan seorang menjadi imam dan bilal serentak selepas ditukar: [{ nama, slot }]. */
export function tukarBertindih(data, { peranan, a, b, slotA, slotB }) {
  const slot = cari(data), semak = (ids, nama) => ids.map(id => slot.get(id)).filter(s => s?.[LAWAN[peranan]] === nama).map(s => ({ nama, slot: s }))
  return [...semak(slotA, b), ...semak(slotB, a)]
}

/** Mengubah `data` terus. */
export function terapTukar(data, tukar) {
  const slot = cari(data), { peranan: p, a, b, slotA, slotB } = tukar
  for (const [ids, nama] of [[slotA, b], [slotB, a]]) for (const id of ids) { const s = slot.get(id); s[p] = nama; s[`${p}Asal`] = nama }
  data.tukaran = [...(data.tukaran || []), tukar]
}

/** Boleh dibatalkan jika semua waktunya belum tiba (biro: bila-bila), belum diganti orang lain dan belum ditukar sekali lagi. */
export function bolehBatalTukar(data, t, kini) {
  const slot = cari(data)
  return [[t.slotA, t.b], [t.slotB, t.a]].every(([ids, nama]) => ids.every(id => { const s = slot.get(id); return s && milik(s, t.peranan, nama) && belumTiba(s, kini) }))
    && !(data.tukaran || []).slice((data.tukaran || []).indexOf(t) + 1).some(x => x.peranan === t.peranan && [...x.slotA, ...x.slotB].some(id => t.slotA.includes(id) || t.slotB.includes(id)))
}

export function batalTukar(data, id) {
  const t = (data.tukaran || []).find(x => x.id === id), slot = cari(data)
  if (!t) return
  for (const [ids, nama] of [[t.slotA, t.a], [t.slotB, t.b]]) for (const i of ids) { const s = slot.get(i); s[t.peranan] = nama; s[`${t.peranan}Asal`] = nama }
  data.tukaran = data.tukaran.filter(x => x !== t)
  if (!data.tukaran.length) delete data.tukaran
}

/** Tukaran untuk paparan, ikut tarikh terawal: { …tukaran, bahagian: [{ asal, kini, tarikh, hari, waktu }] } dengan bahagian ikut tarikh. */
export function senaraiTukar(data) {
  const slot = cari(data)
  const bahagian = (ids, asal, kini) => {
    const s = ids.map(id => slot.get(id)).filter(Boolean).sort((x, y) => NAMA_WAKTU.indexOf(x.waktu) - NAMA_WAKTU.indexOf(y.waktu))
    return { asal, kini, tarikh: s[0]?.tarikh || "", hari: s[0]?.hari || "", waktu: s.map(x => x.waktu) }
  }
  return (data?.tukaran || []).map(t => ({ ...t, rekod: t, bahagian: [bahagian(t.slotA, t.a, t.b), bahagian(t.slotB, t.b, t.a)].sort((x, y) => x.tarikh.localeCompare(y.tarikh)) }))
    .sort((x, y) => x.bahagian[0].tarikh.localeCompare(y.bahagian[0].tarikh))
}

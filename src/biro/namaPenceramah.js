import { denganTetamu } from "./programBesar.js"

/**
 * Padanan penceramah ikut rujukan stabil (`idPenceramah` = biro_penceramah.id) — nama teks kekal
 * disimpan untuk kod lama (janaan/laporan), tetapi bila nama ditukar di Rujukan, semua slot yang
 * merujuk id yang sama (atau, utk slot lama tanpa id, nama lama yang sama) dikemas bersama.
 */
const padan = (s, id, lama) => (s.idPenceramah ? s.idPenceramah === id : !!lama && s.penceramah === lama)

/** Tukar nama program (`jenisProgram`, dan `programGanti` pada kuliah yang diganti) dalam templat dan dalam data satu bulan. Bentuk hasil sama seperti di bawah. */
const tukarProgram = (senarai, lama, baru) => {
  let n = 0
  return { senarai: (senarai || []).map(x => {
    const tukar = Object.fromEntries(["jenisProgram", "programGanti"].filter(k => x[k] === lama).map(k => [k, baru]))
    return Object.keys(tukar).length ? (n++, { ...x, ...tukar }) : x
  }), kira: () => n }
}
export function tukarProgramDalamTemplat(templat, lama, baru) {
  let n = 0
  const data = (templat || []).map(g => { const h = tukarProgram(g.minggu, lama, baru); n += h.kira(); return { ...g, minggu: h.senarai } })
  return { data, n }
}
export function tukarProgramDalamBulan(bulan, lama, baru) {
  let n = 0
  const minggu = (bulan?.minggu || []).map(w => { const h = tukarProgram(w.slots, lama, baru); n += h.kira(); return { ...w, slots: h.senarai } })
  return { data: { ...bulan, minggu }, n }
}

/** Templat: [{ hari, waktu, minggu: [{ penceramah, idPenceramah }] }] → { data, n } (tak ubah asal). */
export function tukarNamaDalamTemplat(templat, id, lama, baru) {
  let n = 0
  const data = (templat || []).map(g => ({
    ...g,
    minggu: g.minggu.map(m => {
      if (!padan(m, id, lama)) return m
      n++
      return { ...m, penceramah: baru, idPenceramah: id }
    }),
  }))
  return { data, n }
}

/** Data satu bulan: { minggu: [{ slots: [...] }] } → { data, n }. Turut kemas nama "ganti" yang sama. */
export function tukarNamaDalamBulan(bulan, id, lama, baru) {
  let n = 0
  const data = {
    ...bulan,
    minggu: (bulan?.minggu || []).map(w => ({
      ...w,
      slots: (w.slots || []).map(s => {
        let t = s
        if (s.programRasmi && s.tetamu) {   // program besar: nama setiap penceramah disimpan dalam `tetamu`
          if (s.tetamu.some(x => x.idPenceramah === id)) { t = { ...t, ...denganTetamu(s.tetamu.map(x => (x.idPenceramah === id ? { ...x, nama: baru } : x))) }; n++ }
        } else if (padan(s, id, lama)) { t = { ...t, penceramah: baru, idPenceramah: id }; n++ }
        if (lama && s.ganti === lama) { t = { ...t, ganti: baru }; n++ }
        return t
      }),
    })),
  }
  return { data, n }
}

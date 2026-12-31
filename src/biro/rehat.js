// Kuliah yang direhatkan oleh Ramadan dan cuti raya. Kuliah ini tiada dalam jadual bulan itu, jadi dikira semula daripada templat
// supaya kad dan mesej memberitahu penceramah tarikh mana yang direhatkan dan bila kuliahnya bersambung.
import { bulanDalamMusim, fasa, slotMusim, tarikhLalai } from "./musim.js"
import { getNamaProgram } from "./program.js"
import { cariPenceramahDalam, ditangguh, pegawaiBertugas } from "./slot.js"
import { tarikhKeISO } from "./tarikh.js"
import { janaJadualDariTemplate } from "./templat.js"

const slotBulan = (data, bulan) => (data?.minggu || []).flatMap(m => m.slots || []).map(s => ({ ...s, iso: tarikhKeISO(s.tarikh, bulan) })).filter(s => s.iso)
const bulanTambah = (bulan, n) => { const [t, b] = bulan.split("-").map(Number); return new Date(Date.UTC(t, b - 1 + n, 1)).toISOString().slice(0, 7) }

/** Slot templat yang direhatkan dalam `bulan`: [{ …slot, iso, rehat: "ramadan" | "cuti" }], kecuali penceramah yang sudah tidak aktif.
 *  Kuliah yang masih ada dalam jadual (dikekalkan, dibatalkan atau dialihkan sendiri oleh biro) tidak termasuk. */
export function slotRehat({ bulan, data, templat, musim, semPenceramah }) {
  if (!bulanDalamMusim(bulan, musim)) return []
  const ada = slotBulan(data, bulan)
  return slotBulan(janaJadualDariTemplate(bulan, templat), bulan)
    .filter(s => s.penceramah && !pegawaiBertugas(s.penceramah) && cariPenceramahDalam(semPenceramah, s.penceramah)?.aktif !== false && !slotMusim(s, s.iso, musim))
    .filter(s => !ada.some(x => !x.musim && x.iso === s.iso && x.penceramah === s.penceramah && getNamaProgram(x) === getNamaProgram(s)))
    .map(s => ({ ...s, rehat: fasa(s.iso, musim) }))
}

/** Tarikh kuliah yang direhatkan itu bersambung pada bulan-bulan berikutnya mengikut templat; "" jika sudah bersambung dalam bulan ini (tarikhnya ada dalam kad) atau tidak diketahui.
 *  `rehat` = slot rehat seorang penceramah. */
export function tarikhSambung(rehat, { bulan, data, templat, musim }) {
  if (!rehat.length) return ""
  const nama = rehat[0].penceramah, akhir = rehat.map(s => s.iso).sort().pop(), program = rehat.map(getNamaProgram)
  const sama = s => !s.musim && s.penceramah === nama && s.iso > akhir && program.includes(getNamaProgram(s)) && !ditangguh(s)
  if (slotBulan(data, bulan).some(sama)) return ""
  for (let n = 1; n <= 3; n++) {
    const b = bulanTambah(bulan, n), jumpa = slotBulan(janaJadualDariTemplate(b, templat, musim), b).filter(sama).map(s => s.iso).sort()[0]
    if (jumpa) return jumpa
  }
  return ""
}

/** "Ramadan", "Hari Raya Aidilfitri", atau kedua-duanya. */
export const sebabRehat = rehat => [["ramadan", "Ramadan"], ["cuti", "Hari Raya Aidilfitri"]].filter(([k]) => rehat.some(s => s.rehat === k)).map(([, t]) => t).join(" dan ")

/** Bulan ini dijangka ada Ramadan atau raya, tetapi tarikhnya belum disimpan dalam Tetapan. */
export const ramadanBelumSimpan = (bulan, musim, hariIni) => !bulanDalamMusim(bulan, musim) && bulanDalamMusim(bulan, tarikhLalai(hariIni))

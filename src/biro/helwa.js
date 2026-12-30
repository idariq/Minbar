// Kuliah Muslimat: saguhati diuruskan HELWA (bukan oleh Biro Pendidikan). Slot bertanda `muslimat`.
// Hanya MAKLUMAT kepada Bendahari — TIDAK termasuk dalam Dibayar/Baki/Agihan laporan kewangan biro.
export const KADAR_HELWA = 100

/** Hadir atau diganti = kuliah berlangsung → saguhati HELWA RM100. */
export const helwaBerlangsung = s => s.status === "Hadir" || s.status === "Ganti"

/** Senarai slot HELWA bulan ini (tanpa slot yang ditangguhkan dari jadual) + ringkasan. */
export function ringkasHelwa(data) {
  const senarai = []
  ;(data?.minggu || []).forEach((m, mIdx) => (m.slots || []).forEach(slot => { if (slot.muslimat && !slot.ditangguhJadual) senarai.push({ mIdx, slot }) }))
  const hadir = senarai.filter(x => helwaBerlangsung(x.slot)).length
  return { senarai, hadir, dilapor: senarai.filter(x => x.slot.status).length, total: hadir * KADAR_HELWA }
}

// Ikon kecil pada magnet papan masjid, dilukis semula: imam (tangan qiam), bilal (tangan di telinga), noja (berambut) dan pengerusi (bersongkok).
// Satu sumber untuk skrin (SVG) dan gambar papan (canvas). Petak 24 × 24; setiap lapisan [bentuk, isian, garisan, tebal garisan]: "t" = tinta, "c" = cerah.
import { TIM_ASAL, jawatanBagi } from "./timPegawai.js"

const MUKA = ["M8 8.7a4 4.2 0 0 0 8 0a4 4.2 0 0 0-8 0Z", "c", "t"]
const KOPIAH = ["M7.5 7.6C7.3 3.9 9.2 2 12 2s4.7 1.9 4.5 5.6Z", "c", "t"]
const BADAN = "M4.5 23.4v-3.6c0-3.9 3.2-5.6 7.5-5.6s7.5 1.7 7.5 5.6v3.6Z"

export const TEBAL = 1.5
const IKON = {
  imam: [[BADAN, "t", "t"], ["M8 20.8c1.2-1.5 6.8-1.5 8 0", null, "c"], ["M9.3 18.4c1.6-.7 3.8-.7 5.4 0", null, "c"], MUKA, KOPIAH],
  // Lengan tebal supaya isyarat azan masih jelas pada saiz 18px
  bilal: [["M7 23.2v-5.4c0-2.3 2.2-3.4 5-3.4s5 1.1 5 3.4v5.4Z", "t", "t"], ["M8 17.4 2.2 14.6 6.6 9.2", null, "t", 2.6], ["M16 17.4 21.8 14.6 17.4 9.2", null, "t", 2.6],
    ["M8.5 8.6a3.5 3.7 0 0 0 7 0a3.5 3.7 0 0 0-7 0Z", "c", "t"], ["M8 7.6C7.8 4 9.5 2.2 12 2.2s4.2 1.8 4 5.4Z", "c", "t"]],
  noja: [[BADAN, "t", "t"], ["M10 14.6 12 17.4 14 14.6", null, "c"], MUKA, ["M7.6 9C6.9 4.6 8.8 2.2 12 2.2S17.1 4.6 16.4 9C15.6 6.9 14.2 6.2 12 6.2S8.4 6.9 7.6 9Z", "t", "t"]],
  pengerusi: [[BADAN, "c", "t"], ["M12 14.6v5M14.2 19.2h2.8", null, "t"], MUKA, ["M7.5 7.2 8 2.2h8l.5 5Z", "t", "t"]],
}

/** Kunci ikon seseorang mengikut jawatannya, atau undefined untuk nama di luar tim. */
export function jenisIkon(tim = TIM_ASAL, nama, peranan) {
  return jawatanBagi(tim, nama, peranan)?.replace(/\d$/, "")
}
export const lapisIkon = jenis => IKON[jenis] || []

/** Lukis ikon pada canvas; `x`, `y` = penjuru kiri atas, `saiz` = lebar dalam px. */
export function lukisIkon(ctx, jenis, x, y, saiz, tinta) {
  const warna = { t: tinta, c: "#ffffff" }
  ctx.save()
  ctx.translate(x, y); ctx.scale(saiz / 24, saiz / 24)
  ctx.lineJoin = ctx.lineCap = "round"
  for (const [d, isi, garis, tebal = TEBAL] of lapisIkon(jenis)) {
    const p = new Path2D(d)
    if (isi) { ctx.fillStyle = warna[isi]; ctx.fill(p) }
    ctx.strokeStyle = warna[garis]; ctx.lineWidth = tebal; ctx.stroke(p)
  }
  ctx.restore()
}

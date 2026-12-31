// Rupa papan magnet masjid untuk papan penuh di skrin (mengisi dan mengubah jadual): warna magnet, garis dan label. Sepadan dengan gambar papan (jana/papanPegawai.js).
// Paparan lain (tugas sendiri, senarai, borang) menggunakan `ronaPegawai`: rona yang sama tetapi lembut dan tanpa garis, serasi dengan tema app.
import { WARNA_PAPAN } from "./pegawai.js"
import { TIM_ASAL, jawatanBagi } from "./timPegawai.js"

/** Label papan: nama hari, tarikh atau waktu. */
export const gayaLabel = (jenis, tinggi) => ({ display: "block", boxSizing: "border-box", height: tinggi, ...(tinggi > 0 && { lineHeight: `${tinggi - 2}px` }), borderRadius: 6, border: `1px solid ${WARNA_PAPAN.garis}`, background: WARNA_PAPAN[jenis], color: jenis === "kini" ? "white" : WARNA_PAPAN.tinta, textAlign: "center", fontWeight: "700" })

/** Magnet: garis tepi tebal = penggantian, seperti dalam gambar papan. */
export const gayaMagnet = (warna, ganti = false, tebal = 3) => ({ boxSizing: "border-box", borderRadius: 8, border: `${ganti ? tebal : 1}px solid ${WARNA_PAPAN.garis}`, background: warna, color: WARNA_PAPAN.tinta })

const RONA = {
  imam1: ["#ffdcb5", "#7c3409"], imam2: ["#ffefad", "#6b4205"], imam3: ["#bcd5fb", "#1e3a8a"],
  bilal1: ["#cdf1d7", "#14532d"], bilal2: ["#e3dafd", "#4c1d95"], bilal3: ["#d9f0fd", "#0c4a6e"],
  noja: ["#e9eef5", "#1e293b"], pengerusi: ["#fcd3cb", "#7f1d1d"],
}
/** Warna seorang pegawai dalam tema app: { background, color }. Nama di luar tim = kelabu. */
export function ronaPegawai(nama, peranan, tim = TIM_ASAL) {
  const [background, color] = RONA[jawatanBagi(tim, nama, peranan)] || RONA.noja
  return { background, color }
}

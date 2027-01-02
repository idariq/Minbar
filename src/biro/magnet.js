// Rupa nama dan label jadual pegawai, sama di semua tempat: papan di skrin, gambar dan PDF, tugas sendiri, senarai dan borang.
// Rona mengikut "Panduan Warna" papan magnet masjid, dilembutkan: latar muda, tulisan gelap serona, tanpa garis gelap. Garis tebal biru laut hanya bagi penggantian.
import { TIM_ASAL, jawatanBagi } from "./timPegawai.js"

/** Label papan: nama hari, tarikh, tarikh hari ini, waktu; `tinta` = tulisannya, `garis` = garis nipis antara petak, `ganti` = bingkai penggantian. */
export const WARNA_PAPAN = { hari: "#e3eaf3", tarikh: "#eef2f7", kini: "#0874ad", waktu: "#eef2f7", tinta: "#152a47", garis: "#d5dde8", ganti: "#1e3a5f" }

/** Label papan di skrin Ubah dan Isi: tarikh (boleh ditekan) putih bergaris nipis; waktu tanpa kotak. */
export const gayaLabel = (jenis, tinggi) => ({ display: "block", boxSizing: "border-box", height: tinggi, ...(tinggi > 0 && { lineHeight: `${tinggi - 2}px` }), borderRadius: 10, border: `1px solid ${jenis === "waktu" ? "transparent" : jenis === "kini" ? WARNA_PAPAN.kini : "#c3cddb"}`, background: jenis === "waktu" ? "none" : jenis === "kini" ? WARNA_PAPAN.kini : "white", color: jenis === "kini" ? "white" : WARNA_PAPAN.tinta, textAlign: "center", fontWeight: "700" })

/** Nama yang boleh ditekan: `rona` daripada ronaPegawai, dengan garis nipis serona. */
export const gayaMagnet = rona => ({ boxSizing: "border-box", borderRadius: 10, border: `1px solid ${rona.color}59`, ...rona })

const RONA = {
  imam1: ["#ffdcb5", "#7c3409"], imam2: ["#ffefad", "#6b4205"], imam3: ["#bcd5fb", "#1e3a8a"],
  bilal1: ["#cdf1d7", "#14532d"], bilal2: ["#e3dafd", "#4c1d95"], bilal3: ["#d9f0fd", "#0c4a6e"],
  noja: ["#e9eef5", "#1e293b"], pengerusi: ["#fcd3cb", "#7f1d1d"],
}
/** Warna seorang pegawai di semua tempat: { background, color }. Nama di luar tim = kelabu. */
export function ronaPegawai(nama, peranan, tim = TIM_ASAL) {
  const [background, color] = RONA[jawatanBagi(tim, nama, peranan)] || RONA.noja
  return { background, color }
}

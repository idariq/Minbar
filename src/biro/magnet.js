// Rupa papan magnet masjid untuk skrin: warna magnet, garis dan label. Sepadan dengan gambar papan (jana/papanPegawai.js).
import { WARNA_PAPAN } from "./pegawai.js"

/** Label papan: nama hari, tarikh atau waktu. */
export const gayaLabel = (jenis, tinggi) => ({ display: "block", boxSizing: "border-box", height: tinggi, ...(tinggi > 0 && { lineHeight: `${tinggi - 2}px` }), borderRadius: 6, border: `1px solid ${WARNA_PAPAN.garis}`, background: WARNA_PAPAN[jenis], color: jenis === "kini" ? "white" : WARNA_PAPAN.tinta, textAlign: "center", fontWeight: "700" })

/** Magnet: garis tepi tebal = penggantian, seperti dalam gambar papan. */
export const gayaMagnet = (warna, ganti = false, tebal = 3) => ({ boxSizing: "border-box", borderRadius: 8, border: `${ganti ? tebal : 1}px solid ${WARNA_PAPAN.garis}`, background: warna, color: WARNA_PAPAN.tinta })

/** Warna "#rrggbb" dipudarkan 60% ke arah putih (dikira di sini kerana color-mix tiada pada telefon lama). */
export const pudar = hex => `#${[1, 3, 5].map(i => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * 0.4).toString(16).padStart(2, "0")).join("")}`

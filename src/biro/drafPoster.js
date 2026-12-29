// Ubah suai poster program besar (`slot.ubahPoster`): hanya yang berbeza daripada asal disimpan.
// Tulisan disimpan sebagai { asal, baru }. Jika maklumat program bertukar selepas itu, tulisan yang diubah tidak lagi digunakan,
// supaya poster tidak memaparkan masa atau tajuk yang lama.

export const GAYA = [["timbul", "Timbul", "Timbul, kepala terkeluar daripada bulatan"], ["bulat", "Bulatan"], ["bebas", "Tanpa bingkai"], ["tiada", "Tiada", "Tiada gambar"]]
export const SAIZ = [["kecil", "Kecil"], ["sedang", "Sedang"], ["besar", "Besar"]]
export const SKALA = { kecil: 0.8, sedang: 1, besar: 1.22 }
export const HIASAN = [["bintang", "Bintang", "Corak bintang"], ["pelita", "Pelita", "Bintang dan pelita"], ["bingkai", "Bingkai", "Bingkai halus"], ["ukiran", "Ukiran", "Ukiran awan larat"], ["tiada", "Tiada", "Tiada hiasan"]]
/** Hiasan awal: pelita untuk majlis sekitar Rejab, Syaaban dan Ramadan; corak bintang untuk yang lain. Iftar sudah ada pelita dalam gambarnya. */
export const hiasanAwal = teks => (/israk|mikraj|nisfu|syaaban|ramadan|terawih|nuzul/i.test(teks) && !/iftar|berbuka/i.test(teks) ? "pelita" : "bintang")
/** `wajib` = kosong bermaksud guna tulisan asal; yang lain boleh dikosongkan supaya tidak dipaparkan. */
export const TULISAN = [
  { kunci: "tajuk", label: "Tajuk", had: 90, wajib: true },
  { kunci: "topik", label: "Ayat di bawah tajuk", had: 140 },
  { kunci: "masa", label: "Masa", had: 60, wajib: true },
  { kunci: "tambahan", label: "Baris tambahan", had: 60, contoh: "cth: Jamuan disediakan" },
  { kunci: "jemputan", label: "Ayat jemputan", had: 45, petunjuk: "Pada poster telefon sahaja." },
]

/** Tulisan yang dipaparkan sekarang untuk satu medan. */
export const tulisanPoster = (m, ubah, kunci) => { const u = ubah?.tulisan?.[kunci]; return u && u.asal === (m[kunci] || "") ? u.baru : m[kunci] || "" }

/** `ubah` baharu selepas satu tulisan ditukar. */
export function tukarTulisan(m, ubah, kunci, teks) {
  const asal = m[kunci] || "", tulisan = { ...ubah.tulisan }
  if (teks === asal) delete tulisan[kunci]; else tulisan[kunci] = { asal, baru: teks }
  return { ...ubah, tulisan }
}

/** Maklumat poster selepas diubah suai. */
export function terapUbahan(m, ubah) {
  const h = { ...m, gaya: ubah?.gaya, saiz: ubah?.saiz, hiasan: HIASAN.some(([k]) => k === ubah?.hiasan) ? ubah.hiasan : m.hiasan }
  for (const { kunci, wajib } of TULISAN) { const t = tulisanPoster(m, ubah, kunci).trim(); h[kunci] = t || (wajib ? m[kunci] : "") }
  return h
}

/** `ubah` tanpa bahagian yang kosong, atau undefined jika tiada apa-apa yang diubah. */
export function ubahanPoster({ hiasan, gaya, saiz, tulisan } = {}) {
  const u = { ...(hiasan && { hiasan }), ...(gaya && { gaya }), ...(saiz && saiz !== "sedang" && { saiz }), ...(tulisan && Object.keys(tulisan).length && { tulisan }) }
  return Object.keys(u).length ? u : undefined
}

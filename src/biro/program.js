import { DEFAULT_PROGRAM, POSTER_THEMES, DEFAULT_THEME, MAJLIS_BESAR_DATA } from "./konstanta.js"

export function kitabTeks(item) {
  const arr = Array.isArray(item?.kitab) ? item.kitab : (item?.kitab ? [item.kitab] : [])
  return arr.filter(Boolean).join(" & ")
}

// Fon web yang dikongsi semua penjana poster/kad canvas (Kuliah, Kad Penceramah,
// Jadual WA). Dimuat sekali sahaja setiap sesi (promise dicache) supaya setiap
// penjana tunggu gaya/berat fon yang SAMA sebelum lukis teks — fon yang tak
// dimuat sebelum lukis akan senyap-senyap fallback ke fon sistem lalai, punca
// biasa poster nampak guna 2 jenis tulisan berbeza antara satu jana ke jana lain.
let _fontPosterPromise = null

export function pastikanFontPoster() {
  if (!_fontPosterPromise) {
    _fontPosterPromise = (async () => {
      if (!document.getElementById("_gf_poster")) {
        const lnk = document.createElement("link")
        lnk.id = "_gf_poster"
        lnk.rel = "stylesheet"
        lnk.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Great+Vibes&family=Lato:ital,wght@0,300;0,400;0,700;1,400;1,700&family=Amiri&display=swap"
        document.head.appendChild(lnk)
        await new Promise(r => setTimeout(r, 900))
      }
      await Promise.allSettled([
        document.fonts.load("300 16px Lato"),
        document.fonts.load("400 16px Lato"),
        document.fonts.load("600 16px Lato"),
        document.fonts.load("700 16px Lato"),
        document.fonts.load("900 16px Lato"),
        document.fonts.load("italic 400 16px Lato"),
        document.fonts.load("italic 700 16px Lato"),
        document.fonts.load("700 16px 'Playfair Display'"),
        document.fonts.load("900 16px 'Playfair Display'"),
        document.fonts.load("italic 700 16px 'Playfair Display'"),
        document.fonts.load("16px 'Great Vibes'"),
        document.fonts.load("16px Amiri"),
      ])
    })()
  }
  return _fontPosterPromise
}

export function programTopikDariPengisian(pengisian) {
  if (!pengisian) return ""
  const i = pengisian.indexOf(" – ")
  return (i >= 0 ? pengisian.slice(0, i) : pengisian).trim()
}

export function getNamaProgram(slot) { return slot.jenisProgram || DEFAULT_PROGRAM[slot.waktu] || "Program" }

export function getPosterTheme(slot) {
  const nama = getNamaProgram(slot)
  if (MAJLIS_BESAR_DATA[nama]) { const m = MAJLIS_BESAR_DATA[nama]; return { bg:m.bg, acc:m.acc, acl:m.acl } }
  if (nama.startsWith("Program ")) return { bg:[24,6,4], acc:"#b91c1c", acl:"#f87171" }
  return POSTER_THEMES[nama] || DEFAULT_THEME
}

/** Pilihan lungsur daripada senarai Rujukan (Pengisian / Kitab): hanya nilai dalam Rujukan; nilai semasa yang tiada dalam Rujukan kekal kelihatan supaya tidak hilang. */
export function pilihanRujukan(senarai, semasa) {
  const nilai = (senarai || []).map(x => x.nilai).filter(Boolean)
  return [
    ...(semasa ? [{ nilai: "", label: "— Kosongkan —" }] : []),
    ...(semasa && !nilai.includes(semasa) ? [{ nilai: semasa, label: `${semasa} (tiada dalam Rujukan)` }] : []),
    ...nilai.map(n => ({ nilai: n, label: n })),
  ]
}

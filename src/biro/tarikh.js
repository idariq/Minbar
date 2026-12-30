import { DOW_HARI, NAMA_BULAN_SINGKAT, BULAN_SINGKAT_MAP } from "./konstanta.js"

export function formatTarikh(t) {
  if (!t) return ""
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) {
    const [, m, d] = t.split("-").map(Number)
    return `${d} ${NAMA_BULAN_SINGKAT[m]}`
  }
  return t
}

const BULAN_PENUH = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]
/** "2027-01-03" → "3 Januari". Untuk tajuk dan ayat, supaya Jan dan Jun tidak tersilap; bentuk pendek (`formatTarikh`) untuk jadual padat dan cetakan. */
export function tarikhPenuh(t) {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(t || "")
  return m ? `${+m[2]} ${BULAN_PENUH[m[1] - 1]}` : formatTarikh(t)
}

export function tarikhKeISO(t, bulanYYYYMM) {
  if (!t) return ""
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t
  const mat = t.match(/^(\d{1,2})\s+(\w+)/)
  if (mat && bulanYYYYMM) {
    const bln = BULAN_SINGKAT_MAP[mat[2]]
    if (bln) return `${bulanYYYYMM.split("-")[0]}-${String(bln).padStart(2, "0")}-${mat[1].padStart(2, "0")}`
  }
  return ""
}

/** Nama hari untuk tarikh ISO ("2026-12-24" → "Khamis"). */
export const hariDari = iso => (iso ? DOW_HARI[new Date(iso + "T00:00:00Z").getUTCDay()] : "")

/** Tarikh ISO + n hari. */
export function tambahHari(iso, n) {
  const d = new Date(iso + "T00:00:00Z")
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Minggu dalam bulan, sama dengan templat dan laporan bendahari: 1–7, 8–14, 15–21, 22–28, 29–akhir bulan. */
export function mingguBulan(iso) {
  const bulan = iso.slice(0, 7), ke = Math.ceil(+iso.slice(8) / 7)
  const akhir = new Date(+bulan.slice(0, 4), +bulan.slice(5), 0).getDate()
  const h = n => `${bulan}-${String(n).padStart(2, "0")}`
  return { ke, dari: h(ke * 7 - 6), hingga: h(Math.min(ke * 7, akhir)) }
}

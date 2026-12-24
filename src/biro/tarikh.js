import { DOW_HARI, NAMA_BULAN_SINGKAT, BULAN_SINGKAT_MAP } from "./konstanta.js"

export function formatTarikh(t) {
  if (!t) return ""
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) {
    const [, m, d] = t.split("-").map(Number)
    return `${d} ${NAMA_BULAN_SINGKAT[m]}`
  }
  return t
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

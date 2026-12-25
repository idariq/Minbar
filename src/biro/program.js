import { DEFAULT_PROGRAM } from "./konstanta.js"

export function kitabTeks(item) {
  const arr = Array.isArray(item?.kitab) ? item.kitab : (item?.kitab ? [item.kitab] : [])
  return arr.filter(Boolean).join(" & ")
}

export function programTopikDariPengisian(pengisian) {
  if (!pengisian) return ""
  const i = pengisian.indexOf(" – ")
  return (i >= 0 ? pengisian.slice(0, i) : pengisian).trim()
}

export function getNamaProgram(slot) { return slot.jenisProgram || DEFAULT_PROGRAM[slot.waktu] || "Program" }

/** Pilihan lungsur daripada senarai Rujukan (Pengisian / Kitab): hanya nilai dalam Rujukan; nilai semasa yang tiada dalam Rujukan kekal kelihatan supaya tidak hilang. */
export function pilihanRujukan(senarai, semasa) {
  const nilai = (senarai || []).map(x => x.nilai).filter(Boolean)
  return [
    ...(semasa ? [{ nilai: "", label: "— Kosongkan —" }] : []),
    ...(semasa && !nilai.includes(semasa) ? [{ nilai: semasa, label: `${semasa} (tiada dalam senarai)` }] : []),
    ...nilai.map(n => ({ nilai: n, label: n })),
  ]
}

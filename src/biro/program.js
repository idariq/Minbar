import { DEFAULT_PROGRAM, PROGRAM_OPTS } from "./konstanta.js"

export function kitabTeks(item) {
  const arr = Array.isArray(item?.kitab) ? item.kitab : (item?.kitab ? [item.kitab] : [])
  return arr.filter(Boolean).join(" & ")
}

export function programTopikDariPengisian(pengisian) {
  if (!pengisian) return ""
  const i = pengisian.indexOf(" – ")
  return (i >= 0 ? pengisian.slice(0, i) : pengisian).trim()
}

/** Program yang ditukar untuk kuliah yang diganti; "" jika program asal diteruskan. */
export const programPengganti = slot => (slot.status === "Ganti" && slot.ganti && slot.programGanti) || ""
/** Jenis program yang berlangsung ("" = program lalai waktu itu). */
export const programSlot = slot => programPengganti(slot) || slot.jenisProgram || ""
export function getNamaProgram(slot) { return programSlot(slot) || DEFAULT_PROGRAM[slot.waktu] || "Program" }

/** Pilihan jenis program: program lalai waktu itu (nilai ""), program tambahan dalam Rujukan, kemudian program sedia ada.
 *  Program semasa yang sudah dibuang daripada Rujukan kekal kelihatan. */
export function pilihanProgram(waktu, semasa, tambahan) {
  const lalai = DEFAULT_PROGRAM[waktu], nama = [...new Set([...tambahan, ...PROGRAM_OPTS])].filter(n => n !== lalai)
  return [
    { nilai: "", label: lalai || "Pilih program" },
    ...(semasa && semasa !== lalai && !nama.includes(semasa) ? [{ nilai: semasa, label: `${semasa} (tiada dalam senarai)` }] : []),
    ...nama,
  ]
}
/** Pilihan program bagi kuliah yang diganti: program asal dahulu (nilai ""), kemudian yang lain. */
export function pilihanProgramGanti(slot, tambahan) {
  const asal = getNamaProgram({ ...slot, ganti: "" })
  return [{ nilai: "", label: `Kekal: ${asal}` }, ...[...new Set([slot.programGanti, ...tambahan, ...PROGRAM_OPTS])].filter(n => n && n !== asal)]
}
/** Nilai lungsur program: program lalai yang ditulis penuh dikira sama dengan "". */
export const nilaiProgram = (waktu, semasa) => (semasa === DEFAULT_PROGRAM[waktu] ? "" : semasa || "")

export const kunciNama = n => (n || "").replace(/\s+/g, " ").trim().toLowerCase()
export const samaNama = (a, b) => kunciNama(a) === kunciNama(b)
/** Baris Rujukan yang namanya sudah ada di atasnya (yang pertama tidak dikira). */
export const berulang = senarai => senarai.filter((x, i) => senarai.findIndex(y => samaNama(y.nilai, x.nilai)) < i)

/** Pilihan lungsur daripada senarai Rujukan (Pengisian / Kitab): hanya nilai dalam Rujukan; nilai semasa yang tiada dalam Rujukan kekal kelihatan supaya tidak hilang. */
export function pilihanRujukan(senarai, semasa) {
  const nilai = [...new Set((senarai || []).map(x => x.nilai).filter(Boolean))]
  return [
    ...(semasa ? [{ nilai: "", label: "— Kosongkan —" }] : []),
    ...(semasa && !nilai.includes(semasa) ? [{ nilai: semasa, label: `${semasa} (tiada dalam senarai)` }] : []),
    ...nilai.map(n => ({ nilai: n, label: n })),
  ]
}

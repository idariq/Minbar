// Paparan awal: bahagian yang sudah ditanda siap kelihatan di pautan peribadi sebelum jadual dikunci.
// `data.awal` = { imam, bilal } → "siap" | "belum" | "dibetulkan" datang dari pelayan (00000021) dan tiada bagi jadual yang sudah dikunci.
// Bahagian yang belum siap dikosongkan di pelayan.
import { PERANAN } from "./pegawai.js"
import { giliran, timData } from "./timPegawai.js"

/** Peranan yang namanya belum boleh dilihat, cth. ["bilal"]; [] bagi jadual yang sudah dikunci. */
export const belumNampak = data => (data?.awal ? PERANAN.map(([p]) => p).filter(p => data.awal[p] !== "siap") : [])

/** Bahagian jadual yang boleh dipaparkan kepada pegawai: undefined = kedua-duanya, "imam" atau "bilal" = yang itu sahaja, null = belum ada. */
export const bahagianNampak = data => { const belum = belumNampak(data); return !belum.length ? undefined : PERANAN.map(([p]) => p).find(p => !belum.includes(p)) ?? null }

/** Peranan dalam giliran orang ini yang belum boleh dilihat: tugasnya mungkin ada, tetapi belum diketahui. */
export const tugasBelumNampak = (data, nama) => belumNampak(data).filter(p => giliran(timData(data), p).includes(nama))

export const labelBelum = (data, peranan) => (data?.awal?.[peranan] === "dibetulkan" ? "Sedang dibetulkan" : "Belum siap")

const gabungAyat = senarai => senarai.join(" dan ")
/** Cth. "Bahagian bilal belum siap." atau "Bahagian imam sedang dibetulkan. Bahagian bilal belum siap."; "" jika semuanya siap. */
export function ayatBelum(data, peranan = belumNampak(data)) {
  const ikut = k => peranan.filter(p => (data.awal[p] === "dibetulkan") === (k === "dibetulkan"))
  return [["dibetulkan", "sedang dibetulkan"], ["belum", "belum siap"]].map(([k, ayat]) => ikut(k).length && `Bahagian ${gabungAyat(ikut(k))} ${ayat}.`).filter(Boolean).join(" ")
}
/** Nota di atas jadual yang belum dikunci; "" jika sudah dikunci. */
export const notaAwal = data => (data?.awal ? [ayatBelum(data), "Jadual ini belum dikunci dan mungkin berubah."].filter(Boolean).join(" ") : "")

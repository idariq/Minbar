// Program besar (`slot.programRasmi`): penceramah jemputan (`slot.tetamu`) dan poster siap (`slot.posterUrl`) disimpan bersama program itu,
// bukan dalam senarai penceramah tetap. `slot.penceramah` kekal diisi (semua nama) untuk jadual, laporan dan portal.
import { hariDari, tarikhKeISO } from "./tarikh.js"
import { MAJLIS_BESAR_DATA, PROGRAM_OPTS, majlisBesar } from "./konstanta.js"
import { getNamaProgram } from "./program.js"
import { tarikhHijri } from "./hijri.js"
import { butiranSlot, cariPenceramahDalam, ditangguh, namaSebenar, programTindih } from "./slot.js"

/** "Ustaz A, Ustaz B dan Ustaz C" */
export const gabungNama = tetamu => {
  const n = tetamu.map(t => (t.nama || "").trim()).filter(Boolean)
  return n.length > 1 ? `${n.slice(0, -1).join(", ")} dan ${n[n.length - 1]}` : n[0] || ""
}

/** Penceramah program besar; rekod lama yang hanya ada satu nama dibaca sebagai seorang penceramah. */
export const tetamuSlot = slot => slot.tetamu || (slot.penceramah ? [{ id: "asal", nama: slot.penceramah, idPenceramah: slot.idPenceramah || "", gambar: "" }] : [])

/** Medan slot apabila senarai penceramah program diubah. */
export const denganTetamu = tetamu => ({ tetamu, penceramah: gabungNama(tetamu), idPenceramah: "" })

/** Gambar untuk satu slot: gambar jemputan program itu dahulu, kemudian gambar dalam senarai penceramah. */
export function gambarSlot(slot, senarai) {
  const diSenarai = nama => cariPenceramahDalam(senarai, nama)?.gambar_url
  if (slot.programRasmi && slot.tetamu && !(slot.status === "Ganti" && slot.ganti)) {
    for (const t of slot.tetamu) { const url = t.gambar || diSenarai(t.nama); if (url) return url }
    return undefined
  }
  return diSenarai(namaSebenar(slot))
}

const MALAM = 23 * 60   // selepas Maghrib, supaya tarikh Hijri ialah malam program itu
const hijri = (iso, malam) => (iso ? tarikhHijri({ iso, minit: malam ? MALAM : 720 }) : "")

/** Cadangan nama program; Maal Hijrah diberi tahun Hijri baharu mengikut tarikh program. */
export function cadanganNama(iso) {
  const [, bulan, tahun] = hijri(iso, true).match(/^\d+ (.+) (\d+)H$/) || []
  return Object.keys(MAJLIS_BESAR_DATA).map(n => (/Maal Hijrah$/.test(n) && tahun ? `${n} ${+tahun + (bulan === "Zulhijjah" ? 1 : 0)}H` : n))
}

export const LALUAN = "Memberi laluan kepada "

/** Sebab kuliah dibatalkan, untuk dibaca oleh penceramah: yang dipilih atau ditulis, jika tiada program besar yang bertindih; "" jika kedua-duanya tiada. */
export function sebabBatal(slot, data, bulan) {
  if (slot.ganti && slot.ganti !== "Tiada Pengganti") return slot.ganti
  const program = programTindih(slot, data, bulan)
  return program ? LALUAN + getNamaProgram(program) : ""
}

/** Nama program untuk ayat sebab: yang bertindih dahulu, kemudian program besar lain bulan itu, kemudian nama yang dicadangkan. */
export function pilihanLaluan(slot, data, bulan) {
  const program = [programTindih(slot, data, bulan), ...(data?.minggu || []).flatMap(m => m.slots || []).filter(s => s.programRasmi && s.id !== slot.id)]
  return [...new Set([...program.filter(Boolean).map(getNamaProgram), ...cadanganNama(tarikhKeISO(slot.tarikh, bulan))])]
}

/** Nama kuliah lain yang masih berjalan pada hari dan waktu yang sama; "" jika tiada. */
export function bertindih(data, slot, bulan) {
  const iso = tarikhKeISO(slot.tarikh, bulan)
  const lain = iso && (data.minggu || []).flatMap(m => m.slots || []).find(s => s.id !== slot.id && s.waktu === slot.waktu && !ditangguh(s) && tarikhKeISO(s.tarikh, bulan) === iso)
  if (!lain) return ""
  const { tajuk, sub } = butiranSlot(lain, [])
  return [getNamaProgram(lain), namaSebenar(lain) && (tajuk === getNamaProgram(lain) ? sub : tajuk)].filter(Boolean).join(" ")
}

/** Maklumat program sebagai teks, untuk dihantar kepada pereka poster. */
export function teksProgram(slot, { iso, masa, masjid }) {
  const malam = ["Maghrib", "Isyak"].includes(slot.waktu), h = hijri(iso, malam), nama = tetamuSlot(slot).map(t => t.nama.trim()).filter(Boolean)
  const [thn, bln, hari] = (iso || "").split("-").map(Number)
  const tarikh = iso && `${hariDari(iso)}, ${hari} ${new Date(thn, bln - 1, 1).toLocaleDateString("ms-MY", { month: "long" })} ${thn}`
  return [
    `*${getNamaProgram(slot)}*`,
    slot.pengisian && `Tajuk: ${slot.pengisian}`,
    "",
    tarikh && `Tarikh: ${tarikh}${h ? ` (${malam ? "malam " : ""}${h})` : ""}`,
    `Masa: ${masa || slot.waktu}`,
    `Tempat: ${masjid || "Masjid Parit Setongkat"}`,
    ...(nama.length > 1 ? ["", "Penceramah:", ...nama.map((n, i) => `${i + 1}. ${n}`)] : nama.length ? [`Penceramah: ${nama[0]}`] : []),
    ...(slot.aturCara?.trim() ? ["", "Atur cara:", slot.aturCara.trim()] : []),
    ...(slot.notaProgram?.trim() ? ["", slot.notaProgram.trim()] : []),
  ].filter(b => b || b === "").join("\n")
}

/** Saguhati penceramah diberi terus oleh Pengerusi: tidak melalui Biro, jadi `kadar` = 0 dan baki tidak terjejas. */
export const saguhatiPengerusi = slot => !!(slot.programRasmi && slot.saguhatiPengerusi)

export const JENIS_KULIAH = [[false, "Kuliah biasa"], [true, "Program besar"]]

/** Patch menukar kuliah biasa kepada program besar. Nama kuliah mingguan dikosongkan supaya nama program dipilih. */
export const jadiBesar = slot => ({
  programRasmi: true, muslimat: false, solatTasbih: false,
  jenisProgram: PROGRAM_OPTS.includes(slot.jenisProgram) && !majlisBesar(slot.jenisProgram) ? "" : slot.jenisProgram || "",
})

/** Patch menukar program besar kepada kuliah biasa: semua maklumat khas program dibuang. */
export const jadiBiasa = (slot, senaraiProgram) => ({
  programRasmi: false, posterUrl: "", aturCara: "", notaProgram: "", tetamu: undefined, saguhatiPengerusi: undefined, latarPoster: undefined, ubahPoster: undefined,
  jenisProgram: !majlisBesar(slot.jenisProgram) && [...PROGRAM_OPTS, ...senaraiProgram].includes(slot.jenisProgram) ? slot.jenisProgram : "",
})
export const AMARAN_BIASA = { tajuk: "Tukar kepada kuliah biasa?", mesej: "Gambar jemputan, atur cara dan poster program ini akan dibuang.", labelYa: "Tukar", bahaya: true }

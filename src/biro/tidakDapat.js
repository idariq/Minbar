// Waktu yang pegawai tidak dapat bertugas, ditanda sendiri di pautan peribadi sebelum jadual disusun (jadual pegawai_tidak_dapat).
// `tanda` = { "2027-02-04": ["Isyak"], … } bagi seorang; `senarai` = [{ nama, tarikh, waktu }] bagi semua orang, untuk pengisi jadual.
import { NAMA_WAKTU, semuaSlot } from "./pegawai.js"
import { hariDari, tarikhPenuh } from "./tarikh.js"

const dan = x => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} dan ${x[x.length - 1]}`)
const susun = waktu => NAMA_WAKTU.filter(w => waktu.includes(w))
export const sebutWaktu = waktu => (waktu.length === NAMA_WAKTU.length ? "Sehari penuh" : dan(susun(waktu)))

/** Tekan satu tarikh: tandakan dengan waktu yang dipilih, atau buang jika sudah bertanda. */
export function tekanTarikh(tanda, tarikh, waktu) {
  const baru = { ...tanda }
  if (tanda[tarikh]) delete baru[tarikh]
  else baru[tarikh] = susun(waktu)
  return baru
}

/** Tarikh yang sama waktunya dikumpulkan: [{ waktu: "Isyak", tarikh: "4, 11 dan 18 Februari" }]. */
export function ringkasTanda(tanda) {
  const k = new Map()
  for (const t of Object.keys(tanda).sort()) { const w = sebutWaktu(tanda[t]); k.set(w, [...(k.get(w) || []), t]) }
  return [...k].map(([waktu, t]) => ({ waktu, tarikh: dan([...t.slice(0, -1).map(x => String(+x.slice(8))), tarikhPenuh(t[t.length - 1])]) }))
}

/** Ada waktu yang belum ditanda dalam `asal`? Hanya tambahan perlu dimaklumkan. */
export const adaTambahan = (asal, tanda) => Object.entries(tanda).some(([t, w]) => w.some(x => !asal[t]?.includes(x)))

/** Imam 1 / Bilal 1 yang perlu dimaklumkan: nama tanpa diri sendiri. */
export const perluMaklum = (bulan, nama) => [...new Set(bulan.peranan.map(p => bulan.ketua[p]))].filter(k => k && k !== nama)

/** Imam 1 dan Bilal 1 menyusun gilirannya sendiri, jadi tidak perlu menanda. Kecuali jika dia turut bergilir dalam peranan yang disusun orang lain,
 *  atau tandaan lamanya masih ada (supaya boleh dibuang, kerana ia menahan namanya dalam jadual). */
export const perluMenanda = (bulan, nama) => bulan.peranan.some(p => bulan.ketua[p] !== nama) || Object.keys(bulan.tanda).length > 0

export const mesejTidakDapat = (saya, label, tanda) => [
  "Assalamualaikum.", "",
  `Saya ${saya}. Saya tidak dapat bertugas pada tarikh berikut dalam jadual ${label}:`,
  ...Object.keys(tanda).sort().map(t => `• ${hariDari(t)}, ${tarikhPenuh(t)}: ${sebutWaktu(tanda[t]).toLowerCase().replace(/subuh|zohor|asar|maghrib|isyak/g, w => w[0].toUpperCase() + w.slice(1))}`),
  "", "Mohon jangan letakkan nama saya pada waktu tersebut. Terima kasih.",
].join("\n")

/** Pemeriksa pantas untuk papan: (slot, nama) → true jika orang itu tidak dapat bertugas. */
export function pemeriksa(senarai) {
  const ada = new Set((senarai || []).flatMap(t => t.waktu.map(w => `${t.nama}|${t.tarikh}|${w}`)))
  return (slot, nama) => ada.has(`${nama}|${slot.tarikh}|${slot.waktu}`)
}

/** Nama yang sudah diletakkan pada waktu orangnya tidak dapat bertugas, cth. ["Hazim, 4 Februari (Isyak)"]. */
export function tindihTidakDapat(data, senarai, peranan = ["imam", "bilal"]) {
  const halang = pemeriksa(senarai), k = new Map()
  for (const s of semuaSlot(data)) for (const p of peranan) if (s[p] && halang(s, s[p])) {
    const kunci = `${s[p]}, ${tarikhPenuh(s.tarikh)}`
    k.set(kunci, [...new Set([...(k.get(kunci) || []), s.waktu])])
  }
  return [...k].map(([n, w]) => `${n} (${sebutWaktu(w).toLowerCase() === "sehari penuh" ? "sehari" : dan(susun(w))})`)
}

/** Sebaris seorang untuk tarikh yang sedang dilihat, cth. "Hazim: 4 (Isyak), 8 (sehari)". */
export function ayatOrang(senarai, tarikh) {
  const k = new Map()
  for (const t of senarai || []) if (tarikh.has(t.tarikh)) k.set(t.nama, [...(k.get(t.nama) || []), `${+t.tarikh.slice(8)} (${t.waktu.length === NAMA_WAKTU.length ? "sehari" : susun(t.waktu).join(", ")})`])
  return [...k].map(([nama, x]) => `${nama}: ${x.join(", ")}`)
}

// Mengisi rancangan bersama: Imam 1 mengisi imam, Bilal 1 mengisi bilal, pentadbir mengisi kedua-duanya.
// Setiap orang menghantar kotak yang diubahnya sahaja, jadi kerja orang lain tidak tertimpa.
import { NAMA_WAKTU, PERANAN, semuaSlot } from "./pegawai.js"

const SEMUA = PERANAN.map(([p]) => p)

/** Kotak yang berbeza antara dua versi: { imam: { id: nama }, … }; peranan tanpa perubahan tidak disertakan. */
export function ubahan(asas, data, peranan = SEMUA) {
  const lama = new Map(semuaSlot(asas).map(s => [s.id, s])), hasil = {}
  for (const s of semuaSlot(data)) for (const p of peranan) if (lama.has(s.id) && (lama.get(s.id)[p] || "") !== (s[p] || "")) (hasil[p] ||= {})[s.id] = s[p] || ""
  return hasil
}

/** Versi `terkini` dengan perubahan saya (`asas` → `saya`) di atasnya. */
export function gabung(asas, saya, terkini) {
  const isi = ubahan(asas, saya), hasil = structuredClone(terkini)
  for (const s of semuaSlot(hasil)) for (const p of Object.keys(isi)) if (s.id in isi[p]) s[p] = isi[p][s.id]
  return hasil
}

/** Bilangan hari yang lengkap bagi peranan itu, cth. { siap: 12, jumlah: 31 }. */
export function hariLengkap(data, peranan = SEMUA) {
  const semua = semuaSlot(data), kurang = new Set(semua.filter(s => peranan.some(p => !s[p])).map(s => s.tarikh))
  const jumlah = Math.round(semua.length / NAMA_WAKTU.length)
  return { siap: jumlah - kurang.size, jumlah }
}

/** "Imam siap · Bilal belum siap", atau "" jika tiada yang menanda siap. */
export const ayatSiap = data => (data?.siap && Object.keys(data.siap).length ? PERANAN.map(([p, l]) => `${l} ${data.siap[p] ? "siap" : "belum siap"}`).join(" · ") : "")

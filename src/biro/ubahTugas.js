// Perubahan pada jadual yang sudah dikunci, direkod oleh biro di tab Ubah. Setiap fungsi mengubah `data` terus dan memulangkan `false`
// (tanpa mengubah apa-apa) jika jadual terkini sudah berbeza daripada yang dilihat oleh pengguna, jadi ia selamat diulang pada versi terbaru.
import { NAMA_WAKTU, patutGanti, semuaSlot } from "./pegawai.js"

const cari = data => new Map(semuaSlot(data).map(s => [s.id, s]))
const BUTIR = ["", "Asal", "Tanda", "Urus", "Patut"]

/** `ubah` = [{ id, dulu, nama, patut }]: pengganti baharu, atau nama asal jika dia hadir. `patut` = yang sepatutnya mengganti tetapi tidak datang ("" jika tiada);
 *  tandanya sendiri dan jawapan "dimaklumkan awal" disimpan bersamanya. */
export function catatGanti(data, peranan, ubah) {
  const slot = cari(data)
  if (!data.dikunci || !ubah.every(u => slot.get(u.id)?.[peranan] === u.dulu)) return false
  for (const u of ubah) {
    const s = slot.get(u.id), [T, U, P] = ["Tanda", "Urus", "Patut"].map(k => peranan + k), lama = patutGanti(s, peranan), patut = u.nama === s[`${peranan}Asal`] ? "" : u.patut || ""
    if (patut !== lama) {
      const dia = patut && patut === u.dulu // dia sendiri yang direkod sebagai pengganti sebelum ini
      if (patut) s[P] = { nama: patut, ...(dia && s[T] && { tanda: s[T] }), ...(dia && s[U] && { urus: s[U] }) }
      else delete s[P]
      delete s[U] // jawapan lama tentang orang lain
    }
    s[peranan] = u.nama; delete s[T]
  }
}

/** Tukaran yang sama seperti di pautan pegawai (tukarTugas.js), tetapi waktu yang sudah berlalu juga boleh direkod. */
export function catatTukar(data, tukaran) {
  const { peranan: p, a, b, slotA, slotB } = tukaran, slot = cari(data)
  const milik = (ids, nama) => ids.every(id => slot.get(id)?.[p] === nama && slot.get(id)[`${p}Asal`] === nama)
  if (!data.dikunci || a === b || !slotA.length || slotA.length !== slotB.length || !milik(slotA, a) || !milik(slotB, b)) return false
  for (const [ids, nama] of [[slotA, b], [slotB, a]]) for (const id of ids) { const s = slot.get(id); s[p] = nama; s[`${p}Asal`] = nama }
  data.tukaran = [...(data.tukaran || []), tukaran]
}

/** Keadaan waktu tertentu sebelum diubah, untuk `pulih`. */
export const simpanDahulu = (data, peranan, ids) => {
  const slot = cari(data)
  return ids.map(id => ({ id, ...Object.fromEntries(BUTIR.map(b => [b, slot.get(id)?.[peranan + b]])) }))
}

/** Undur penggantian: hanya jika waktu itu masih seperti selepas diubah (`kini` = { id: nama }). */
export function pulih(data, peranan, dahulu, kini) {
  const slot = cari(data)
  if (!data.dikunci || !dahulu.every(d => slot.get(d.id)?.[peranan] === kini[d.id])) return false
  for (const d of dahulu) for (const b of BUTIR) { const s = slot.get(d.id); if (d[b] === undefined) delete s[peranan + b]; else s[peranan + b] = d[b] }
}

/** Waktu yang ditukar apabila dua hari dipilih: waktu yang sama dahulu, kemudian baki mengikut urutan, sama banyak. */
export function pasangan(slotsA, slotsB) {
  const ikut = s => [...s].sort((x, y) => NAMA_WAKTU.indexOf(x.waktu) - NAMA_WAKTU.indexOf(y.waktu))
  const ada = (s, lain) => lain.some(x => x.waktu === s.waktu), n = Math.min(slotsA.length, slotsB.length)
  const pilih = (s, lain) => [...ikut(s).filter(x => ada(x, lain)), ...ikut(s).filter(x => !ada(x, lain))].slice(0, n).map(x => x.id)
  return [pilih(slotsA, slotsB), pilih(slotsB, slotsA)]
}

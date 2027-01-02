// Cara sesuatu penggantian diselesaikan. Disimpan dalam slot: `imamUrus` / `bilalUrus` = { cara, bagi, oleh, pada }.
//   cara: "tiba" (tiba-tiba tidak hadir: wajib ganti balik) | "awal" (dimaklumkan awal, belum diputuskan) | "balik" (dimaklumkan awal, akan ganti balik) | "bayar"
//   bagi: pengganti semasa ia dijawab; jika penggantinya sudah bertukar, jawapan lama tidak dipakai lagi.
// Belum dijawab dikira wajib ganti balik. Pengganti yang tiada giliran dalam peranan itu (noja, pengerusi, bilal menggantikan imam,
// imam menggantikan bilal) lain tugasnya, jadi sentiasa dibayar; "awal" atau "tiba" padanya (dijawab oleh biro) hanya mencatat makluman. Jemaah: tanpa ganti balik dan tanpa bayaran.
import { tambahHari } from "./tarikh.js"
import { sekarangMalaysia } from "./waktuSolat.js"

/** Nasihat (bukan kewajipan) apabila jemaah yang mengisi tempat seorang pegawai. */
export const NASIHAT_JEMAAH = "dinasihatkan agar tidak mengambil elaun bagi waktu ini, sebaliknya menyerahkannya kepada jemaah tersebut atau menginfakkannya kepada tabung masjid"
export const CARA = ["tiba", "awal", "balik", "bayar"]
const TEMPOH = 7 // hari selepas bulan tamat; sama dalam portal_urus_ganti (00000028)

export const caraUrus = (slot, peranan) => { const u = slot[`${peranan}Urus`]; return u && u.bagi === slot[peranan] && CARA.includes(u.cara) ? u.cara : "" }

/** Tambah `urusan` pada setiap penggantian: "selesai" (sudah diganti balik) | "saguhati" | "jemaah" | "bayar" | "awal" | "balik" | "tiba" | "" (belum dijawab).
 *  Ganti balik = waktu penggantinya pula yang diambil, dalam peranan dan bulan yang sama. Waktu yang dibayar tidak dipadankan.
 *  Yang wajib diganti balik diselesaikan dahulu, kemudian yang belum diputuskan.
 *  `balasan` = waktu itu sendiri ialah ganti baliknya (yang kemudian daripada sepasang): pegawai asalnya bukan tidak hadir. `senarai` ikut tarikh. */
export function tambahUrusan(senarai) {
  const boleh = senarai.filter(x => x.jenis === "ganti" && x.cara !== "bayar"), kunci = (x, a, b) => `${x.p}|${a}|${b}`
  const turutan = x => (x.cara === "awal" ? 2 : x.cara === "balik" ? 1 : 0), balas = {}, selesai = new Set()
  for (const x of boleh) { const k = kunci(x, x.pengganti, x.asal); balas[k] = (balas[k] || 0) + 1 }
  for (const x of [...boleh].sort((a, b) => turutan(a) - turutan(b))) { const k = kunci(x, x.asal, x.pengganti); if (balas[k] > 0) { balas[k]--; selesai.add(x.id) } }
  const hutang = {}, balasan = new Set()
  for (const x of senarai) if (selesai.has(x.id)) { const k = kunci(x, x.pengganti, x.asal); if (hutang[k] > 0) { hutang[k]--; balasan.add(x.id) } else { const h = kunci(x, x.asal, x.pengganti); hutang[h] = (hutang[h] || 0) + 1 } }
  return senarai.map(x => ({ ...x, ...(balasan.has(x.id) && { balasan: true }), urusan: selesai.has(x.id) ? "selesai" : x.jenis === "ganti" ? x.cara : x.jenis }))
}

/** Pegawai itu memaklumkan lebih awal? "awal" | "tiada" | "" (belum dipastikan). Ditanda oleh pengganti sebelum harinya = awal. Tidak mengubah kiraan hadir. */
export const makluman = x => (x.cara ? (x.cara === "tiba" ? "tiada" : "awal") : x.tanda && sekarangMalaysia(new Date(x.tanda.pada)).iso < x.tarikh ? "awal" : "")
/** cth. "Digantikan 3 waktu: 2 dimaklumkan awal, 1 tanpa makluman awal"; "" jika tiada. `m` = { awal, tiada, belum }. */
export function ayatMakluman({ awal, tiada, belum }) {
  const jumlah = awal + tiada + belum, bahagian = [[awal, "dimaklumkan awal"], [tiada, "tanpa makluman awal"], [belum, "belum dipastikan"]].filter(([n]) => n)
  return !jumlah ? "" : `Digantikan ${jumlah} waktu: ${bahagian.length === 1 && jumlah > 1 ? `semuanya ${bahagian[0][1]}` : bahagian.map(([n, t]) => (jumlah === 1 ? t : `${n} ${t}`)).join(", ")}`
}
/** Perlu dijawab: waktunya sudah masuk, belum diketahui, dan bukan ganti balik. */
export const belumMaklum = x => x.kira !== "belum" && !x.balasan && !makluman(x)
/** Makluman satu penggantian, jika ayatUrusan belum menyebutnya. */
export const ayatMaklum = x => { const m = makluman(x); return x.kira === "belum" || x.balasan || !m || / memaklumkan awal/.test(ayatUrusan(x)) ? "" : m === "awal" ? "Dimaklumkan awal" : "Tanpa makluman awal" }

/** Boleh dijawab atau diubah: penggantinya sama giliran dan waktunya belum diganti balik. */
export const bolehUrus = x => x.jenis === "ganti" && x.urusan !== "selesai"
/** Pengganti sendiri boleh mengubahnya sehingga 7 hari selepas bulan itu tamat. */
export function dalamTempohUrus(bulan, iso) {
  const [t, m] = bulan.split("-").map(Number), akhir = `${bulan}-${String(new Date(t, m, 0).getDate()).padStart(2, "0")}`
  return iso <= tambahHari(akhir, TEMPOH)
}

/** Ayat bagi satu penggantian. `saya` = nama pembaca di pautan peribadi; pengganti tidak diberi tuntutan saguhati. */
export function ayatUrusan({ urusan, jenis, asal, pengganti, janji, balasan }, saya) {
  const a = asal === saya ? "Anda" : asal, b = pengganti === saya ? "anda" : pengganti
  if (balasan && !janji) return `${pengganti === saya ? "Anda" : pengganti} ganti balik kepada ${asal === saya ? "anda" : asal}`
  if (urusan === "selesai") return janji ? `Urusan ganti antara ${asal === saya ? "anda" : asal} dan ${b} sudah selesai` : `${a} sudah ganti balik kepada ${b}`
  if (urusan === "jemaah") return pengganti === saya ? "" : `Digantikan oleh jemaah. ${a} ${NASIHAT_JEMAAH}`
  if (urusan === "saguhati") return pengganti === saya ? "" : `${a} perlu membayar ${b}, tidak perlu ganti balik`
  if (jenis === "bayar") return `${a} perlu membayar ${b}, tidak perlu ganti balik`
  if (urusan === "bayar") return `${a} memaklumkan awal dan akan membayar ${b}`
  if (urusan === "balik") return `${a} memaklumkan awal dan akan ganti balik kepada ${b}`
  if (urusan === "awal") return `${a} memaklumkan awal. Belum diputuskan: ganti balik atau bayar`
  return `${a} wajib ganti balik kepada ${b}${janji ? ` kerana waktu ini asalnya giliran ${asal === saya ? "anda" : asal}` : ""}`
}

/** Yang belum selesai, seorang kepada seorang: [{ asal, pengganti, peranan, balik, awal, bayar, saguhati }] (bilangan waktu). */
export function bakiGanti(senarai) {
  const k = new Map()
  for (const x of senarai) {
    const jenis = { awal: "awal", bayar: "bayar", saguhati: "saguhati", selesai: "", jemaah: "" }[x.urusan] ?? "balik"
    if (!jenis || x.kira === "belum") continue
    const id = `${x.peranan}|${x.asal}|${x.pengganti}`
    if (!k.has(id)) k.set(id, { id, asal: x.asal, pengganti: x.pengganti, peranan: x.peranan, balik: 0, awal: 0, bayar: 0, saguhati: 0 })
    k.get(id)[jenis]++
  }
  return [...k.values()]
}
/** cth. "ganti balik 2 waktu, bayar 1 waktu, 1 waktu belum diputuskan". */
export const ayatBaki = b => [b.balik && `ganti balik ${b.balik} waktu`, b.bayar + b.saguhati > 0 && `bayar ${b.bayar + b.saguhati} waktu`, b.awal && `${b.awal} waktu belum diputuskan`].filter(Boolean).join(", ")

/** `janji` = jawapan bagi penggantian yang dijanjikan tetapi tidak ditepati (senaraiJanji). */
export function tulisUrus(slot, peranan, cara, oleh, janji) {
  const patut = slot[`${peranan}Patut`], urus = { cara, bagi: janji ? patut.nama : slot[peranan], oleh, pada: new Date().toISOString() }
  if (janji) patut.urus = urus
  else slot[`${peranan}Urus`] = urus
}

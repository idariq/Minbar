// Cara sesuatu penggantian diselesaikan. Disimpan dalam slot: `imamUrus` / `bilalUrus` = { cara, bagi, oleh, pada }.
//   cara: "tiba" (tiba-tiba tidak hadir: wajib ganti balik) | "awal" (dimaklumkan awal, belum diputuskan) | "balik" (dimaklumkan awal, akan ganti balik) | "bayar"
//   bagi: pengganti semasa ia dijawab; jika penggantinya sudah bertukar, jawapan lama tidak dipakai lagi.
// Belum dijawab dikira wajib ganti balik. Pengganti yang tiada giliran dalam peranan itu (noja, pengerusi, bilal menggantikan imam,
// imam menggantikan bilal) lain tugasnya, jadi sentiasa dibayar, tanpa pilihan ini.
import { tambahHari } from "./tarikh.js"

export const CARA = ["tiba", "awal", "balik", "bayar"]
const TEMPOH = 7 // hari selepas bulan tamat; sama dalam portal_urus_ganti (00000028)

export const caraUrus = (slot, peranan) => { const u = slot[`${peranan}Urus`]; return u && u.bagi === slot[peranan] && CARA.includes(u.cara) ? u.cara : "" }

/** Tambah `urusan` pada setiap penggantian: "selesai" (sudah diganti balik) | "saguhati" | "bayar" | "awal" | "balik" | "tiba" | "" (belum dijawab).
 *  Ganti balik = waktu penggantinya pula yang diambil, dalam peranan dan bulan yang sama. Waktu yang dibayar tidak dipadankan.
 *  Yang wajib diganti balik diselesaikan dahulu, kemudian yang belum diputuskan. */
export function tambahUrusan(senarai) {
  const boleh = senarai.filter(x => x.jenis === "ganti" && x.cara !== "bayar"), kunci = (x, a, b) => `${x.p}|${a}|${b}`
  const turutan = x => (x.cara === "awal" ? 2 : x.cara === "balik" ? 1 : 0), balas = {}, selesai = new Set()
  for (const x of boleh) { const k = kunci(x, x.pengganti, x.asal); balas[k] = (balas[k] || 0) + 1 }
  for (const x of [...boleh].sort((a, b) => turutan(a) - turutan(b))) { const k = kunci(x, x.asal, x.pengganti); if (balas[k] > 0) { balas[k]--; selesai.add(x.id) } }
  return senarai.map(x => ({ ...x, urusan: selesai.has(x.id) ? "selesai" : x.jenis === "ganti" ? x.cara : x.jenis }))
}

/** Boleh dijawab atau diubah: penggantinya sama giliran dan waktunya belum diganti balik. */
export const bolehUrus = x => x.jenis === "ganti" && x.urusan !== "selesai"
/** Pengganti sendiri boleh mengubahnya sehingga 7 hari selepas bulan itu tamat. */
export function dalamTempohUrus(bulan, iso) {
  const [t, m] = bulan.split("-").map(Number), akhir = `${bulan}-${String(new Date(t, m, 0).getDate()).padStart(2, "0")}`
  return iso <= tambahHari(akhir, TEMPOH)
}

/** Ayat bagi satu penggantian. `saya` = nama pembaca di pautan peribadi; pengganti tidak diberi tuntutan saguhati. */
export function ayatUrusan({ urusan, jenis, asal, pengganti }, saya) {
  const a = asal === saya ? "Anda" : asal, b = pengganti === saya ? "anda" : pengganti
  if (urusan === "selesai") return `${a} sudah ganti balik`
  if (urusan === "saguhati") return pengganti === saya ? "" : `${a} bayar ${b}, tidak perlu ganti balik`
  if (jenis === "bayar") return `${a} bayar ${b}, tidak perlu ganti balik`
  if (urusan === "bayar") return `Dimaklumkan awal. ${a} bayar ${b}`
  if (urusan === "balik") return `Dimaklumkan awal. ${a} akan ganti balik`
  if (urusan === "awal") return "Dimaklumkan awal. Belum diputuskan: ganti balik atau bayar"
  return `${a} wajib ganti balik`
}

/** Yang belum selesai, seorang kepada seorang: [{ asal, pengganti, peranan, balik, awal, bayar, saguhati }] (bilangan waktu). */
export function bakiGanti(senarai) {
  const k = new Map()
  for (const x of senarai) {
    const jenis = { awal: "awal", bayar: "bayar", saguhati: "saguhati", selesai: "" }[x.urusan] ?? "balik"
    if (!jenis || x.kira === "belum") continue
    const id = `${x.peranan}|${x.asal}|${x.pengganti}`
    if (!k.has(id)) k.set(id, { id, asal: x.asal, pengganti: x.pengganti, peranan: x.peranan, balik: 0, awal: 0, bayar: 0, saguhati: 0 })
    k.get(id)[jenis]++
  }
  return [...k.values()]
}
/** cth. "ganti balik 2 waktu, bayar 1 waktu, 1 waktu belum diputuskan". */
export const ayatBaki = b => [b.balik && `ganti balik ${b.balik} waktu`, b.bayar + b.saguhati > 0 && `bayar ${b.bayar + b.saguhati} waktu`, b.awal && `${b.awal} waktu belum diputuskan`].filter(Boolean).join(", ")

export function tulisUrus(slot, peranan, cara, oleh) {
  slot[`${peranan}Urus`] = { cara, bagi: slot[peranan], oleh, pada: new Date().toISOString() }
}

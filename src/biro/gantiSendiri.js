// "Saya ganti": waktu semasa dikesan daripada waktu solat Muar, dan siapa boleh menanda penggantian di pautan peribadinya.
// Had yang sama disemak semula di pelayan (portal_ganti dalam 00000033_gandingan.sql).
import { NAMA_WAKTU, PERANAN, diganti, jenisGanti, patutGanti, semuaSlot, yangDiganti } from "./pegawai.js"
import { tambahHari } from "./tarikh.js"
import { giliran, timData } from "./timPegawai.js"
import { waktuSolatMuar } from "./waktuSolat.js"

const AWAL = 15 // minit sebelum azan
export const HAD_GANDINGAN = 6 // jam sebelum azan: imam dan bilal yang bergandingan saling menggantikan secara terpaksa sahaja, tidak dirancang awal
const BERLALU = 60 // minit selepas azan: solatnya sudah selesai, jadi "sekarang" menjadi "tadi"

/** Waktu yang sudah bermula hari ini dan semalam, terbaru dahulu: [{ tarikh, waktu, bila }]. Yang pertama ialah waktu semasa. */
export function waktuLalu({ iso, minit }) {
  const w = waktuSolatMuar(iso), semalam = tambahHari(iso, -1)
  const ini = NAMA_WAKTU.filter(n => minit >= w[n] - AWAL).reverse()
  const bila = (n, i) => (minit < w[n] ? "sebentar lagi" : i || minit >= w[n] + BERLALU ? "tadi" : "sekarang")
  return [
    ...ini.map((n, i) => ({ tarikh: iso, waktu: n, bila: bila(n, i) })),
    ...[...NAMA_WAKTU].reverse().map(n => ({ tarikh: semalam, waktu: n, bila: "semalam" })),
  ]
}

/** Sudah dalam had gandingan (atau waktunya sudah berlalu)? */
export function dekatWaktu({ tarikh, waktu }, { iso, minit }) {
  const hari = Math.round((Date.parse(tarikh) - Date.parse(iso)) / 864e5)
  return hari * 1440 + waktuSolatMuar(tarikh)[waktu] - minit <= HAD_GANDINGAN * 60
}

/** Waktu lalu yang ada dalam jadual dikunci: [{ …waktuLalu, bulan, slot, dekat }]. */
export const slotLalu = (senaraiBulan, kini) => waktuLalu(kini).flatMap(x => {
  const bulan = senaraiBulan.find(b => b.bulan === x.tarikh.slice(0, 7) && b.data.dikunci)
  const slot = semuaSlot(bulan?.data).find(s => s.tarikh === x.tarikh && s.waktu === x.waktu)
  return slot ? [{ ...x, bulan, slot, dekat: true }] : []
})

/** Semua waktu satu hari dalam bulan yang dikunci, ikut urutan: [{ tarikh, waktu, bila, bulan, slot, depan, lepas, dekat }].
 *  `depan` = belum tiba (boleh ditanda lebih awal); `lepas` = sebelum semalam (tidak boleh ditanda lagi). */
export function slotHari(bulan, tarikh, kini) {
  const lalu = waktuLalu(kini), had = tambahHari(kini.iso, -1)
  return semuaSlot(bulan?.data).filter(s => s.tarikh === tarikh).sort((a, b) => NAMA_WAKTU.indexOf(a.waktu) - NAMA_WAKTU.indexOf(b.waktu)).map(slot => {
    const ada = lalu.find(x => x.tarikh === tarikh && x.waktu === slot.waktu), lepas = tarikh < had, depan = !ada && !lepas
    return { tarikh, waktu: slot.waktu, bila: ada?.bila || (depan && tarikh === kini.iso ? "nanti" : ""), bulan, slot, depan, lepas, dekat: dekatWaktu(slot, kini) }
  })
}

const bergiliran = (tim, nama) => PERANAN.some(([p]) => giliran(tim, p).includes(nama))
/** Gandingan sendiri: imam kepada bilal, atau bilal kepada imam, pada waktu yang sama. */
const bergandingan = (slot, nama, p) => slot[p === "imam" ? "bilal" : "imam"] === nama
/** Peranan yang boleh diganti oleh seseorang: imam, bilal dan pengerusi kedua-duanya; noja bilal sahaja. */
const perananGanti = (tim, nama, p) => nama === tim.pengerusi || bergiliran(tim, nama) || (p === "bilal" && nama === tim.noja)

/** Boleh ditanda jika belum diganti dan bukan waktunya sendiri. Gandingan sendiri hanya apabila `dekat` (terpaksa).
 *  Yang tidak bergiliran imam hanya boleh menggantikan imam gandingannya. */
export function bolehGanti(slot, peranan, nama, tim, dekat) {
  return !diganti(slot, peranan) && layakGanti(slot, peranan, nama, tim, dekat)
}
function layakGanti(slot, peranan, nama, tim, dekat) {
  const asal = slot[`${peranan}Asal`]
  if (!asal || asal === nama || slot[peranan] === nama || !perananGanti(tim, nama, peranan)) return false
  if (nama === tim.pengerusi) return true
  return bergandingan(slot, nama, peranan) ? dekat : peranan === "bilal" || giliran(tim, "imam").includes(nama)
}

// Sempadan kasar sebelum azan paling awal setahun; sama dalam SQL
const MULA = { Subuh: "05:10", Zohor: "12:30", Asar: "15:30", Maghrib: "18:30", Isyak: "19:40" }
/** Penggantian yang ditanda sebelum waktunya masih satu janji: orangnya mungkin tidak datang. Yang ditanda selepas itu ialah rekod kehadiran. */
const janjiSahaja = (slot, peranan) => {
  const t = slot[`${peranan}Tanda`]
  return diganti(slot, peranan) && !patutGanti(slot, peranan) && t?.oleh === slot[peranan] && new Date(t.pada) < new Date(`${slot.tarikh}T${MULA[slot.waktu]}:00+08:00`)
}
/** Jemaah mengisi tempat imam atau bilal: direkod oleh bilal yang bertugas waktu itu (imam sahaja), atau pengerusi. */
const bolehJemaah = (slot, peranan, nama, tim) => !!slot[`${peranan}Asal`] && slot[peranan] !== nama && (!diganti(slot, peranan) || janjiSahaja(slot, peranan)) && (nama === tim.pengerusi || (peranan === "imam" && slot.bilal === nama))

export const bolehBatal = (slot, peranan, nama) => diganti(slot, peranan) && slot[`${peranan}Tanda`]?.oleh === nama

/** Yang perlu dilihat oleh `nama` bagi satu waktu: "boleh" ditanda, "saya" ganti (batal = tanda sendiri), sedang "tugas", atau sudah diganti orang "lain".
 *  `asal` = pegawai yang ketiadaannya diisi; `tidakDatang` = penggantinya (`kini`) hanya berjanji, jadi boleh ditanda tidak datang; `jemaah` = boleh direkod diisi jemaah. */
export const keadaanWaktu = ({ slot, bulan, lepas, depan, dekat }, nama) => PERANAN.flatMap(([p, label]) => {
  const tim = timData(bulan.data), ganti = diganti(slot, p)
  const jenis = !lepas && bolehGanti(slot, p, nama, tim, dekat) ? "boleh" : slot[p] === nama ? (ganti ? "saya" : "tugas") : ganti && (perananGanti(tim, nama, p) || slot[`${p}Asal`] === nama || bolehBatal(slot, p, nama)) ? "lain" : ""
  const tiba = !lepas && !depan, jemaah = tiba && bolehJemaah(slot, p, nama, tim)
  return jenis || jemaah ? [{ peranan: p, label, jenis, asal: yangDiganti(slot, p), kini: slot[p], batal: !lepas && bolehBatal(slot, p, nama), jemaah,
    tidakDatang: tiba && janjiSahaja(slot, p) && layakGanti(slot, p, nama, tim, true), olehJemaah: ganti && jenisGanti(slot[p], p, tim) === "jemaah" }] : []
})

/** Sebab satu nama tidak boleh ditanda oleh `nama`, untuk dipaparkan apabila ditekan; "" jika boleh atau sudah ada keadaannya. */
export function sebabTidakBoleh({ slot, bulan, lepas, dekat }, p, nama) {
  const tim = timData(bulan.data)
  if (lepas) return "Waktu ini sudah lama berlalu. Beritahu Biro Pendidikan jika perlu dibetulkan."
  if (!perananGanti(tim, nama, p)) return "Noja hanya boleh menggantikan bilal."
  if (layakGanti(slot, p, nama, tim, dekat)) return ""
  if (bergandingan(slot, nama, p)) return `Anda bergandingan dengan ${p} ini, jadi penggantian tidak boleh dirancang awal. Ia boleh ditanda mulai ${HAD_GANDINGAN} jam sebelum azan.`
  return p === "imam" ? "Anda tidak bertugas sebagai bilal pada waktu ini, jadi tidak boleh menggantikan imamnya." : ""
}

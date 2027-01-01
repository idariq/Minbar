// "Saya ganti": waktu semasa dikesan daripada waktu solat Muar, dan siapa boleh menanda penggantian di pautan peribadinya.
// Had yang sama disemak semula di pelayan (portal_ganti dalam 00000029_ganti_awal.sql).
import { NAMA_WAKTU, PERANAN, diganti, semuaSlot } from "./pegawai.js"
import { tambahHari } from "./tarikh.js"
import { giliran, timData } from "./timPegawai.js"
import { waktuSolatMuar } from "./waktuSolat.js"

const AWAL = 15 // minit sebelum azan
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

/** Waktu lalu yang ada dalam jadual dikunci: [{ …waktuLalu, bulan, slot }]. */
export const slotLalu = (senaraiBulan, kini) => waktuLalu(kini).flatMap(x => {
  const bulan = senaraiBulan.find(b => b.bulan === x.tarikh.slice(0, 7) && b.data.dikunci)
  const slot = semuaSlot(bulan?.data).find(s => s.tarikh === x.tarikh && s.waktu === x.waktu)
  return slot ? [{ ...x, bulan, slot }] : []
})

/** Semua waktu satu hari dalam bulan yang dikunci, ikut urutan: [{ tarikh, waktu, bila, bulan, slot, depan, lepas }].
 *  `depan` = belum tiba (boleh ditanda lebih awal); `lepas` = sebelum semalam (tidak boleh ditanda lagi). */
export function slotHari(bulan, tarikh, kini) {
  const lalu = waktuLalu(kini), had = tambahHari(kini.iso, -1)
  return semuaSlot(bulan?.data).filter(s => s.tarikh === tarikh).sort((a, b) => NAMA_WAKTU.indexOf(a.waktu) - NAMA_WAKTU.indexOf(b.waktu)).map(slot => {
    const ada = lalu.find(x => x.tarikh === tarikh && x.waktu === slot.waktu), lepas = tarikh < had, depan = !ada && !lepas
    return { tarikh, waktu: slot.waktu, bila: ada?.bila || (depan && tarikh === kini.iso ? "nanti" : ""), bulan, slot, depan, lepas }
  })
}

const bergiliran = (tim, nama) => PERANAN.some(([p]) => giliran(tim, p).includes(nama))
/** Bilal menggantikan imam hanya pada waktu dia sendiri bergandingan dengan imam itu; yang bergiliran imam boleh bila-bila. */
const bergandingan = (slot, tim, nama, p) => p !== "imam" || giliran(tim, "imam").includes(nama) || nama === tim.pengerusi || slot.bilal === nama
/** Peranan yang boleh diganti oleh seseorang: imam, bilal dan pengerusi kedua-duanya; noja bilal sahaja. */
const perananGanti = (tim, nama, p) => nama === tim.pengerusi || bergiliran(tim, nama) || (p === "bilal" && nama === tim.noja)

/** Boleh ditanda jika belum diganti dan bukan waktunya sendiri.
 *  Bilal yang bertugas boleh turut menjadi imam; imam yang bertugas tidak turut menjadi bilal. */
export function bolehGanti(slot, peranan, nama, tim) {
  if (!slot[`${peranan}Asal`] || diganti(slot, peranan) || slot[peranan] === nama || !perananGanti(tim, nama, peranan) || !bergandingan(slot, tim, nama, peranan)) return false
  return nama === tim.pengerusi || peranan === "imam" || slot.imam !== nama
}

export const bolehBatal = (slot, peranan, nama) => diganti(slot, peranan) && slot[peranan] === nama && slot[`${peranan}Tanda`]?.oleh === nama

/** Yang perlu dilihat oleh `nama` bagi satu waktu: "boleh" ditanda, "saya" ganti (batal = tanda sendiri), sedang "tugas", atau sudah diganti orang "lain". */
export const keadaanWaktu = ({ slot, bulan, lepas }, nama) => PERANAN.flatMap(([p, label]) => {
  const tim = timData(bulan.data), ganti = diganti(slot, p)
  const jenis = !lepas && bolehGanti(slot, p, nama, tim) ? "boleh" : slot[p] === nama ? (ganti ? "saya" : "tugas") : ganti && perananGanti(tim, nama, p) ? "lain" : ""
  return jenis ? [{ peranan: p, label, jenis, asal: slot[`${p}Asal`], kini: slot[p], batal: !lepas && bolehBatal(slot, p, nama) }] : []
})

/** Sebab satu nama tidak boleh ditanda oleh `nama`, untuk dipaparkan apabila ditekan; "" jika boleh atau sudah ada keadaannya. */
export function sebabTidakBoleh({ slot, bulan, lepas }, p, nama) {
  const tim = timData(bulan.data)
  if (lepas) return "Waktu ini sudah lama berlalu. Beritahu Biro Pendidikan jika perlu dibetulkan."
  if (!perananGanti(tim, nama, p)) return "Noja hanya boleh menggantikan bilal."
  if (!bergandingan(slot, tim, nama, p)) return "Anda tidak bertugas sebagai bilal pada waktu ini, jadi tidak boleh menggantikan imamnya."
  return p === "bilal" && slot.imam === nama ? "Anda imam pada waktu ini, jadi tidak boleh menjadi bilal serentak." : ""
}

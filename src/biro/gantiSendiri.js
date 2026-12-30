// "Saya ganti": waktu semasa dikesan daripada waktu solat Muar, dan siapa boleh menanda penggantian di pautan peribadinya.
// Had yang sama disemak semula di pelayan (portal_ganti dalam 00000019_ganti_sendiri.sql).
import { NAMA_WAKTU, PERANAN, diganti, semuaSlot } from "./pegawai.js"
import { tambahHari } from "./tarikh.js"
import { giliran, timData } from "./timPegawai.js"
import { waktuSolatMuar } from "./waktuSolat.js"

const AWAL = 15 // minit sebelum azan
const BERLALU = 60 // minit selepas azan: solatnya sudah selesai, jadi kad beralih ke bawah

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

/** Solat waktu semasa sudah selesai (lebih sejam selepas azan). */
export const sudahBerlalu = x => x.bila === "tadi" || x.bila === "semalam"

/** Peranan yang boleh diganti oleh seseorang: noja bilal sahaja; pengerusi imam dan bilal; pegawai lain peranan gilirannya. */
const perananGanti = (tim, nama, p) => nama === tim.pengerusi || (p === "bilal" && nama === tim.noja) || giliran(tim, p).includes(nama)

/** Boleh ditanda jika belum diganti dan bukan waktunya sendiri.
 *  Bilal yang bertugas boleh turut menjadi imam; imam yang bertugas tidak turut menjadi bilal. */
export function bolehGanti(slot, peranan, nama, tim) {
  if (!slot[`${peranan}Asal`] || diganti(slot, peranan) || slot[peranan] === nama || !perananGanti(tim, nama, peranan)) return false
  return nama === tim.pengerusi || peranan === "imam" || slot.imam !== nama
}

export const bolehBatal = (slot, peranan, nama) => diganti(slot, peranan) && slot[peranan] === nama && slot[`${peranan}Tanda`]?.oleh === nama

/** Yang perlu dilihat oleh `nama` bagi satu waktu: "boleh" ditanda, "saya" ganti (batal = tanda sendiri), sedang "tugas", atau sudah diganti orang "lain". */
export const keadaanWaktu = ({ slot, bulan }, nama) => PERANAN.flatMap(([p, label]) => {
  const tim = timData(bulan.data), ganti = diganti(slot, p)
  const jenis = bolehGanti(slot, p, nama, tim) ? "boleh" : slot[p] === nama ? (ganti ? "saya" : "tugas") : ganti && perananGanti(tim, nama, p) ? "lain" : ""
  return jenis ? [{ peranan: p, label, jenis, asal: slot[`${p}Asal`], kini: slot[p], batal: bolehBatal(slot, p, nama) }] : []
})

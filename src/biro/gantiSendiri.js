// "Saya ganti": waktu semasa dikesan daripada waktu solat Muar, dan siapa boleh menanda penggantian di pautan peribadinya.
// Had yang sama disemak semula di pelayan (portal_ganti dalam 00000019_ganti_sendiri.sql).
import { NAMA_WAKTU, PERANAN, diganti, semuaSlot } from "./pegawai.js"
import { tambahHari } from "./tarikh.js"
import { giliran, timData } from "./timPegawai.js"
import { waktuSolatMuar } from "./waktuSolat.js"

const AWAL = 15 // minit sebelum azan

/** Waktu yang sudah bermula hari ini dan semalam, terbaru dahulu: [{ tarikh, waktu, bila }]. Yang pertama ialah waktu semasa. */
export function waktuLalu({ iso, minit }) {
  const w = waktuSolatMuar(iso), semalam = tambahHari(iso, -1)
  const ini = NAMA_WAKTU.filter(n => minit >= w[n] - AWAL).reverse()
  const bila = (n, i) => (i || (n === "Subuh" && minit >= w.Syuruk) ? "tadi" : "sekarang")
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

/** Noja hanya bilal; pengerusi imam dan bilal; pegawai lain peranan gilirannya.
 *  Bilal yang bertugas boleh turut menjadi imam; imam yang bertugas tidak turut menjadi bilal. */
export function bolehGanti(slot, peranan, nama, tim) {
  if (!slot[`${peranan}Asal`] || diganti(slot, peranan) || slot[peranan] === nama) return false
  if (nama === tim.pengerusi) return true
  if (peranan === "bilal" && slot.imam === nama) return false
  return (peranan === "bilal" && nama === tim.noja) || giliran(tim, peranan).includes(nama)
}

export const bolehBatal = (slot, peranan, nama) => diganti(slot, peranan) && slot[peranan] === nama && slot[`${peranan}Tanda`]?.oleh === nama

/** Keadaan imam dan bilal satu waktu dari sudut `nama`. */
export const keadaanWaktu = ({ slot, bulan }, nama) => PERANAN.map(([p, label]) => ({
  peranan: p, label, asal: slot[`${p}Asal`], kini: slot[p], ganti: diganti(slot, p),
  boleh: bolehGanti(slot, p, nama, timData(bulan.data)), batal: bolehBatal(slot, p, nama),
}))

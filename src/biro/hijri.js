import { tambahHari } from "./tarikh.js"
import { adaTakwim, waktuSolatMuar } from "./waktuSolat.js"

// 1 haribulan setiap bulan Hijri daripada Takwim Jabatan Mufti Johor. Tambah tahun baharu setiap Disember bersama takwim.js.
// Ramadan, Syawal dan Zulhijjah tertakluk kepada pengumuman rasmi: jika berbeza, ubah tarikh barisnya di sini.
const AWAL_BULAN = [
  ["2026-12-11", "Rejab 1448H"],
  ["2027-01-10", "Syaaban 1448H"],
  ["2027-02-08", "Ramadan 1448H"],
  ["2027-03-10", "Syawal 1448H"],
  ["2027-04-09", "Zulkaedah 1448H"],
  ["2027-05-08", "Zulhijjah 1448H"],
  ["2027-06-06", "Muharam 1449H"],
  ["2027-07-06", "Safar 1449H"],
  ["2027-08-04", "Rabiulawal 1449H"],
  ["2027-09-02", "Rabiulakhir 1449H"],
  ["2027-10-02", "Jamadilawal 1449H"],
  ["2027-10-31", "Jamadilakhir 1449H"],
  ["2027-11-30", "Rejab 1449H"],
  ["2027-12-29", "Syaaban 1449H"],
]

/** 1 Rejab sebelum Ramadan yang bermula pada `mula`; di luar takwim rasmi, dianggarkan 59 hari lebih awal. */
export function awalRejab(mula) {
  const dekat = AWAL_BULAN.filter(([iso, nama]) => nama.startsWith("Rejab") && iso < mula).pop()?.[0]
  return dekat && dekat >= tambahHari(mula, -65) ? dekat : tambahHari(mula, -59)
}

/** Tarikh Hijri pada saat ini, cth. "18 Rejab 1448H". Hari Hijri bermula pada Maghrib. "" jika di luar takwim rasmi. */
export function tarikhHijri({ iso, minit }) {
  if (!adaTakwim(iso)) return ""
  const hari = minit >= waktuSolatMuar(iso).Maghrib ? tambahHari(iso, 1) : iso
  const awal = AWAL_BULAN.filter(([mula]) => mula <= hari).pop()
  return awal ? `${Math.round((Date.parse(hari) - Date.parse(awal[0])) / 864e5) + 1} ${awal[1]}` : ""
}

import { pecahBaki } from "./agihan.js"
import { tarikhKeISO } from "./tarikh.js"
import { WAKTU_SORT, WAKTU_CUTOFF_HOUR } from "./konstanta.js"

const BULAN = ["Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"]

export function isoHariIni(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** Tarikh ISO → "14 Disember 2026". */
export function tarikhPanjang(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "")
  return m ? `${+m[3]} ${BULAN[+m[2] - 1]} ${m[1]}` : (iso || "")
}

/**
 * Ringkasan satu bulan Biro Pendidikan untuk halaman Utama.
 * `data` = lajur `data` jsonb biro_bulan; `bulan` = "YYYY-MM"; `sekarang` = Date (boleh disuntik untuk ujian).
 * Formula baki sama dengan skrin bulan: agihan + baki lalu − jumlah yang sudah dibayar (slot `sebenar`).
 */
export function ringkasKuliah(data, bulan, sekarang = new Date()) {
  const semua = (data?.minggu || []).flatMap(m => m.slots || [])
  const aktif = semua.filter(s => !s.muslimat && !s.ditangguhJadual)
  const hari = isoHariIni(sekarang)
  const jam = sekarang.getHours()
  const dengan = aktif.map(s => ({ s, iso: tarikhKeISO(s.tarikh, bulan) })).filter(x => x.iso)
  dengan.sort((a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.s.waktu] ?? 9) - (WAKTU_SORT[b.s.waktu] ?? 9))
  const akanDatang = dengan.filter(({ s, iso }) => iso > hari || (iso === hari && jam < (WAKTU_CUTOFF_HOUR[s.waktu] ?? 24)))
  const perluPenceramah = aktif.filter(s => !s.kewanganSahaja && !s.programRasmi && !(s.penceramah || "").trim()).length
  const totalAgihan = (data?.agihan || []).reduce((a, e) => a + (e.jumlah || 0), 0)
  const bakiLalu = pecahBaki(data?.bakiLalu).total
  const dibayar = aktif.reduce((a, s) => s.sebenar ? a + (s.kadar || 0) + (s.sarapan || 0) : a, 0)
  return {
    jumlahSlot: aktif.length,
    tinggal: akanDatang.length,
    perluPenceramah,
    baki: totalAgihan + bakiLalu - dibayar,
    seterusnya: akanDatang.slice(0, 4).map(({ s, iso }) => ({ ...s, iso })),
  }
}

/** Slot Jadual Pegawai untuk tarikh ISO tertentu, ikut susunan waktu solat. */
export function pegawaiHariIni(data, hariISO) {
  const ORD = { Subuh: 0, Zohor: 1, Asar: 2, Maghrib: 3, Isyak: 4 }
  return (data?.minggu || []).flatMap(m => m.slots || [])
    .filter(s => s.tarikh === hariISO)
    .sort((a, b) => (ORD[a.waktu] ?? 9) - (ORD[b.waktu] ?? 9))
}

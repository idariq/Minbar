import { pecahBaki } from "./agihan.js"
import { adaLejar, kiraLejar } from "./lejar.js"
import { tambahHari, tarikhKeISO } from "./tarikh.js"
import { WAKTU_SORT, WAKTU_CUTOFF_HOUR } from "./konstanta.js"

const BULAN = ["Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"]

export function isoHariIni(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** Kad penceramah dan Jadual A2 bulan depan selalunya dihantar sebelum bulan itu bermula: [bulan ini, bulan depan] jika pengguna perlu ditanya,
 *  iaitu apabila bulan semasa sedang dibuka dan jadual bulan depan sudah wujud. Selainnya null: guna bulan yang sedang dibuka. */
export function duaBulan(senarai, dibuka, hariIni) {
  const ini = hariIni.slice(0, 7), depan = tambahHari(`${ini}-28`, 4).slice(0, 7), cari = bulan => senarai?.find(b => b.bulan === bulan)
  return dibuka === ini && cari(ini) && cari(depan) ? [cari(ini), cari(depan)] : null
}

/** Tarikh ISO → "14 Disember 2026". */
export function tarikhPanjang(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "")
  return m ? `${+m[3]} ${BULAN[+m[2] - 1]} ${m[1]}` : (iso || "")
}

const slotBiro = s => !s.muslimat && !s.ditangguhJadual

/** Wang bulan ini. Bulan lejar: duit di tangan atau tuntutan (sama dengan tab Laporan); bulan lama: baki agihan
 *  = agihan + baki lalu − jumlah yang sudah dibayar (slot `sebenar`). */
export function ringkasWang(data, bulan) {
  if (adaLejar(data)) {
    const l = kiraLejar(data, bulan)
    return l.tuntutanAkhir > 0
      ? { jenis: "tuntutan", label: "Tuntutan kepada bendahari", jumlah: l.tuntutanAkhir }
      : { jenis: "tunai", label: "Duit di tangan", jumlah: l.bakiAkhir }
  }
  const slots = (data?.minggu || []).flatMap(m => m.slots || []).filter(slotBiro)
  const agihan = (data?.agihan || []).reduce((a, e) => a + (e.jumlah || 0), 0)
  const dibayar = slots.reduce((a, s) => s.sebenar ? a + (s.kadar || 0) + (s.sarapan || 0) : a, 0)
  return { jenis: "agihan", label: "Baki agihan", jumlah: agihan + pecahBaki(data?.bakiLalu).total - dibayar }
}

/** Bilangan slot dari hari ini hingga hujung bulan yang belum ada penceramah. */
export function perluPenceramah(data, bulan, hariISO) {
  return (data?.minggu || []).flatMap(m => m.slots || [])
    .filter(s => slotBiro(s) && !s.programRasmi && !(s.penceramah || "").trim() && tarikhKeISO(s.tarikh, bulan) >= hariISO).length
}

/** Kuliah { iso, slot } belum berlangsung pada `kini` (sekarangMalaysia). */
export const belumLepas = (x, kini) => x.iso > kini.iso || (x.iso === kini.iso && kini.minit < (WAKTU_CUTOFF_HOUR[x.slot.waktu] ?? 24) * 60)

/**
 * Susun kuliah untuk halaman Hari Ini daripada satu atau lebih bulan.
 * `rekodBulan` = [{ id, bulan, data }]; `kini` = { iso, minit } (sekarangMalaysia).
 * Hasil: { utama, hariIni, semalam, esok } — setiap item { slot, iso, mIdx, rekodId }.
 * `utama` = kuliah seterusnya yang belum lepas dan tidak ditangguhkan (tidak diulang dalam senarai lain).
 */
export function susunHariIni(rekodBulan, kini) {
  const semua = rekodBulan.flatMap(r => (r.data?.minggu || []).flatMap((m, mIdx) =>
    (m.slots || []).filter(s => !s.ditangguhJadual).map(slot => ({ slot, mIdx, rekodId: r.id, iso: tarikhKeISO(slot.tarikh, r.bulan) }))
  )).filter(x => x.iso)
  semua.sort((a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9))
  const utama = semua.find(x => belumLepas(x, kini) && x.slot.status !== "Tangguh") || null
  const pada = iso => semua.filter(x => x.iso === iso && x !== utama)
  return { utama, hariIni: pada(kini.iso), semalam: pada(tambahHari(kini.iso, -1)), esok: pada(tambahHari(kini.iso, 1)) }
}

/** Slot Jadual Pegawai untuk tarikh ISO tertentu, ikut susunan waktu solat. */
export function pegawaiHariIni(data, hariISO) {
  const ORD = { Subuh: 0, Zohor: 1, Asar: 2, Maghrib: 3, Isyak: 4 }
  return (data?.minggu || []).flatMap(m => m.slots || [])
    .filter(s => s.tarikh === hariISO)
    .sort((a, b) => (ORD[a.waktu] ?? 9) - (ORD[b.waktu] ?? 9))
}

/** "RM 150" / "−RM 150". */
export const rm = n => `${n < 0 ? "−" : ""}RM ${Math.abs(n)}`

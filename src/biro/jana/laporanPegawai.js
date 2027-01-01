// Laporan imam dan bilal sebulan untuk rekod dan audit: prestasi kehadiran, rekod penggantian dan ruang pengesahan (A4 menegak),
// kemudian Jadual Asal dan jadual sebenar berbentuk papan (A4 melintang).
import { PERANAN, gantiBerkira, namaPengganti, prestasi, semuaSlot, sudahTiba } from "../pegawai.js"
import { formatTarikh } from "../tarikh.js"
import { timData } from "../timPegawai.js"
import { NASIHAT_JEMAAH } from "../urusGanti.js"
import { jam12 } from "../waktuSolat.js"
import { senaraiTukar } from "../tukarTugas.js"
import { KANAN, KELABU, TEPI, TINGGI, TINTA, bukaPdf } from "./kertasPdf.js"
import { lukisPapan } from "./papanPegawai.js"

const ATAS = 14, BAWAH = TINGGI - 17, KEPALA_JADUAL = "#e7eef8"
const KIRAAN = { hadir: "Sudah ganti balik", tidak: "Dikira tidak hadir", bayar: "Tidak hadir (bayar)", belum: "Belum dikira", jemaah: "Tidak hadir (jemaah)" }

/** `kini` = { iso, minit }; waktu yang azannya belum masuk tidak dikira. */
export async function janaPdfPegawai({ data, bulan, label, kini, masjid = "Masjid Parit Setongkat" }) {
  const [{ doc, tulis, pecah, petak, garis, kepala, kaki }, asal, sebenar] = await Promise.all([
    bukaPdf(),
    lukisPapan({ bulan, data, masjid, asal: true, tajuk: "Jadual Asal Imam dan Bilal" }),
    lukisPapan({ bulan, data, masjid, tajuk: "Jadual Sebenar Imam dan Bilal" }),
  ])
  const belumTamat = semuaSlot(data).some(s => !sudahTiba(s, kini))
  let y = ATAS

  /** Jadual bergaris; tajuk lajur diulang pada muka baharu. `lajur` = [[tajuk, x, jajar, berat]]. */
  function jadual(tajuk, lajur, baris) {
    const T = 8
    const kepalaJadual = () => {
      petak(TEPI, y, KANAN - TEPI, T, 2, KEPALA_JADUAL)
      lajur.forEach(([t, x, jajar]) => tulis(t, x, y + 5.4, 700, 10, TINTA, jajar))
      y += T
    }
    if (y + 8 + T * 3 > BAWAH) { doc.addPage(); y = ATAS }
    tulis(tajuk, TEPI, y + 4.5, 800, 14)
    y += 8; kepalaJadual()
    baris.forEach((b, i) => {
      if (y + T > BAWAH) { doc.addPage(); y = ATAS; kepalaJadual() }
      else if (i) garis(TEPI, KANAN, y)
      b.forEach((t, k) => { const [, x, jajar, berat = 500] = lajur[k]; tulis(String(t), x, y + 5.5, berat, 11, TINTA, jajar) })
      y += T
    })
    garis(TEPI, KANAN, y); y += 8
  }
  const perenggan = teks => {
    const b = pecah(teks, 500, 10, KANAN - TEPI)
    if (y + b.length * 4.8 > BAWAH) { doc.addPage(); y = ATAS }
    b.forEach(t => { tulis(t, TEPI, y + 3, 500, 10, KELABU); y += 4.8 })
    y += 5
  }

  kepala({ unit: null, masjid, tajuk: "Laporan imam dan bilal", label })
  y = 58
  if (belumTamat) {
    petak(TEPI, y, KANAN - TEPI, 10, 3, "#fff3cd", "#e6cf8c")
    tulis(`Bulan ini belum tamat. Kehadiran dikira setakat ${formatTarikh(kini.iso)}, ${jam12(kini.minit)}.`, TEPI + 5, y + 6.5, 700, 10.5, "#6b4500")
    y += 16
  }
  for (const [p, l] of PERANAN) {
    jadual(`Kehadiran ${l.toLowerCase()}`, [["Pegawai", TEPI + 4, "left", 700], ["Jadual asal", 80, "right"], ["Sudah tiba", 106, "right"], ["Hadir", 126, "right"], ["Menggantikan", 160, "right"], ["Peratus hadir", KANAN - 4, "right", 700]],
      prestasi(data, p, kini).map(x => [x.nama, x.waktu || "–", x.tiba || "–", x.tiba ? x.hadir : "–", x.menggantikan || "–", x.peratus === null ? "–" : `${x.peratus}%`]))
  }
  perenggan("Peratus hadir dikira daripada jadual asal sebulan. Waktu yang sudah diganti balik dalam bulan yang sama dikira hadir. Menggantikan ialah waktu bertugas bagi pihak pegawai lain.")

  const semuaGanti = gantiBerkira(data, kini), ganti = semuaGanti.filter(x => !x.janji), tim = timData(data)
  if (ganti.length) jadual(`Rekod penggantian (${ganti.length} waktu)`, [["Tarikh", TEPI + 4, "left", 700], ["Waktu", 58, "left"], ["Tugas", 80, "left"], ["Pegawai asal", 98, "left"], ["Pengganti", 128, "left"], ["Kiraan", KANAN - 4, "right"]],
    ganti.map(x => [`${formatTarikh(x.tarikh)}, ${x.hari}`, x.waktu, x.peranan, x.asal, namaPengganti(x.pengganti, tim), KIRAAN[x.kira !== "tidak" ? x.kira : x.urusan === "saguhati" ? "bayar" : ["bayar", "jemaah"].includes(x.urusan) ? x.urusan : x.kira]]))
  else { tulis("Rekod penggantian", TEPI, y + 4.5, 800, 14); y += 9; perenggan("Tiada penggantian direkodkan.") }
  for (const x of semuaGanti.filter(y => y.janji)) perenggan(`${formatTarikh(x.tarikh)}, ${x.waktu}: giliran asal ${x.peranan} ${x.asal}. ${x.pengganti} sepatutnya menggantikan tetapi tidak hadir, lalu digantikan oleh ${namaPengganti(x.janji, tim)}.${x.kira === "hadir" ? ` Tanggungan ganti balik antara ${x.pengganti} dan ${x.asal} selesai.` : ""}`)
  if (ganti.some(x => x.jenis === "jemaah")) perenggan(`Pegawai yang digantikan oleh jemaah ${NASIHAT_JEMAAH}.`)

  const tukar = senaraiTukar(data)
  if (tukar.length) {
    jadual(`Rekod tukar tugas (${tukar.length})`, [["Tarikh", TEPI + 4, "left", 700], ["Tugas", 58, "left"], ["Waktu", 76, "left"], ["Pegawai asal", 140, "left"], ["Ditukar kepada", KANAN - 4, "right", 700]],
      tukar.flatMap(t => t.bahagian.map(x => [`${formatTarikh(x.tarikh)}, ${x.hari}`, t.peranan === "imam" ? "Imam" : "Bilal", x.waktu.length === 5 ? "Sehari" : x.waktu.join(", "), x.asal, x.kini])))
    perenggan("Tukar tugas dibuat atas persetujuan dua pegawai dan bukan penggantian, jadi kehadiran dikira mengikut pegawai selepas ditukar.")
  }

  // ── Pengesahan ──
  const T = 44
  if (y + T > BAWAH) { doc.addPage(); y = ATAS }
  const lebar = (KANAN - TEPI - 10) / 2
  ;["Disediakan oleh", "Disahkan oleh"].forEach((t, i) => {
    const x = TEPI + i * (lebar + 10)
    tulis(t, x, y + 5, 800, 12)
    garis(x, x + lebar, y + 22, TINTA, 0.3)
    ;["Nama:", "Jawatan:", "Tarikh:"].forEach((n, k) => tulis(n, x, y + 28 + k * 6.5, 500, 10.5, KELABU))
  })

  for (const papan of [asal, sebenar]) {
    doc.addPage("a4", "landscape")
    doc.addImage(papan.toDataURL("image/jpeg", 0.92), "JPEG", 17.5, 8, 262, 262 * papan.height / papan.width, undefined, "FAST")
  }
  kaki(`Laporan imam dan bilal ${label}`, masjid)
  return doc
}

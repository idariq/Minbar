// Jadual imam dan bilal: rancangan sebulan → dikunci sebagai Jadual Asal → penggantian direkod.
// `imamTanda` / `bilalTanda` = { oleh, pada } jika penggantinya menanda sendiri melalui pautan ("Saya ganti").
// `imamPatut` / `bilalPatut` = { nama, tanda, urus } jika yang sepatutnya mengganti (nama) tidak datang dan tempatnya diisi orang lain: asal → nama → yang bertugas.
// Nama yang bukan pegawai = jemaah ("Jemaah" jika namanya tidak ditulis).
// Setiap waktu: { imam, bilal } = yang bertugas; { imamAsal, bilalAsal } = rancangan (diisi semasa dikunci).
import { tarikhPenuh } from "./tarikh.js"
import { caraUrus, makluman, tambahUrusan } from "./urusGanti.js"
import { waktuSolatMuar } from "./waktuSolat.js"
import { BULAN_MULA_RANCANGAN, TIM_ASAL, giliran, timData } from "./timPegawai.js"

export const PERANAN = [["imam", "Imam"], ["bilal", "Bilal"]]
export const NAMA_WAKTU = ["Subuh", "Zohor", "Asar", "Maghrib", "Isyak"]
/** Pengganti tanpa giliran: noja dan pengerusi. */
const pengganti = (tim, peranan) => (peranan === "imam" ? [tim.pengerusi] : [tim.noja, tim.pengerusi])
/** Rancangan dan rekod penggantian bermula Januari 2027; bulan sebelumnya kekal diisi waktu demi waktu. */
export const adaRancangan = bulan => (bulan || "") >= BULAN_MULA_RANCANGAN

export const semuaSlot = data => (data?.minggu || []).flatMap(m => m.slots)

/** Minggu untuk paparan: lima baris Ahad–Sabtu seperti papan magnet. Hari yang melebihi baris kelima
 *  duduk di petak kosong baris pertama (sama dengan `barisPapan` dalam gambar papan). `data.minggu` tidak diubah. */
export function mingguPaparan(data) {
  const hasil = {}
  for (const s of semuaSlot(data)) {
    const [thn, bln, h] = (s.tarikh || "").split("-").map(Number)
    const ke = h ? (Math.floor((new Date(thn, bln - 1, 1).getDay() + h - 1) / 7) % 5) + 1 : 1
    ;(hasil[ke] ||= { ke, label: `Minggu ${ke}`, slots: [] }).slots.push(s)
  }
  return Object.values(hasil)
}
const kira = (senarai, ambil) => senarai.reduce((k, x) => { const n = ambil(x); if (n) k[n] = (k[n] || 0) + 1; return k }, {})

/** Bilangan waktu setiap pegawai dalam rancangan; tiga pegawai bergiliran sentiasa disenaraikan. */
export function kuota(data, peranan) {
  const k = kira(semuaSlot(data), s => s[peranan])
  return [...new Set([...giliran(timData(data), peranan), ...Object.keys(k)])].map(nama => ({ nama, waktu: k[nama] || 0 }))
}

/** Sasaran pembahagian sama rata bagi tiga orang ikut bilangan hari, cth. 31 hari → "Sasaran: 50, 50 dan 55 waktu". */
export function ayatSasaran(data, ringkas) {
  const hari = semuaSlot(data).length / NAMA_WAKTU.length, asas = Math.floor(hari / 3) * 5, lebih = hari % 3
  if (!lebih) return `Sasaran: ${asas}${ringkas ? "" : " waktu setiap orang"}`
  return `Sasaran: ${asas}, ${lebih === 1 ? asas : asas + 5} dan ${asas + 5}${ringkas ? "" : " waktu"}`
}

export const belumDiisi = data => semuaSlot(data).filter(s => !s.imam || !s.bilal).length

/** Hari dan waktu yang nama imam dan bilalnya sama, cth. ["Ahad 3 Jan: Subuh, Isyak", "Isnin 4 Jan: sehari"]. */
export function senaraiBertindih(data) {
  const hari = new Map()
  for (const s of semuaSlot(data)) if (s.imam && s.imam === s.bilal) hari.set(s.tarikh, [...(hari.get(s.tarikh) || []), s])
  return [...hari.values()].map(h => `${h[0].hari} ${tarikhPenuh(h[0].tarikh)}: ${h.length === NAMA_WAKTU.length ? "sehari" : h.map(s => s.waktu).join(", ")}`)
}

export function kunciRancangan(data, bila) {
  data.dikunci = bila
  delete data.siap
  delete data.pernahSiap
  for (const s of semuaSlot(data)) { s.imamAsal = s.imam; s.bilalAsal = s.bilal }
}

/** Jadual Asal: nama semasa dikunci, sebelum sebarang penggantian atau tukaran tugas (tukarTugas.js), jadi tiada waktu yang dikira diganti. */
export function jadualAsal(data) {
  const slots = semuaSlot(data).map(s => ({ ...s, imam: s.imamAsal, bilal: s.bilalAsal })), cari = new Map(slots.map(s => [s.id, s]))
  for (const t of [...(data.tukaran || [])].reverse()) for (const [ids, nama] of [[t.slotA, t.a], [t.slotB, t.b]]) for (const id of ids) if (cari.has(id)) cari.get(id)[t.peranan] = nama
  for (const s of slots) { s.imamAsal = s.imam; s.bilalAsal = s.bilal }
  return { tim: data.tim, minggu: [{ slots }] }
}

/** Kembali kepada rancangan: semua penggantian dan tukaran dibuang. */
export function bukaRancangan(data) {
  const asal = new Map(semuaSlot(jadualAsal(data)).map(s => [s.id, s]))
  delete data.dikunci; delete data.tukaran
  for (const s of semuaSlot(data)) {
    s.imam = asal.get(s.id).imam; s.bilal = asal.get(s.id).bilal
    delete s.imamAsal; delete s.bilalAsal; delete s.imamTanda; delete s.bilalTanda; delete s.imamUrus; delete s.bilalUrus; delete s.imamPatut; delete s.bilalPatut
  }
}

export const diganti = (slot, peranan) => !!slot[`${peranan}Asal`] && slot[peranan] !== slot[`${peranan}Asal`]

/** Yang sepatutnya mengganti waktu ini tetapi tidak datang; "" jika tiada. */
export const patutGanti = (slot, peranan) => { const n = slot[`${peranan}Patut`]?.nama; return n && diganti(slot, peranan) && n !== slot[peranan] && n !== slot[`${peranan}Asal`] ? n : "" }
/** Pegawai yang ketiadaannya diisi: yang sepatutnya mengganti, atau pegawai asal. */
export const yangDiganti = (slot, peranan) => patutGanti(slot, peranan) || slot[`${peranan}Asal`]
/** cth. "Giliran asal Hazim. Waktu ini diperuntukkan kepada Haziq, tetapi Haziq tidak hadir."; "" jika tiada. */
export const ayatPatut = (slot, peranan) => { const n = patutGanti(slot, peranan); return n && `Giliran asal ${slot[`${peranan}Asal`]}. Waktu ini diperuntukkan kepada ${n}, tetapi ${n} tidak hadir.` }

export const JEMAAH = "Jemaah"
/** Nama pengganti untuk ayat; jemaah yang bernama disebut sebagai jemaah, cth. "Ali (jemaah)". */
export const namaPengganti = (nama, tim = TIM_ASAL) => (nama && nama !== JEMAAH && !semuaPegawai(tim).includes(nama) ? `${nama} (jemaah)` : nama)

/** Pemegang giliran (`hanya` = satu bahagian sahaja), sekali bagi setiap giliran: { nama, peranan }. */
export const orangBergilir = (data, hanya) => PERANAN.filter(([p]) => !hanya || p === hanya).flatMap(([p]) => giliran(timData(data), p).map(nama => ({ nama, peranan: p })))

/** "ganti" = sama giliran dalam peranan itu, jadi boleh diganti balik. Selainnya dibayar sahaja: "bayar" = bergiliran dalam peranan lain
 *  (bilal menggantikan imam, atau sebaliknya); "saguhati" = tiada giliran langsung (noja, pengerusi);
 *  "jemaah" = bukan pegawai: tiada ganti balik dan tiada bayaran, hanya nasihat tentang elaun. */
export const jenisGanti = (nama, peranan, tim = TIM_ASAL) => (!semuaPegawai(tim).includes(nama) ? "jemaah" : giliran(tim, peranan).includes(nama) ? "ganti" : giliran(tim, peranan === "imam" ? "bilal" : "imam").includes(nama) ? "bayar" : "saguhati")

/** Cadangan pengganti apabila pegawai asal tidak hadir; "" jika perlu dipilih sendiri. `dekat` = terpaksa, bukan dirancang awal (dekatWaktu).
 *  Imam: bilal waktu itu jika dia juga ada giliran imam (dia kekal bilal juga) dan `dekat`, jika tidak pengerusi. Bilal: pengerusi untuk Subuh, noja untuk waktu lain. */
export function gantiAuto(slot, peranan, tim = TIM_ASAL, dekat = true) {
  const asal = slot[`${peranan}Asal`]
  const nama = peranan === "imam" ? (dekat && giliran(tim, "imam").includes(slot.bilal) && asal !== slot.bilal ? slot.bilal : tim.pengerusi) : slot.waktu === "Subuh" ? tim.pengerusi : tim.noja
  return nama === asal ? "" : nama
}

/** Pilihan pengganti satu waktu, tanpa pegawai asal. */
export const pilihanGanti = (slot, peranan, tim = TIM_ASAL) => [...new Set([gantiAuto(slot, peranan, tim), ...pengganti(tim, peranan), ...giliran(tim, peranan)])].filter(n => n && n !== slot[`${peranan}Asal`])

/** Nama di bawah papan: giliran, dan nama lain yang sudah ada dalam jadual. */
export const namaPapan = (data, peranan) => [...new Set([...giliran(timData(data), peranan), ...kuota(data, peranan).map(x => x.nama)])]

/** Semua nama, untuk pilihan "Nama lain". */
export const semuaPegawai = tim => [...new Set([...giliran(tim, "imam"), ...giliran(tim, "bilal"), tim.noja, tim.pengerusi])]

const butir = (s, p, label) => ({ slot: s.id, p, tarikh: s.tarikh, hari: s.hari, waktu: s.waktu, peranan: label })
/** Senarai penggantian ikut tarikh dan waktu, satu bagi setiap waktu yang diganti. `patut` = ayat jika penggantinya mengisi tempat pengganti yang tidak datang. */
export const senaraiGanti = data => semuaSlot(data).flatMap(s => PERANAN.filter(([p]) => diganti(s, p))
  .map(([p, label]) => ({ ...butir(s, p, label), id: s.id + p, cara: caraUrus(s, p), asal: yangDiganti(s, p), pengganti: s[p], jenis: jenisGanti(s[p], p, timData(data)), tanda: s[`${p}Tanda`], patut: ayatPatut(s, p) })))
/** Penggantian yang dijanjikan tetapi penggantinya tidak datang (`janji` = yang mengisi tempatnya). Urusannya dengan pegawai asal tetap dikira seolah-olah dia datang;
 *  ketidakhadirannya sendiri ialah baris berasingan dalam `senaraiGanti`. */
export const senaraiJanji = data => semuaSlot(data).flatMap(s => PERANAN.filter(([p]) => patutGanti(s, p))
  .map(([p, label]) => { const n = patutGanti(s, p); return { ...butir(s, p, label), id: `${s.id}${p}Patut`, cara: caraUrus({ [p]: n, [`${p}Urus`]: s[`${p}Patut`].urus }, p), asal: s[`${p}Asal`], pengganti: n, jenis: jenisGanti(n, p, timData(data)), janji: s[p] } }))

/** Azan waktu itu sudah masuk? `kini` = { iso, minit }. */
export const sudahTiba = (slot, kini) => slot.tarikh < kini.iso || (slot.tarikh === kini.iso && waktuSolatMuar(kini.iso)[slot.waktu] <= kini.minit)

/** Prestasi setiap pegawai, ikut kiraan e-Jadual: waktu yang sudah diganti balik kepada penggantinya
 *  dalam bulan sama tidak dikira tidak hadir; yang dibayar tetap dikira tidak hadir. Hanya waktu yang azannya sudah masuk pada `kini` dikira hadir atau tidak:
 *  `waktu` = rancangan sebulan, `tiba` = yang sudah tiba, `hadir` dan `tidak` = jumlahnya `tiba`;
 *  `makluman` = waktu yang digantikan (termasuk yang sudah diganti balik, tetapi bukan waktu ganti balik itu sendiri): { awal, tiada, belum }, asing daripada peratus;
 *  `peratus` = hadir daripada rancangan SEBULAN (meningkat sehingga akhir bulan), null jika tiada giliran. */
export function prestasi(data, peranan, kini) {
  const semua = semuaSlot(data), asal = `${peranan}Asal`
  const rancang = kira(semua, s => s[asal]), berlalu = kira(semua.filter(s => sudahTiba(s, kini)), s => s[asal])
  const tukar = gantiBerkira(data, kini).filter(x => x.p === peranan && x.kira !== "belum")
  const nama = [...new Set([...giliran(timData(data), peranan), ...Object.keys(rancang), ...tukar.filter(x => !x.janji && x.jenis !== "jemaah").map(x => x.pengganti), ...tukar.filter(x => x.patut).map(x => x.asal)])]
  return nama.map(n => {
    const tidak = tukar.filter(x => x.asal === n && x.kira === "tidak").length, waktu = rancang[n] || 0, tiba = berlalu[n] || 0
    const hadir = Math.max(0, tiba - tidak) // tidak datang untuk ganti balik turut dikira, walaupun waktu itu bukan gilirannya
    const m = { awal: 0, tiada: 0, belum: 0 }; for (const x of tukar) if (x.asal === n && !x.balasan) m[makluman(x) || "belum"]++
    return { nama: n, waktu, tiba, hadir, tidak, makluman: m, menggantikan: tukar.filter(x => !x.janji && x.pengganti === n).length, peratus: waktu ? Math.round(1000 * hadir / waktu) / 10 : null }
  })
}

/** Senarai penggantian dengan kiraannya: `kira` = "hadir" (sudah diganti balik dalam bulan sama), "tidak" atau "belum" (azannya belum masuk pada `kini`),
 *  dan `urusan` (urusGanti.js). Jumlah "tidak" setiap pegawai sama dengan tiba − hadir dalam `prestasi`. Termasuk penggantian yang tidak ditepati (`janji`, lihat senaraiJanji). */
export function gantiBerkira(data, kini) {
  const janji = senaraiJanji(data), senarai = senaraiGanti(data).flatMap(x => [...janji.filter(y => y.id === `${x.id}Patut`), x]), dikira = new Map(tambahUrusan(senarai.filter(x => sudahTiba(x, kini))).map(x => [x.id, x]))
  return senarai.map(x => {
    const y = dikira.get(x.id)
    return y ? { ...y, kira: y.urusan === "selesai" ? "hadir" : "tidak" } : { ...x, urusan: x.jenis === "ganti" ? x.cara : x.jenis, kira: "belum" }
  })
}

/** Kisah penggantian pada satu hari: [{ id, p, waktu: […], asal, pengganti, patut, belum, urusan: [gantiBerkira] }]; waktu yang kisahnya sama digabungkan.
 *  `asal` = yang ketiadaannya diisi (yangDiganti), `patut` = ayatPatut, `belum` = azannya belum masuk. */
export function ceritaHari(data, tarikh, kini) {
  const urusan = gantiBerkira(data, kini), hasil = new Map(), slots = semuaSlot(data).filter(s => s.tarikh === tarikh)
  for (const [p] of PERANAN) for (const s of slots) if (diganti(s, p)) {
    const x = { p, asal: yangDiganti(s, p), pengganti: s[p], patut: ayatPatut(s, p), belum: !sudahTiba(s, kini), urusan: urusan.filter(y => y.slot === s.id && y.p === p) }
    const id = [p, x.asal, x.pengganti, x.patut, x.belum, ...x.urusan.map(y => y.urusan)].join("|")
    if (!hasil.has(id)) hasil.set(id, { id, waktu: [], ...x })
    hasil.get(id).waktu.push(s.waktu)
  }
  return [...hasil.values()]
}

/** Fungsi (slot, peranan) → pegawai sebelum tugas itu ditukar, atau "" jika tidak ditukar. */
export function asalDitukar(data) {
  if (!data.dikunci) return () => ""
  const asal = new Map(semuaSlot(jadualAsal(data)).map(s => [s.id, s]))
  return (s, p) => { const n = asal.get(s.id)?.[p]; return n && n !== s[p] ? n : "" }
}

// Jadual imam dan bilal: rancangan sebulan → dikunci sebagai Jadual Asal → penggantian direkod.
// `imamTanda` / `bilalTanda` = { oleh, pada } jika penggantinya menanda sendiri melalui pautan ("Saya ganti").
// Setiap waktu: { imam, bilal } = yang bertugas; { imamAsal, bilalAsal } = rancangan (diisi semasa dikunci).
import { tarikhPenuh } from "./tarikh.js"
import { waktuSolatMuar } from "./waktuSolat.js"
import { BULAN_MULA_RANCANGAN, TIM_ASAL, giliran, jawatanBagi, timData } from "./timPegawai.js"

export const PERANAN = [["imam", "Imam"], ["bilal", "Bilal"]]
export const NAMA_WAKTU = ["Subuh", "Zohor", "Asar", "Maghrib", "Isyak"]
/** Pengganti tanpa giliran: noja dan pengerusi. */
const pengganti = (tim, peranan) => (peranan === "imam" ? [tim.pengerusi] : [tim.noja, tim.pengerusi])
/** Warna magnet: rona yang sama dengan "Panduan Warna" jadual asal masjid, dilembutkan supaya serasi dengan tema aplikasi. Orang yang memegang dua giliran (cth. Imam 3 dan Bilal 3) mendapat warna mengikut peranannya. */
const MAGNET = { imam1: "#FFC27D", imam2: "#FFEA9E", imam3: "#8FB9F6", bilal1: "#BFE9CA", bilal2: "#D5CBFB", bilal3: "#CDEAFC", noja: "#F1F5F9", pengerusi: "#F6A096" }
export const warnaMagnet = (nama, peranan, tim = TIM_ASAL) => MAGNET[jawatanBagi(tim, nama, peranan)] || "#ffffff"
/** Label papan (nama hari, tarikh, tarikh hari ini, waktu), serta tulisan dan garisnya dalam biru laut tema. */
export const WARNA_PAPAN = { hari: "#f8efcc", tarikh: "#e2e9f3", kini: "#1e3a5f", waktu: "#f3e3ee", tinta: "#152a47", garis: "#1e3a5f" }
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

/** Jadual Asal: nama semasa dikunci, sebelum sebarang penggantian atau tukaran tugas (tukarTugas.js). */
export function jadualAsal(data) {
  const slots = semuaSlot(data).map(s => ({ ...s, imam: s.imamAsal, bilal: s.bilalAsal })), cari = new Map(slots.map(s => [s.id, s]))
  for (const t of [...(data.tukaran || [])].reverse()) for (const [ids, nama] of [[t.slotA, t.a], [t.slotB, t.b]]) for (const id of ids) if (cari.has(id)) cari.get(id)[t.peranan] = nama
  return { tim: data.tim, minggu: [{ slots }] }
}

/** Kembali kepada rancangan: semua penggantian dan tukaran dibuang. */
export function bukaRancangan(data) {
  const asal = new Map(semuaSlot(jadualAsal(data)).map(s => [s.id, s]))
  delete data.dikunci; delete data.tukaran
  for (const s of semuaSlot(data)) {
    s.imam = asal.get(s.id).imam; s.bilal = asal.get(s.id).bilal
    delete s.imamAsal; delete s.bilalAsal; delete s.imamTanda; delete s.bilalTanda
  }
}

export const diganti = (slot, peranan) => !!slot[`${peranan}Asal`] && slot[peranan] !== slot[`${peranan}Asal`]

/** Pengganti yang tiada giliran sendiri tidak boleh ganti balik, jadi saguhati digalakkan. */
export const jenisGanti = (nama, tim = TIM_ASAL) => (giliran(tim, "imam").includes(nama) || giliran(tim, "bilal").includes(nama) ? "ganti" : "saguhati")

/** Pengganti yang dipilih terus apabila pegawai asal tidak hadir; "" jika perlu dipilih sendiri.
 *  Imam: bilal waktu itu jika dia juga ada giliran imam (dia kekal bilal juga), jika tidak pengerusi. Bilal: pengerusi untuk Subuh, noja untuk waktu lain. */
export function gantiAuto(slot, peranan, tim = TIM_ASAL) {
  const asal = slot[`${peranan}Asal`]
  const nama = peranan === "imam" ? (giliran(tim, "imam").includes(slot.bilal) && asal !== slot.bilal ? slot.bilal : tim.pengerusi) : slot.waktu === "Subuh" ? tim.pengerusi : tim.noja
  return nama === asal ? "" : nama
}

/** Pilihan pengganti satu waktu, tanpa pegawai asal. */
export const pilihanGanti = (slot, peranan, tim = TIM_ASAL) => [...new Set([gantiAuto(slot, peranan, tim), ...pengganti(tim, peranan), ...giliran(tim, peranan)])].filter(n => n && n !== slot[`${peranan}Asal`])

/** Nama di bawah papan: giliran, pengganti biasa (selepas dikunci), dan nama lain yang sudah ada dalam jadual. */
export const namaPapan = (data, peranan, dikunci) => [...new Set([...giliran(timData(data), peranan), ...(dikunci ? pengganti(timData(data), peranan) : []), ...kuota(data, peranan).map(x => x.nama)])]

/** Semua nama, untuk pilihan "Nama lain". */
export const semuaPegawai = tim => [...new Set([...giliran(tim, "imam"), ...giliran(tim, "bilal"), tim.noja, tim.pengerusi])]

/** Senarai penggantian ikut tarikh dan waktu. */
export const senaraiGanti = data => semuaSlot(data).flatMap(s => PERANAN.filter(([p]) => diganti(s, p))
  .map(([p, label]) => ({ id: s.id + p, tarikh: s.tarikh, hari: s.hari, waktu: s.waktu, peranan: label, asal: s[`${p}Asal`], pengganti: s[p], jenis: jenisGanti(s[p], timData(data)), tanda: s[`${p}Tanda`] })))

/** Azan waktu itu sudah masuk? `kini` = { iso, minit }. */
export const sudahTiba = (slot, kini) => slot.tarikh < kini.iso || (slot.tarikh === kini.iso && waktuSolatMuar(kini.iso)[slot.waktu] <= kini.minit)

/** Prestasi setiap pegawai, ikut kiraan e-Jadual: waktu yang sudah diganti balik kepada penggantinya
 *  dalam bulan sama tidak dikira tidak hadir. Hanya waktu yang azannya sudah masuk pada `kini` dikira:
 *  `waktu` = rancangan sebulan, `tiba` = yang sudah tiba, `hadir` daripada `tiba`; `peratus` null jika belum ada yang tiba. */
export function prestasi(data, peranan, kini) {
  const semua = semuaSlot(data), asal = `${peranan}Asal`
  const lalu = semua.filter(s => sudahTiba(s, kini)), rancang = kira(semua, s => s[asal]), berlalu = kira(lalu, s => s[asal])
  const tukar = lalu.filter(s => diganti(s, peranan))
  const ambil = (dari, oleh) => tukar.filter(s => s[asal] === dari && s[peranan] === oleh).length
  const nama = [...new Set([...giliran(timData(data), peranan), ...Object.keys(rancang), ...tukar.map(s => s[peranan])])]
  return nama.map(n => {
    const oleh = [...new Set(tukar.filter(s => s[asal] === n).map(s => s[peranan]))]
    const hutang = oleh.reduce((j, o) => j + Math.max(0, ambil(n, o) - ambil(o, n)), 0)
    const waktu = rancang[n] || 0, tiba = berlalu[n] || 0
    return { nama: n, waktu, tiba, hadir: tiba - hutang, menggantikan: tukar.filter(s => s[peranan] === n).length, peratus: tiba ? Math.round(1000 * (tiba - hutang) / tiba) / 10 : null }
  })
}

/** Senarai penggantian dengan kiraannya: `kira` = "hadir" (sudah diganti balik dalam bulan sama), "tidak" atau "belum" (azannya belum masuk pada `kini`).
 *  Jumlah "tidak" setiap pegawai sama dengan tiba − hadir dalam `prestasi`. */
export function gantiBerkira(data, kini) {
  const senarai = senaraiGanti(data), dikira = senarai.filter(x => sudahTiba(x, kini)), guna = {}
  return senarai.map(x => {
    if (!sudahTiba(x, kini)) return { ...x, kira: "belum" }
    const kunci = `${x.peranan}|${x.asal}|${x.pengganti}`
    const balas = dikira.filter(y => y.peranan === x.peranan && y.asal === x.pengganti && y.pengganti === x.asal).length
    guna[kunci] = (guna[kunci] || 0) + 1
    return { ...x, kira: guna[kunci] <= balas ? "hadir" : "tidak" }
  })
}

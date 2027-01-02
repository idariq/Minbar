import { BULAN_MULA_LAPORAN, adaLejar, isninAhad, kiraLejar, kosSlot, slotLayak } from "./lejar.js"
import { WAKTU_SORT } from "./konstanta.js"
import { saguhatiPengerusi } from "./programBesar.js"
import { formatTarikh, hariDari, tambahHari, tarikhKeISO } from "./tarikh.js"

/**
 * Serahan wang bendahari: jumlah dikira daripada jadual (slot mula → tarikh hingga) + wang sendiri yang belum diganti.
 * Serahan boleh merentas ke bulan seterusnya: ia direkod sekali dalam bulan yang dibuka, dan lebihannya masuk ke bulan
 * seterusnya sebagai baki bawaan (segerakBakiLalu).
 * Rekodnya ialah satu terimaan biasa dalam lejar dengan medan tambahan { mula, hingga (ISO), disahkan (masa ISO),
 * liputi: { [slotId]: RM } = kos setiap kuliah yang sudah diambil kira ketika itu, supaya program yang ditambah kemudian dikesan }.
 * "Tambahan wang" (terapTambahan) tiada mula/hingga. Ia menyimpan { tambahan: jenis } serta `liputi` bagi kuliah yang harinya sudah
 * diliputi, atau khas: { [slotId]: RM } = wang yang diterima awal untuk satu kuliah, ditolak apabila harinya diserahkan kemudian.
 */

/** Slot yang boleh dimulakan dengan serahan. */
export const bolehSerahan = (slot, data) => adaLejar(data) && slotLayak(slot) && kosSlot(slot) > 0 && slot.status !== "Tangguh"

/** Adakah baki bulan sebelumnya dibawa masuk secara automatik ke bulan ini? */
export const terimaBawaan = (data, bulan) => adaLejar(data) && !data.lejar.bukaanManual && bulan > BULAN_MULA_LAPORAN

const wangKhas = (data, id) => (data?.terimaan || []).reduce((a, t) => a + (Number(t.khas?.[id]) || 0), 0)

/** Semua kuliah bersaguhati, ikut kronologi: [{ slot, iso, penuh, khas, kos }]; kos = penuh − wang khas yang sudah diterima. `hadapan` = { data, bulan } bulan seterusnya (pilihan). */
export function slotSerahan(data, bulan, hadapan) {
  if (hadapan) return [...slotSerahan(data, bulan), ...slotSerahan(hadapan.data, hadapan.bulan)]
  return (data?.minggu || []).flatMap(m => m.slots || []).filter(s => bolehSerahan(s, data))
    .map(slot => { const penuh = kosSlot(slot), khas = Math.min(penuh, wangKhas(data, slot.id)); return { slot, iso: tarikhKeISO(slot.tarikh, bulan), penuh, khas, kos: penuh - khas } }).filter(x => x.iso)
    .sort((a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9))
}

/** Slot mula cadangan (tanpa memilih slot): kuliah pertama dari hari ini yang belum diliputi serahan terdahulu.
 *  `terimaan` = serahan bulan ini serta serahan bulan lalu yang merentas ke bulan ini. */
export function mulaCadangan(terimaan, senarai, hariIni) {
  const liputi = (terimaan || []).map(t => t.hingga || "").sort().at(-1) || ""
  return senarai.find(x => x.iso >= hariIni && x.iso > liputi)?.slot.id ?? null
}

/** Tarikh hingga lalai: kuliah terakhir sebelum atau pada Ahad minggu slot mula. */
export function hinggaLalai(senarai, mulaId) {
  const i = senarai.findIndex(x => x.slot.id === mulaId)
  if (i < 0) return ""
  const { ahad } = isninAhad(senarai[i].iso)
  return senarai.slice(i).filter(x => x.iso <= ahad).at(-1).iso
}

/**
 * Kira satu serahan. Hasil: { dalam, hari: [{ iso, bil, kos }], kos, ganti, jumlah, bakiBebas, bertindih }.
 *  ganti     = wang sendiri untuk kuliah di LUAR julat (kuliah dalam julat yang sudah dibayar tidak dikira dua kali)
 *  bakiBebas = duit di tangan yang tiada kuliah menunggunya (cth. kuliah ditangguh); dimaklumkan, tidak ditolak
 *  bertindih = serahan terdahulu yang turut meliputi slot mula
 * Pilihan: `hadapan` = { data, bulan } bulan seterusnya; `lalu` = terimaan bulan sebelumnya.
 */
export function kiraSerahan(data, bulan, mulaId, hingga, { hadapan, lalu = [] } = {}) {
  const senarai = slotSerahan(data, bulan, hadapan)
  const i = senarai.findIndex(x => x.slot.id === mulaId)
  const dalam = i < 0 ? [] : senarai.slice(i).filter(x => x.iso <= hingga)
  const id = new Set(dalam.map(x => x.slot.id))
  const luar = kiraLejar({ ...data, minggu: (data.minggu || []).map(m => ({ ...m, slots: (m.slots || []).map(s => (id.has(s.id) ? { ...s, sebenar: false } : s)) })) }, bulan)
  const kos = dalam.reduce((a, x) => a + x.kos, 0)
  const menunggu = senarai.slice(0, Math.max(0, i)).filter(x => !x.slot.status).reduce((a, x) => a + x.penuh, 0)
  const disimpan = senarai.slice(Math.max(0, i)).filter(x => id.has(x.slot.id) || !x.slot.sebenar).reduce((a, x) => a + x.khas, 0) // wang khas bukan duit lebihan
  const hari = []
  for (const x of dalam) {
    if (hari.at(-1)?.iso !== x.iso) hari.push({ iso: x.iso, bil: 0, kos: 0 })
    hari.at(-1).bil++; hari.at(-1).kos += x.kos
  }
  return {
    dalam, hari, kos, ganti: luar.tuntutanAkhir, jumlah: kos + luar.tuntutanAkhir, bakiBebas: Math.max(0, luar.bakiAkhir - menunggu - disimpan),
    bertindih: i < 0 ? null : [...lalu, ...(data.terimaan || [])].find(t => t.mula && t.hingga && t.mula <= senarai[i].iso && t.hingga >= senarai[i].iso) || null,
  }
}

/**
 * Kuliah dalam hari yang sudah diliputi serahan terdahulu tetapi wangnya belum diterima (program ditambah atau saguhati dinaikkan kemudian).
 * Hasil: { item: [{ slot?, iso, kos, slots }], kos, kurang, ganti }. `kos` item = bahagian yang belum diterima; `slots` = kuliah yang
 * ditanda diliputi apabila ia diterima; item tanpa `slot` = tambahan yang tidak diketahui kuliahnya (serahan lama tanpa `liputi`).
 * `ganti` = wang sendiri selain untuk item itu. Kosong jika duit di tangan sudah mencukupi.
 */
export function belumDiterima(data, bulan, { hadapan, lalu = [] } = {}) {
  const ini = data.terimaan || [], semua = [...lalu, ...ini].filter(t => t.mula && t.hingga)
  const kosong = { item: [], kos: 0, kurang: 0, ganti: 0 }
  if (!semua.length) return kosong
  const l = kiraLejar(data, bulan), hujung = semua.map(t => t.hingga).sort().at(-1)
  const senarai = slotSerahan(data, bulan), depan = hadapan ? slotSerahan(hadapan.data, hadapan.bulan) : []
  const jumlahKos = (s, k = "penuh") => s.reduce((a, x) => a + x[k], 0)
  // Kuliah bulan hadapan belum dibayar daripada lejar bulan ini, walaupun sudah ditanda di sana
  const kurang = jumlahKos([...senarai.filter(x => !x.slot.sebenar), ...depan].filter(x => x.iso <= hujung)) + l.tuntutanAkhir - l.bakiAkhir
    + jumlahKos([...senarai.filter(x => !x.slot.sebenar), ...depan].filter(x => x.iso > hujung), "khas")
  if (kurang <= 0) return kosong

  const dalam = (x, t) => t.mula <= x.iso && x.iso <= t.hingga
  const tahu = x => Math.max(-1, ...[...lalu, ...ini].map(t => t.liputi?.[x.slot.id] ?? -1))
  const item = []
  for (const x of senarai) {
    const t = tahu(x)
    if (t >= 0 ? x.penuh > t : semua.some(s => s.liputi && dalam(x, s)) && !semua.some(s => !s.liputi && dalam(x, s))) item.push({ ...x, kos: x.penuh - Math.max(0, t), slots: [x] })
  }
  // Serahan lama tiada `liputi`: bandingkan wang yang diterima dengan kos jadual pada hari yang sama
  const lama = ini.filter(t => !t.liputi && !t.tambahan), julat = lama.filter(t => t.mula && t.hingga)
  const kumpulan = senarai.filter(x => tahu(x) < 0 && julat.some(t => dalam(x, t)) && !lalu.some(t => !t.liputi && t.mula && t.hingga && dalam(x, t)))
  const lain = ini.filter(t => t.tambahan === "lain").reduce((a, t) => a + (Number(t.jumlah) || 0), 0)
  let beza = Math.min(kurang + lain, jumlahKos(kumpulan) - lama.reduce((a, t) => a + (Number(t.jumlah) || 0) - (l.perTerima[t.id]?.ganti || 0), 0))
  const program = []
  for (const x of kumpulan) if (x.slot.programRasmi && x.penuh <= beza) { program.push(x.slot.id); item.push({ ...x, kos: x.penuh, slots: [x] }); beza -= x.penuh }
  const baki = kumpulan.filter(x => !program.includes(x.slot.id))
  if (beza > 0 && baki.length) item.push({ iso: baki[0].iso, hingga: baki.at(-1).iso, kos: beza, slots: baki })
  item.sort((a, b) => a.iso.localeCompare(b.iso))
  const kos = jumlahKos(item, "kos")
  return { item, kos, kurang, ganti: Math.max(0, Math.min(l.tuntutanAkhir, kurang - kos)) }
}

/**
 * `liputi` untuk rekod serahan baharu. `dalam` = kuliah dalam julat yang diterima; `senarai` = semua kuliah; `mula` = hari mula;
 * `item` = tambahan yang diterima sekali; `tinggal` = tambahan yang tidak dipilih; `ganti` = wang sendiri yang diganti; `sisa` = tambahan yang masih kurang.
 */
export function liputiSerahan({ dalam, senarai, mula, item = [], tinggal = [], ganti = 0, sisa = 0 }) {
  const hasil = {}, tunda = new Set(tinggal.flatMap(x => x.slots.map(s => s.slot.id)))
  // Kuliah lebih awal pada hari mula sengaja tidak dimasukkan: jangan dikesan sebagai tambahan kemudian
  const pertama = dalam[0]?.slot.id
  for (const x of senarai) { if (x.slot.id === pertama) break; if (x.iso === mula && !tunda.has(x.slot.id)) hasil[x.slot.id] = x.penuh }
  for (const x of dalam) hasil[x.slot.id] = x.penuh
  for (const x of [...item].reverse()) {
    const kurang = Math.min(sisa, x.kos); sisa -= kurang
    if (x.slot) hasil[x.slot.id] = x.slots[0].penuh - kurang
    else if (!kurang) for (const s of x.slots) hasil[s.slot.id] = s.penuh
  }
  // Wang sendiri yang diganti turut menyelesaikan tambahan yang sudah dibayar, walaupun tambahan itu tidak dipilih
  for (const x of tinggal) if (x.slot?.sebenar && !(x.slot.id in hasil)) {
    const ada = Math.min(ganti, x.kos); ganti -= ada
    if (ada) hasil[x.slot.id] = x.slots[0].penuh - x.kos + ada
  }
  return hasil
}

/** Program besar yang saguhatinya diberi terus oleh Pengerusi, yang terdekat dengan hari ini dahulu: [{ slot, iso, dekat }]. */
export function programPengerusi(data, bulan, hariIni) {
  const dari = tambahHari(hariIni, -7), hingga = tambahHari(hariIni, 7)
  return (data.minggu || []).flatMap(m => m.slots || []).filter(s => saguhatiPengerusi(s) && !s.ditangguhJadual && s.status !== "Tangguh")
    .map(slot => ({ slot, iso: tarikhKeISO(slot.tarikh, bulan) })).filter(x => x.iso).map(x => ({ ...x, dekat: x.iso >= dari && x.iso <= hingga }))
    .sort((a, b) => b.dekat - a.dekat || a.iso.localeCompare(b.iso))
}

/**
 * Terima wang tambahan dan kemas kini jadual serentak (mengubah `d` terus).
 *  slotId + patch  = ubah saguhati kuliah sedia ada (atau pertukaran Pengerusi kepada Biro)
 *  baharu          = slot program yang belum ada dalam jadual
 *  tiada kedua-dua = sebab lain: wang masuk sahaja
 * `rekod` = terimaan (id, tarikh, jumlah, nota, tambahan, disahkan?). Mengembalikan rekod yang disimpan, atau null jika kuliahnya sudah tiada.
 */
export function terapTambahan(d, bulan, { rekod, slotId, patch, baharu }, pilihan) {
  let simpan = rekod
  if (slotId || baharu) {
    const belum = belumDiterima(d, bulan, pilihan).item
    const iso = tarikhKeISO((baharu || {}).tarikh, bulan)
    if (baharu) d.minggu[Math.min(d.minggu.length - 1, Math.floor((+iso.slice(8) - 1) / 7))].slots.push(baharu)
    const slot = d.minggu.flatMap(m => m.slots).find(s => s.id === (baharu?.id || slotId))
    if (!slot) return null
    const dahulu = baharu ? 0 : kosSlot(slot)
    Object.assign(slot, patch)
    const hari = tarikhKeISO(slot.tarikh, bulan), semua = [...(pilihan?.lalu || []), ...(d.terimaan || [])]
    const diliputi = semua.some(t => t.liputi?.[slot.id] >= 0 || (t.mula && t.hingga && t.mula <= hari && hari <= t.hingga))
    const sudah = dahulu - (belum.find(x => x.slot?.id === slot.id)?.kos || 0)
    simpan = { ...rekod, ...(diliputi ? { liputi: { [slot.id]: sudah + rekod.jumlah } } : { khas: { [slot.id]: rekod.jumlah } }) }
  }
  d.terimaan = [...(d.terimaan || []).filter(t => t.id !== simpan.id), simpan].sort((a, b) => (a.tarikh || "").localeCompare(b.tarikh || ""))
  return simpan
}

/** "Sabtu, 2 Jan" */
export const hariTarikh = iso => `${hariDari(iso)}, ${formatTarikh(iso)}`

/** Jumlah yang ditaip sendiri cukup hingga kuliah mana (selepas menolak ganti)? null = tidak cukup untuk satu kuliah pun. */
export function cukupHingga(senarai, mulaId, wang) {
  const i = senarai.findIndex(x => x.slot.id === mulaId)
  let akhir = null
  for (const x of i < 0 ? [] : senarai.slice(i)) {
    if ((wang -= x.kos) < 0) break
    akhir = x
  }
  return akhir
}

/** Masa pengesahan → "6 Jan, 9.40 pagi" (waktu Malaysia). */
export function masaSah(isoMasa, format = formatTarikh) {
  const d = new Date(isoMasa || "")
  if (isNaN(d)) return ""
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map(x => [x.type, x.value]))
  const j = Number(p.hour)
  return `${format(`${p.year}-${p.month}-${p.day}`)}, ${j % 12 || 12}.${p.minute} ${j < 12 ? "pagi" : j < 14 ? "tengah hari" : j < 19 ? "petang" : "malam"}`
}

/** Teks ringkas untuk senarai dan laporan; "" jika belum disahkan. */
export const teksSah = t => (t?.disahkan ? `Disahkan bendahari ${masaSah(t.disahkan)}` : "")

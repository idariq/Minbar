import { tarikhKeISO } from "./tarikh.js"
import { pecahBaki } from "./agihan.js"

/**
 * Lejar tunai — pengganti model "agihan" berjujukan untuk bulan baharu.
 *  - Bendahari beri wang bila-bila (data.terimaan: [{ id, tarikh(ISO), jumlah, nota }]).
 *  - Slot Hadir/Ganti membayar kadar+sarapan pada tarikh slot (mengikut kronologi).
 *  - Baki tunai tidak boleh negatif: bahagian yang tak cukup = "bayar dahulu" (wang sendiri) → TUNTUTAN.
 *  - Terimaan seterusnya melunaskan tuntutan DAHULU ("ganti"); bakinya masuk baki tunai.
 *  - Tangguh = tidak dibayar, wang kekal dalam baki (dipakai slot seterusnya secara semula jadi).
 *  - data.lejar = { versi, bukaan } — bukaan positif = wang di tangan dibawa, negatif = tuntutan dibawa.
 *    Kewujudan data.lejar menandakan bulan guna lejar (bulan lama tiada → enjin agihan lama).
 */

export const adaLejar = d => !!d?.lejar

export const lejarBaharu = (bukaan = 0) => ({ versi: 1, bukaan: Math.round(Number(bukaan) || 0) })

const kosSlot = s => (Number(s.kadar) || 0) + (Number(s.sarapan) || 0)
const slotLayak = s => !s.muslimat && !s.ditangguhJadual

export function terimaanKosong(tarikh) {
  return { id: crypto.randomUUID(), tarikh: tarikh || "", jumlah: 0, nota: "" }
}

/** Kira lejar penuh bulan. Hasil: baki/tuntutan akhir + butiran per slot & per terimaan. */
export function kiraLejar(data, bulanYYYYMM) {
  const bukaan = Number(data?.lejar?.bukaan) || 0
  let baki = Math.max(0, bukaan)
  let tuntutan = Math.max(0, -bukaan)
  const acara = []
  let urut = 0
  for (const m of data?.minggu || []) for (const s of m.slots || []) {
    urut++
    if (slotLayak(s) && s.sebenar && kosSlot(s) > 0) acara.push({ jenis: "bayar", iso: tarikhKeISO(s.tarikh, bulanYYYYMM) || "9999", urut, slot: s })
  }
  for (const t of data?.terimaan || []) acara.push({ jenis: "terima", iso: t.tarikh || "0000", urut: -1, t })
  // Tarikh sama: terimaan dahulu (wang diterima sebelum slot hari itu dibayar), kemudian ikut susunan slot
  acara.sort((a, b) => a.iso.localeCompare(b.iso) || (a.jenis === b.jenis ? a.urut - b.urut : a.jenis === "terima" ? -1 : 1))

  const perSlot = {}, perTerima = {}
  let totalTerima = 0, totalDibayar = 0, totalDahulu = 0, totalGanti = 0
  for (const a of acara) {
    if (a.jenis === "terima") {
      const jumlah = Math.max(0, Number(a.t.jumlah) || 0)
      const ganti = Math.min(tuntutan, jumlah)
      tuntutan -= ganti
      baki += jumlah - ganti
      totalTerima += jumlah; totalGanti += ganti
      perTerima[a.t.id] = { ganti, masuk: jumlah - ganti, bakiSelepas: baki, tuntutanSelepas: tuntutan }
    } else {
      const kos = kosSlot(a.slot)
      const tunai = Math.min(baki, kos)
      baki -= tunai
      const dahulu = kos - tunai
      tuntutan += dahulu
      totalDibayar += kos; totalDahulu += dahulu
      perSlot[a.slot.id] = { kos, tunai, dahulu, bakiSelepas: baki, tuntutanSelepas: tuntutan }
    }
  }
  return { bukaan, bakiAkhir: baki, tuntutanAkhir: tuntutan, bersih: baki - tuntutan, totalTerima, totalDibayar, totalDahulu, totalGanti, perSlot, perTerima }
}

/** Nilai serasi dengan kad ringkasan/PDF lama: agihan = terimaan, baki lalu = bukaan, baki = bersih. */
export function ringkasSerasi(data, bulanYYYYMM) {
  const l = kiraLejar(data, bulanYYYYMM)
  return { bakiLaluTotal: l.bukaan, totalAgihan: l.totalTerima, totalDibayar: l.totalDibayar, baki: l.bersih, lejar: l }
}

/** Baki (RM, boleh negatif) yang dibawa ke bulan hadapan daripada data satu bulan — untuk "bukaan" bulan baharu. */
export function bakiBawaHadapan(dataLepas, bulanLepas, kiraBakiLama) {
  if (!dataLepas) return 0
  if (adaLejar(dataLepas)) return kiraLejar(dataLepas, bulanLepas).bersih
  // Bulan lama (enjin agihan): guna anjakan lama ditukar kepada ringgit mengikut kadar bulan itu
  const c = kiraBakiLama ? kiraBakiLama(dataLepas, bulanLepas) : null
  if (!c) return 0
  const bl = dataLepas.bakiLalu || {}
  return pecahBaki({ subuhSet: c.subuhSet, selainSubuhSet: c.selainSubuhSet, kadarSubuh: bl.kadarSubuh, kadarSelain: bl.kadarSelain }).total
}

// ── Tarikh (minggu Isnin–Ahad) ────────────────────────────────────────────────
const isoDariTarikh = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const tambahHari = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return isoDariTarikh(d) }
/** Isnin dan Ahad bagi minggu yang mengandungi tarikh ISO itu. */
export function isninAhad(iso) {
  const d = new Date(iso + "T00:00:00")
  const dow = (d.getDay() + 6) % 7 // Isnin=0
  const isnin = tambahHari(iso, -dow)
  return { isnin, ahad: tambahHari(isnin, 6) }
}

/** Jumlah kos jadual (semua slot berbayar, kecuali HELWA/ditangguhkan) dalam julat ISO [dari, hingga]. */
export function kosJadual(data, bulanYYYYMM, dari, hingga) {
  let jumlah = 0, bil = 0
  for (const m of data?.minggu || []) for (const s of m.slots || []) {
    if (!slotLayak(s)) continue
    const iso = tarikhKeISO(s.tarikh, bulanYYYYMM)
    if (!iso || iso < dari || iso > hingga) continue
    const k = kosSlot(s)
    if (k > 0) { jumlah += k; bil++ }
  }
  return { jumlah, bil }
}

/** Cadangan jumlah terimaan: kos jadual minggu (Isnin–Ahad) bagi tarikh terimaan, dan minggu seterusnya. */
export function cadanganTerimaan(data, bulanYYYYMM, tarikhIso) {
  if (!tarikhIso) return []
  const a = isninAhad(tarikhIso)
  const b = isninAhad(tambahHari(a.ahad, 1))
  return [a, b].map((m, i) => ({ ...m, ...kosJadual(data, bulanYYYYMM, m.isnin, m.ahad), label: i === 0 ? "Minggu ini" : "Minggu depan" })).filter(x => x.jumlah > 0)
}

/**
 * Ramalan: dengan baki tunai semasa, slot belum dilapor (minggu semasa, Isnin → akhir bulan) boleh ditampung sehingga mana?
 * Hasil: { cukupSehingga: slot|null, semua: bool, perluSehinggaAhad: RM, ahad: ISO }
 */
export function ramalLejar(data, bulanYYYYMM, hariIniISO) {
  const l = kiraLejar(data, bulanYYYYMM)
  const { isnin, ahad } = isninAhad(hariIniISO)
  const belum = []
  for (const m of data?.minggu || []) for (const s of m.slots || []) {
    if (!slotLayak(s) || s.status || kosSlot(s) <= 0) continue
    const iso = tarikhKeISO(s.tarikh, bulanYYYYMM)
    if (iso && iso >= isnin) belum.push({ s, iso })
  }
  belum.sort((a, b) => a.iso.localeCompare(b.iso))
  let baki = l.bakiAkhir, cukupSehingga = null, semua = true
  for (const x of belum) {
    const k = kosSlot(x.s)
    if (k > baki) { semua = false; break }
    baki -= k; cukupSehingga = x.s
  }
  // Perlu berapa lagi untuk cukup sehingga Ahad minggu ini (termasuk melunaskan tuntutan sedia ada)
  const kosSehinggaAhad = belum.filter(x => x.iso <= ahad).reduce((a, x) => a + kosSlot(x.s), 0)
  const perluSehinggaAhad = Math.max(0, kosSehinggaAhad + l.tuntutanAkhir - l.bakiAkhir)
  return { cukupSehingga, semua, ada: belum.length > 0, perluSehinggaAhad, ahad, bil: belum.length }
}

/** Tukar data bulan baharu kepada mod lejar: tiada agihan jujukan, baki bawaan dalam ringgit, terimaan kosong. */
export function terapkanLejar(data, w) {
  if (!data) return data
  return { ...data, agihan: [], terimaan: [], bakiLalu: { ...(data.bakiLalu || {}), subuhSet: 0, selainSubuhSet: 0, catatan: "" }, lejar: lejarBaharu(w?.bukaan) }
}

/**
 * Tukar bulan SEDIA ADA (enjin agihan lama) kepada lejar tunai.
 *  - Setiap agihan → satu terimaan pada tarikh slot permulaannya (atau 1hb bulan jika tiada); jumlah sama.
 *  - Baki anjakan bulan lalu (RM) → bukaan lejar.
 *  - Tanda anjakan slot dibuang (dalam lejar, wang tangguh kekal dalam baki secara semula jadi).
 *  - Salinan agihan/bakiLalu asal disimpan di data.sebelumLejar untuk rujukan/pemulihan.
 */
export function tukarKeLejar(data, bulanYYYYMM, slotPermulaan = []) {
  if (!data || adaLejar(data)) return data
  const bukaan = pecahBaki(data.bakiLalu).total
  const terimaan = (data.agihan || []).map((a, i) => {
    const sp = slotPermulaan[i]
    return { id: a.id || crypto.randomUUID(), tarikh: (sp && tarikhKeISO(sp.tarikh, bulanYYYYMM)) || `${bulanYYYYMM}-01`, jumlah: Math.max(0, Number(a.jumlah) || 0), nota: a.label || a.nota || "" }
  }).filter(t => t.jumlah > 0)
  return {
    ...data,
    sebelumLejar: { agihan: data.agihan || [], bakiLalu: data.bakiLalu || {} },
    agihan: [], terimaan,
    bakiLalu: { ...(data.bakiLalu || {}), subuhSet: 0, selainSubuhSet: 0, catatan: "" },
    lejar: lejarBaharu(bukaan),
    minggu: (data.minggu || []).map(m => ({ ...m, slots: (m.slots || []).map(sl => ({ ...sl, anjakanKe: "", anjakanDari: "", dariGanjak: false })) })),
  }
}

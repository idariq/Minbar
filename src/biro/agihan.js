import { tarikhKeISO } from "./tarikh.js"

// Kira slot permulaan tiap agihan + set slot "covered" (peruntukan asli sahaja,
// TIDAK termasuk anjakan extension — slot anjakan funded dari saguhati yang dipindah, bukan agihan terus)
// Nota: eligibleFlat mesti sudah TIDAK termasuk slot Tangguh + "Tiada Pengganti" (caller kena tapis
// dahulu) — slot itu tak pernah dibayar, jadi tak patut makan bajet langsung. Baki yang tak habis
// dibelanjakan satu agihan terus bawa (cumulative) ke agihan seterusnya dalam bulan yang sama; hanya
// baki selepas agihan TERAKHIR yang jadi "Lebihan" sebenar (dibawa ke bulan depan) — rujuk sisaSelepas.
export function hitungAgihanInfo(agihanArr, eligibleFlat, bakiLaluTotal) {
  const permulaan = [], covered = new Set(), kumIsi = [], sisaSelepas = []
  if (!agihanArr.length || !eligibleFlat.length) return { permulaan: agihanArr.map(() => null), covered, kumIsi: agihanArr.map(() => 0), sisaSelepas: agihanArr.map(() => 0) }
  let cursor = 0, carry = bakiLaluTotal
  for (let i = 0; i < agihanArr.length; i++) {
    const budgetMasuk = carry
    const budget = (agihanArr[i].jumlah || 0) + carry
    let kum = 0, lastCovered = cursor - 1
    for (let j = cursor; j < eligibleFlat.length; j++) {
      const cost = (eligibleFlat[j].kadar || 0) + (eligibleFlat[j].sarapan || 0)
      if (kum + cost <= budget) {
        kum += cost; lastCovered = j
        covered.add(eligibleFlat[j].id)
      } else break
    }
    // permulaan = slot pertama yang dibayar oleh wang agihan INI sendiri (bukan baki/carry
    // yang dibawa masuk dari agihan sebelum ini — carry tu menanggung slot-slot awal dahulu)
    if (budgetMasuk > 0) {
      let kumCarry = 0, firstOwnSlot = null
      for (let j = cursor; j <= lastCovered; j++) {
        const cost = (eligibleFlat[j].kadar || 0) + (eligibleFlat[j].sarapan || 0)
        if (kumCarry + cost > budgetMasuk) { firstOwnSlot = eligibleFlat[j]; break }
        kumCarry += cost
      }
      permulaan.push(firstOwnSlot ?? (lastCovered >= cursor ? eligibleFlat[cursor] : null))
    } else {
      permulaan.push(cursor < eligibleFlat.length ? eligibleFlat[cursor] : null)
    }
    kumIsi.push(kum)   // jumlah kos slot yang benar-benar diisi oleh agihan ini (untuk kira lebihan)
    carry = budget - kum
    sisaSelepas.push(carry)
    cursor = lastCovered + 1
  }
  return { permulaan, covered, kumIsi, sisaSelepas }
}

// Pecahkan baki bulan lalu kepada 2 komponen berasingan:
//  - selainTotal: baki "Selain Subuh" (RM100/slot) — extend bajet agihan 1 secara berurutan
//  - subuhSlot/subuhTotal: baki "Subuh" (RM150/slot) — earmark untuk slot Subuh terawal, bebas dari agihan
// Sokong format lama (saguhati = selain subuh, sarapan = subuh) dan baru (selainSubuhSet/subuhSet).
export const KADAR_BAKI_SUBUH = 150
export const KADAR_BAKI_SELAIN = 100
export function pecahBaki(bl) {
  bl = bl || {}
  const guna = (bl.subuhSet != null || bl.selainSubuhSet != null)
  const subuhSlot = guna ? (bl.subuhSet || 0) : ((bl.sarapan || 0) > 0 ? 1 : 0)
  // Kadar per slot boleh diubah per bulan (bakiLalu.kadarSubuh/kadarSelain); lalai RM150 / RM100.
  const kadarSubuh = Number(bl.kadarSubuh) > 0 ? Number(bl.kadarSubuh) : KADAR_BAKI_SUBUH
  const kadarSelain = Number(bl.kadarSelain) > 0 ? Number(bl.kadarSelain) : KADAR_BAKI_SELAIN
  const selainTotal = guna ? (bl.selainSubuhSet || 0) * kadarSelain : (bl.saguhati || 0)
  const subuhTotal = guna ? (bl.subuhSet || 0) * kadarSubuh : (bl.sarapan || 0)
  return { subuhSlot, selainTotal, subuhTotal, kadarSubuh, kadarSelain, total: selainTotal + subuhTotal }
}

// Kira baki yang patut dibawa ke bulan BERIKUTNYA daripada data satu bulan.
// HANYA dua sumber yang menjadi baki (BUKAN slot yang sekadar "belum hadir"):
//   (A) Tangguh "Tiada Pengganti" yang COVERED tetapi tiada slot pengganti dalam bulan
//         - Subuh tangguh tanpa Subuh kemudian       → komponen Subuh (RM150/slot)
//         - Bukan-Subuh tangguh tanpa slot kemudian  → komponen Selain Subuh
//   (B) Lebihan agihan (over-allocation): bajet agihan melebihi kos slot yang diisi → Selain Subuh
// Slot belum hadir (status kosong) DIKIRA sebagai "diisi/dirizab" oleh agihan bulan ini,
// jadi ia TIDAK menjadi baki — ia akan dibayar bulan ini bila berlangsung.
export function kiraBakiHadapan(d, bulanYYYYMM) {
  if (!d) return null
  const pb = pecahBaki(d.bakiLalu)
  const iso = s => tarikhKeISO(s.tarikh, bulanYYYYMM) || "z"
  const eligibleSorted = (d.minggu || [])
    .flatMap(m => m.slots)
    .filter(s => !s.muslimat && !s.ditangguhJadual && (s.kadar || 0) > 0)
    .sort((a, b) => iso(a).localeCompare(iso(b)))
  // Earmark Subuh terawal (baki bulan lalu) — dikecualikan dari jujukan agihan
  const earmarkSubuh = new Set(eligibleSorted.filter(s => s.waktu === "Subuh").slice(0, pb.subuhSlot).map(s => s.id))
  const eligibleForSeq = eligibleSorted.filter(s => !earmarkSubuh.has(s.id))
  const { covered, kumIsi } = hitungAgihanInfo(d.agihan || [], eligibleForSeq, pb.selainTotal)

  // (B) Lebihan agihan (over-allocation)
  let surplusTotal = 0
  ;(d.agihan || []).forEach((a, i) => {
    const budget = (a.jumlah || 0) + (i === 0 ? pb.selainTotal : 0)
    surplusTotal += Math.max(0, budget - (kumIsi[i] || 0))
  })

  // (A) Tangguh "Tiada Pengganti" yang COVERED & tiada pengganti kemudian (per waktu)
  const isTangguh = s => s.status === "Tangguh" && s.ganti === "Tiada Pengganti"
  const coveredSorted = eligibleForSeq.filter(s => covered.has(s.id))
  const kiraTangguhTakBerganti = (arr) => {
    const pakai = new Set()
    let n = 0, rm = 0
    for (let i = 0; i < arr.length; i++) {
      if (!isTangguh(arr[i])) continue
      let jumpa = false
      for (let j = i + 1; j < arr.length; j++) {
        if (pakai.has(arr[j].id) || isTangguh(arr[j])) continue   // pengganti mesti slot yang boleh berlangsung
        pakai.add(arr[j].id); jumpa = true; break
      }
      if (!jumpa) { n++; rm += (arr[i].kadar || 0) + (arr[i].sarapan || 0) }
    }
    return { n, rm }
  }
  const subuhTangguh = kiraTangguhTakBerganti(coveredSorted.filter(s => s.waktu === "Subuh"))
  const lainTangguh  = kiraTangguhTakBerganti(coveredSorted.filter(s => s.waktu !== "Subuh"))

  const subuhSet = subuhTangguh.n
  const selainSubuhSet = Math.max(0, Math.round((surplusTotal + lainTangguh.rm) / 100))
  return { subuhSet, selainSubuhSet }
}

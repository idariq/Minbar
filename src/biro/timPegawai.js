// Siapa memegang setiap jawatan. Nama asal di sini; pertukaran disimpan dalam `tetapan.pertukaran_pegawai`
// sebagai [{ jawatan, nama, mula: "YYYY-MM" }]. Setiap bulan membawa salinannya sendiri (`data.tim`), jadi bulan yang
// sudah dikunci kekal dengan nama, warna dan kiraan pada masa itu. Baris `ejaan: true` (mula 2026-12) = nama magnet orang yang sama
// ditukar dalam Pegawai dan AJK (SQL tukar_nama_magnet), bukan pertukaran orang.

export const JAWATAN = [["imam1", "Imam 1"], ["imam2", "Imam 2"], ["imam3", "Imam 3"], ["bilal1", "Bilal 1"], ["bilal2", "Bilal 2"], ["bilal3", "Bilal 3"], ["noja", "Noja"], ["pengerusi", "Pengerusi"]]
const LABEL = Object.fromEntries(JAWATAN)
const NAMA_JAWATAN = JAWATAN.map(([k]) => k)
export const labelJawatan = k => LABEL[k]
export const TIM_ASAL = { imam1: "Firdaus", imam2: "Haziq", imam3: "Hazim", bilal1: "Yusof", bilal2: "Tussin", bilal3: "Hazim", noja: "Adris", pengerusi: "Asri" }
export const BULAN_MULA_RANCANGAN = "2027-01"

/** Pemegang jawatan bagi satu bulan, selepas semua pertukaran yang sudah bermula. */
export function timBulan(pertukaran, bulan) {
  const tim = { ...TIM_ASAL }
  for (const x of [...(pertukaran || [])].sort((a, b) => a.mula.localeCompare(b.mula))) if (x.mula <= bulan && LABEL[x.jawatan]) tim[x.jawatan] = x.nama
  return tim
}

const bulanSebelum = b => { const [t, m] = b.split("-").map(Number); return m === 1 ? `${t - 1}-12` : `${t}-${String(m - 1).padStart(2, "0")}` }

/** Seorang satu baris: pemegang jawatan bulan `kini` dan yang akan mula bertugas, mengikut susunan jawatan.
 *  [{ nama, kunci: [jawatan], tim, mula, hingga }]; `mula` = belum mula, `hingga` = bulan terakhir sebelum diganti ("" jika tidak berkenaan). */
export function senaraiPegawai(pertukaran, kini) {
  const bulan = [kini, ...new Set((pertukaran || []).map(x => x.mula).filter(m => m > kini).sort())]
  const orang = new Map()
  bulan.forEach((b, i) => {
    const tim = timBulan(pertukaran, b)
    for (const k of NAMA_JAWATAN) {
      const o = orang.get(tim[k])
      if (o) o.akhir = i
      else orang.set(tim[k], { nama: tim[k], kunci: NAMA_JAWATAN.filter(j => tim[j] === tim[k]), tim, mula: i ? b : "", akhir: i })
    }
  })
  return [...orang.values()].map(({ akhir, ...o }) => ({ ...o, hingga: bulan[akhir + 1] ? bulanSebelum(bulan[akhir + 1]) : "" }))
    .sort((a, b) => NAMA_JAWATAN.indexOf(a.kunci[0]) - NAMA_JAWATAN.indexOf(b.kunci[0]))
}

export const timData = data => data?.tim || TIM_ASAL

/** Tiga nama yang bergiliran bagi satu peranan. Seorang boleh memegang giliran imam dan bilal. */
export const giliran = (tim, peranan) => [1, 2, 3].map(n => tim[peranan + n])

/** Jawatan seseorang dalam peranan itu; jika tiada, jawatannya yang lain. undefined = tiada jawatan. */
export function jawatanBagi(tim, nama, peranan) {
  const milik = nama ? JAWATAN.map(([k]) => k).filter(k => tim[k] === nama) : []
  return milik.find(k => k.startsWith(peranan || "bilal")) || milik[0]
}

/** Tukar tim sebulan rancangan (mengubah `data` terus): nama pemegang lama dalam jadual diganti dengan pemegang baharu.
 *  Jadual yang sudah dikunci tidak disentuh. Pulangkan true jika ada perubahan. */
export function sesuaikanTim(data, tim) {
  const lama = timData(data)
  if (data.dikunci || (data.tim && NAMA_JAWATAN.every(k => lama[k] === tim[k]))) return false
  for (const p of ["imam", "bilal"]) {
    // Pengganti (noja, pengerusi) hanya ditukar jika nama itu tidak memegang giliran peranan ini
    const kunci = [...["noja", "pengerusi"], ...[1, 2, 3].map(n => p + n)]
    const tukar = new Map(kunci.map(k => [lama[k], tim[k]]))
    for (const m of data.minggu || []) for (const s of m.slots || []) if (tukar.has(s[p])) s[p] = tukar.get(s[p])
  }
  data.tim = { ...tim }
  return true
}

/** "" jika pertukaran boleh disimpan, atau sebabnya. `serentak` = jawatan yang ditukar bersama kepada nama yang sama. */
export function ralatTukar(pertukaran, { serentak, nama, mula }) {
  if (!nama) return "Masukkan nama baharu."
  if (!/^\d{4}-\d{2}$/.test(mula || "") || mula < BULAN_MULA_RANCANGAN) return "Bulan paling awal ialah Januari 2027."
  const tim = timBulan(pertukaran, mula), sama = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()
  if (serentak.every(k => sama(tim[k], nama))) return `${nama} sudah memegang jawatan ini.`
  // Seorang boleh jadi imam dan bilal (dua giliran), tetapi tidak dua giliran dalam peranan yang sama
  const kelas = k => k.replace(/\d$/, "")
  const boleh = (a, b) => [kelas(a), kelas(b)].sort().join() === "bilal,imam"
  const lain = NAMA_JAWATAN.find(k => !serentak.includes(k) && sama(tim[k], nama) && !serentak.every(s => boleh(s, k)))
  return lain ? `${nama} sudah menjadi ${LABEL[lain]}.` : ""
}

/** Simpan pertukaran ke dalam senarai; pertukaran jawatan yang sama pada bulan yang sama diganti. */
export const tambahTukar = (pertukaran, { serentak, nama, mula }) => [
  ...(pertukaran || []).filter(x => !(x.mula === mula && serentak.includes(x.jawatan))),
  ...serentak.map(jawatan => ({ jawatan, nama, mula })),
]

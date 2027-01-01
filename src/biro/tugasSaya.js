// Jadual dari sudut pandang seorang pegawai: waktu dia bertugas (termasuk menggantikan) dan waktunya yang diganti orang lain.
import { PERANAN, diganti, semuaSlot, yangDiganti } from "./pegawai.js"
import { JAWATAN, labelJawatan, timData } from "./timPegawai.js"

const LAWAN = { imam: "bilal", bilal: "imam" }
const LABEL = Object.fromEntries(PERANAN)

/** Tugas seorang dalam satu waktu: [{ peranan, jenis: "tugas" | "ganti" | "diganti", lain }]. `lain` = nama yang diganti / penggantinya. */
export function tugasWaktu(slot, nama) {
  return PERANAN.flatMap(([p]) => {
    const asal = slot[`${p}Asal`], ganti = diganti(slot, p)
    if (slot[p] === nama) return [{ peranan: p, jenis: ganti ? "ganti" : "tugas", lain: ganti ? yangDiganti(slot, p) : "" }]
    return ganti && asal === nama ? [{ peranan: p, jenis: "diganti", lain: slot[p] }] : []
  })
}

/** Semua baris tugas sebulan, ikut tarikh dan waktu. `rakan` = pegawai yang bertugas bersama, "" jika diri sendiri. */
export const tugasSebulan = (data, nama) => semuaSlot(data).flatMap(s => tugasWaktu(s, nama).map(t => ({
  ...t, id: s.id + t.peranan, tarikh: s.tarikh, hari: s.hari, waktu: s.waktu, rakan: s[LAWAN[t.peranan]] === nama ? "" : s[LAWAN[t.peranan]] || "",
})))

export const ayatTugas = t => t.jenis === "diganti" ? `Diganti ${LABEL[t.peranan]} ${t.lain}` : t.jenis === "ganti" ? `Ganti ${LABEL[t.peranan]} ${t.lain}` : LABEL[t.peranan]
export const ayatRakan = t => t.jenis === "diganti" ? `Anda tidak bertugas sebagai ${t.peranan}` : t.rakan ? `Bersama ${LABEL[LAWAN[t.peranan]]} ${t.rakan}` : ""

/** ["Subuh", "Zohor"] → "Subuh dan Zohor (2 waktu)"; sehari penuh → "Subuh hingga Isyak (5 waktu)"; satu waktu → "Maghrib". */
export const ayatWaktu = waktu => waktu.length === 1 ? waktu[0] : `${waktu.length === 5 ? "Subuh hingga Isyak" : `${waktu.slice(0, -1).join(", ")} dan ${waktu[waktu.length - 1]}`} (${waktu.length} waktu)`

/** Tugas sehari dalam ayat pendek, cth. ["Imam, 4 waktu", "Ganti Bilal Yusof, 1 waktu"]; tanpa waktu yang diganti orang lain. */
export function ringkasTugas(kumpulan) {
  const kira = new Map()
  for (const k of kumpulan) if (k.jenis !== "diganti") kira.set(ayatTugas(k), (kira.get(ayatTugas(k)) || 0) + k.waktu.length)
  return [...kira].map(([ayat, n]) => `${ayat}, ${n} waktu`)
}

/** Kumpul mengikut hari; dalam sehari, waktu yang tugas dan rakannya sama digabungkan. */
export function ikutHari(baris) {
  const hari = new Map()
  for (const t of baris) {
    if (!hari.has(t.tarikh)) hari.set(t.tarikh, { tarikh: t.tarikh, hari: t.hari, kumpulan: [] })
    const h = hari.get(t.tarikh), kunci = [t.peranan, t.jenis, t.lain, t.rakan].join("|"), ada = h.kumpulan.find(k => k.kunci === kunci)
    if (ada) ada.waktu.push(t.waktu)
    else h.kumpulan.push({ ...t, kunci, waktu: [t.waktu] })
  }
  return [...hari.values()]
}

/** Paparan yang dibenarkan bagi pautan peribadi: pengerusi melihat semuanya, pegawai lain jadual imam dan bilal sahaja. */
export const skopPegawai = jawatan => (jawatan.includes("Pengerusi") ? ["jadual", "pegawai", "bendahari"] : ["pegawai"])

/** Pautan bendahari yang aktif: laporan kewangan sahaja, tidak terikat pada giliran imam dan bilal. */
export const pautanBendahari = a => a.aktif && !a.pegawai && a.skop.length === 1 && a.skop[0] === "bendahari"

/** Jawatan seseorang, cth. ["Imam 3", "Bilal 3"]. */
export const jawatanOrang = (tim, nama) => JAWATAN.filter(([k]) => tim[k] === nama).map(([k]) => labelJawatan(k))

/** Peranan yang patut dipaparkan dalam rekod: gilirannya, dan apa-apa peranan yang pernah dipegang bulan itu. */
export function perananOrang(data, nama) {
  const tim = timData(data), baris = tugasSebulan(data, nama)
  return PERANAN.filter(([p]) => [1, 2, 3].some(n => tim[p + n] === nama) || baris.some(t => t.peranan === p))
}

/** Mesej WhatsApp bagi sebarang pautan portal, dengan nada notis sistem (bukan kata-kata penghantar). `isi` = perenggan sebelum pautan. */
export const notisPautan = ({ sapaan, isi, url, cara, pin }) => [
  "*Minbar | Masjid Parit Setongkat*",
  `Assalamualaikum ${sapaan}. ${isi}`,
  url,
  cara,
  pin && "Pautan ini memerlukan PIN, yang akan dihantar berasingan.",
  "_Mesej ini dijana oleh sistem Minbar. Pautan ini untuk penerima sahaja dan tidak boleh dikongsi._",
].filter(Boolean).join("\n\n")

/** Sapaan jika nama sebenar belum diisi: jawatan diikuti nama magnet, cth. "Imam Firdaus". */
export function sapaanAsal(nama, jawatan) {
  if (jawatan.includes("Bendahari")) return nama
  if (jawatan.includes("Pengerusi")) return `Tuan ${nama}`
  const giliran = PERANAN.find(([, l]) => jawatan.some(j => j.startsWith(l)))
  return `${giliran ? giliran[1] : "Noja"} ${nama}`
}

/** Nama dan jawatan untuk satu baris dalam kepala pautan; jawatan digugurkan jika namanya panjang. */
export const barisNama = (nama, jawatan) => { const penuh = [nama, ...jawatan].join(" · "); return penuh.length <= 30 ? penuh : nama }

/** Notis pautan peribadi mengikut jawatan penerima (cth. ["Imam 3", "Bilal 3"], ["Noja"] atau ["Bendahari"]). `nama` = nama magnet; `sebenar` = nama sebenar dengan sapaan, jika ada. */
export function mesejPautan({ nama, sebenar, jawatan, url, pin }) {
  const sapaan = sebenar || sapaanAsal(nama, jawatan)
  if (jawatan.includes("Bendahari")) return notisPautan({ sapaan, isi: "Laporan kewangan Biro Pendidikan dan Dakwah boleh dilihat melalui pautan ini:", url, pin })
  const tugas = PERANAN.filter(([, l]) => jawatan.some(j => j.startsWith(l))), sebagai = tugas.map(([p]) => p)
  const [isi, ganti] = jawatan.includes("Pengerusi")
    ? ["Jadual kuliah, jadual imam dan bilal serta laporan kewangan boleh dilihat melalui pautan ini:", "imam atau bilal"]
    : tugas.length
      ? [`Jadual tugas anda sebagai ${sebagai.join(" dan ")} boleh dilihat melalui pautan ini:`, "imam atau bilal lain"]
      : ["Jadual imam dan bilal boleh dilihat melalui pautan ini:", "bilal"]
  return notisPautan({ sapaan, isi, url, pin, cara: `Apabila menggantikan ${ganti}, buka pautan ini${tugas.length ? `, tekan hari itu dalam tab Jadual, kemudian tekan nama yang digantikan` : ` dan tekan "Saya ganti" dalam tab ${jawatan.includes("Pengerusi") ? "Pegawai" : "Jadual"}`}.${jawatan.some(j => j === "Imam 1" || j === "Bilal 1") ? ` Jadual ${sebagai.join(" dan ")} bulan baharu juga diisi melalui pautan ini.` : ""}` })
}

// Log perubahan jadual imam dan bilal (jadual pegawai_log, ditulis oleh pangkalan data sendiri: 00000032). Biro sahaja, baca sahaja.
import { supabase } from "../supabase.js"
import { masaSah } from "./serahan.js"
import { hariDari, tambahHari, tarikhPenuh } from "./tarikh.js"
import { sebutWaktu } from "./tidakDapat.js"
import { labelDariBulan } from "./kosong.js"

const KUNCI = "minbar_log_dilihat" // id terakhir yang sudah dilihat pada peranti ini
const LAJUR = "id,bulan,oleh,biro,jenis,butiran,pada"
export const HAD_LOG = 200

const CARA = { tiba: "tidak dimaklumkan awal", awal: "dimaklumkan awal, belum diputuskan", balik: "dimaklumkan awal, akan ganti balik", bayar: "dimaklumkan awal, dibayar" }
const pada = (tarikh, waktu) => `${hariDari(tarikh)}, ${tarikhPenuh(tarikh)}: ${sebutWaktu(waktu)}`

/** Satu baris log → { tajuk, baris: [butiran] }. */
export function ayatLog({ oleh, jenis, butiran: b = {}, bulan }) {
  const jadual = `jadual ${labelDariBulan(bulan)}`, orang = b.jemaah && b.pengganti !== "Jemaah" ? `${b.pengganti} (jemaah)` : b.pengganti === "Jemaah" ? "jemaah" : b.pengganti
  const sebagai = `menggantikan ${b.asal} sebagai ${b.peranan}`, dua = oleh === b.a ? `dengan ${b.b}` : oleh === b.b ? `dengan ${b.a}` : `antara ${b.a} dan ${b.b}`, sendiri = oleh === b.pengganti
  const waktu = b.tarikh ? [pada(b.tarikh, b.waktu)] : []
  switch (jenis) {
    case "tukar": return { tajuk: `${oleh} merekodkan tukar tugas ${b.peranan} ${dua}`, baris: (b.bahagian || []).map(x => `${pada(x.tarikh, x.waktu)}, kini ${x.kini}`) }
    case "tukar_batal": return { tajuk: `${oleh} membatalkan tukar tugas ${b.peranan} ${dua}`, baris: (b.bahagian || []).map(x => `${pada(x.tarikh, x.waktu)}, kembali kepada ${x.asal}`) }
    case "ganti": return { tajuk: `${oleh} merekodkan ${sendiri ? "dirinya" : orang} ${sebagai}`, baris: [...waktu, ...(b.dahulu ? [`Sebelum ini: ${b.dahulu}`] : [])] }
    case "ganti_batal": return { tajuk: `${oleh} membatalkan rekod ${sendiri ? "dirinya" : orang} ${sebagai}`, baris: waktu }
    case "tidak_datang": return { tajuk: `${oleh} merekodkan ${b.patut} tidak hadir untuk ${sebagai}`, baris: [...waktu, `Digantikan oleh ${orang}`, ...(b.dahulu ? [`Sebelum ini: ${b.dahulu}`] : [])] }
    case "tidak_datang_batal": return { tajuk: `${oleh} membatalkan rekod ${b.patut} tidak hadir`, baris: [...waktu, `${b.patut} kembali direkodkan ${sebagai}`] }
    case "urus": return { tajuk: `${oleh} menjawab tentang ${sendiri ? "dirinya" : orang} ${sebagai}`, baris: [...waktu, `Jawapan: ${CARA[b.cara] || b.cara}`] }
    case "tanda": return {
      tajuk: `${oleh} ${b.tanda ? "menandakan tidak dapat bertugas" : "membuang tandaan tidak dapat bertugas"}`,
      baris: [...(b.tanda || []).map(x => pada(x.tarikh, x.waktu)), ...(b.buang || []).map(t => `${hariDari(t)}, ${tarikhPenuh(t)}: ${b.tanda ? "tandaan dibuang" : "boleh bertugas semula"}`)],
    }
    case "siap": return { tajuk: `${oleh} menandakan bahagian ${b.peranan} siap`, baris: [labelDariBulan(bulan)] }
    case "siap_batal": return { tajuk: `${oleh} mengubah bahagian ${b.peranan} yang sudah ditanda siap`, baris: [labelDariBulan(bulan), "Perlu ditanda siap semula"] }
    case "kunci": return { tajuk: `${oleh} mengunci ${jadual}`, baris: [] }
    case "buka": return { tajuk: `${oleh} membuka semula ${jadual}`, baris: ["Rekod penggantian dan tukar tugas bulan itu dibuang"] }
    case "nama": return { tajuk: `Nama pegawai dalam ${jadual} dikemas kini`, baris: [] }
    default: return { tajuk: `${oleh} mengubah ${jadual}`, baris: [] }
  }
}

/** Ikut hari log itu ditulis: [{ iso, label, senarai: [{ …log, jam }] }], terbaharu dahulu. */
export function logIkutHari(senarai, hariIni) {
  const k = new Map()
  for (const x of senarai) {
    const [iso, jam] = masaSah(x.pada, t => t).split(", ")
    if (!k.has(iso)) k.set(iso, { iso, label: iso === hariIni ? "Hari ini" : iso === tambahHari(hariIni, -1) ? "Semalam" : `${hariDari(iso)}, ${tarikhPenuh(iso)}`, senarai: [] })
    k.get(iso).senarai.push({ ...x, jam })
  }
  return [...k.values()]
}

/** Log yang menyentuh jadual pada `tarikh`, terbaharu dahulu, dengan `waktu` pada hari itu. */
export const logHari = (senarai, tarikh) => senarai.flatMap(x => {
  const waktu = x.butiran?.tarikh === tarikh ? x.butiran.waktu : (x.butiran?.bahagian || []).filter(b => b.tarikh === tarikh).flatMap(b => b.waktu)
  return waktu?.length ? [{ ...x, waktu }] : []
})

const dilihat = () => { try { return Number(localStorage.getItem(KUNCI)) || 0 } catch { return 0 } }
/** Tandakan semua sehingga `id` sudah dilihat; pulangkan tanda sebelumnya. */
export function tandaDilihat(id) {
  const lama = dilihat()
  if (id > lama) try { localStorage.setItem(KUNCI, String(id)) } catch { /* storan disekat: kiraan kekal */ }
  return lama
}

/** Bilangan perubahan oleh pegawai yang belum dilihat pada peranti ini. Peranti baharu hanya mengira tujuh hari terakhir. 0 jika SQL belum dijalankan. */
export async function bilLogBaharu() {
  const lama = dilihat()
  const q = supabase.from("pegawai_log").select("id").eq("biro", false)
  const { data } = await (lama ? q.gt("id", lama) : q.gte("pada", new Date(Date.now() - 7 * 86_400_000).toISOString())).limit(100)
  return Array.isArray(data) ? data.length : 0
}

/** Log terbaharu dahulu; `bulan` = jadual bulan itu sahaja. */
export async function muatLog(bulan) {
  const q = supabase.from("pegawai_log").select(LAJUR)
  const { data, error } = await (bulan ? q.eq("bulan", bulan) : q).order("id", { ascending: false }).limit(HAD_LOG)
  if (error) throw new Error(["PGRST205", "42P01"].includes(error.code) ? "Log belum sedia. SQL 00000032 perlu dijalankan dahulu." : "Log tidak dapat dimuat. Semak sambungan internet, kemudian cuba lagi.")
  return data || []
}

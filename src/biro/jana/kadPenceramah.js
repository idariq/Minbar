// Kad penceramah: senarai semua kuliah seorang penceramah dalam sebulan, gaya sama dengan poster.
// Warna kad ikut bulan (ronaTakwim); setiap baris berwarna ikut waktu atau programnya. Tinggi kad ikut bilangan kuliah.
import { QIAM } from "../konstanta.js"
import { mesejKad } from "../mesejKad.js"
import { getNamaProgram } from "../program.js"
import { isoHariIni } from "../ringkasan.js"
import { sebabBatal } from "../programBesar.js"
import { sebabRehat } from "../rehat.js"
import { ditangguh } from "../slot.js"
import { hariDari, tarikhKeISO, tarikhPenuh } from "../tarikh.js"
import { BLN, CX, KAKI, KELABU, SELA, TEPI, TINTA, W, lukisBaris, lukisKaki, pastikanFon, pecahPengisian, penulis, susunBaris } from "./kertas.js"
import { lukisLatarPoster, mulaMaklumat } from "./latarPoster.js"
import { muatImej } from "./foto.js"
import { redupkan, ronaPoster, ronaTakwim } from "./ronaPoster.js"

const LEBAR_TARIKH = 172, JINGGA = "#8a4b00" // Batal dan Tangguh sama-sama ditulis "Ditangguhkan": kad ini dibaca oleh penceramah sendiri
const KAD_Y = 700   // lebih tinggi daripada poster: tiada ayat di atas tajuk
const TEKS_X = TEPI + LEBAR_TARIKH + 28, LEBAR_TEKS = W - TEKS_X - 76

/** `rehat` = slot penceramah ini yang direhatkan oleh Ramadan atau raya, `sambung` = tarikh ISO kuliah itu bersambung (rehat.js). */
export async function janaKadPenceramah(ruj, namaPenceramah, { rehat = [], sambung = "" } = {}) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj
  const iso = s => tarikhKeISO(s.tarikh, bulanAktif?.bulan)
  const senarai = (data?.minggu || [])
    .flatMap(mg => mg.slots || [])
    .filter(s => s.penceramah === namaPenceramah && s.waktu !== QIAM) // imam Qiamullail mendapat kad sendiri (posterQiam.js)
    .map(s => ({ ...s, ganti: "", sebab: s.ditangguhJadual ? sebabBatal(s, data, bulanAktif?.bulan) : "" })) // takwim penceramah asal: pengisiannya sendiri, bukan pengisian pengganti
    .concat(rehat)
    .sort((a, b) => iso(a).localeCompare(iso(b)))
  if (!senarai.length) return

  // Tajuk kad ikut program yang paling kerap; jika seri, kuliah didahulukan
  const kuliah = n => /^(Kuliah|Tazkirah) /.test(n)
  const kira = {}, berlangsung = senarai.filter(s => !s.rehat && !ditangguh(s))
  ;(berlangsung.length ? berlangsung : senarai).forEach(s => { const n = getNamaProgram(s); kira[n] = (kira[n] || 0) + 1 })
  const program = Object.keys(kira).sort((a, b) => kira[b] - kira[a] || kuliah(b) - kuliah(a))[0]
  const rona = ronaTakwim(bulanAktif?.bulan)
  const takwimLabel = kuliah(program) ? "Takwim Kuliah" : `Takwim ${program}`
  const [thn, bln] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BLN[parseInt(bln) - 1] || ""} ${thn || ""}`.trim()
  const pObj = semPenceramah.find(p => p.nama === namaPenceramah)

  const [logo] = await Promise.all([muatImej("/logo-masjid.jpg"), pastikanFon()])
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d")
  const padat = senarai.length > 5
  const baris = senarai.map(s => {
    const nama = getNamaProgram(s)
    if (s.rehat) return susunBaris(ctx, { slot: s, rona: redupkan(ronaPoster(s)), atas: [[nama, 700, 34, 30, KELABU], ["Direhatkan", 800, 34, 30, JINGGA], [`Sempena ${sebabRehat([s])}`, 600, 29, 27, TINTA]], lebar: LEBAR_TEKS, padat, minTinggi: padat ? 118 : 136 })
    if (ditangguh(s)) return susunBaris(ctx, { slot: s, rona: redupkan(ronaPoster(s)), atas: [[nama, 700, 34, 30, KELABU], ["Ditangguhkan", 800, 34, 30, JINGGA], [s.sebab, 600, 29, 27, TINTA]], lebar: LEBAR_TEKS, padat, minTinggi: padat ? 118 : 136 })
    return susunBaris(ctx, { slot: s, rona: ronaPoster(s), atas: [[nama, 800, 38, 32, TINTA]], ...pecahPengisian(getPengisian(s), nama), masa: getMasaSlot(s), lebar: LEBAR_TEKS, padat, minTinggi: padat ? 118 : 136 })
  })
  const nama = namaPenceramah.trim(), tinggiSambung = sambung ? 128 : 0
  canvas.width = W; canvas.height = mulaMaklumat(ctx, nama, KAD_Y) + baris.reduce((n, b) => n + b.tinggi + SELA, 0) + tinggiSambung + 14 + KAKI
  let y = await lukisLatarPoster(ctx, { H: canvas.height, rona, tajuk: takwimLabel, bulan: bulanLabel, kadY: KAD_Y, nama, gambarUrl: pObj?.gambar_url })
  for (const b of baris) { lukisBaris(ctx, b, y, LEBAR_TARIKH, TEKS_X); y += b.tinggi + SELA }
  if (sambung) {
    const tulis = penulis(ctx)
    ctx.fillStyle = rona.gelap; ctx.beginPath(); ctx.roundRect(TEPI, y, W - TEPI * 2, 112, 32); ctx.fill()
    const program = [...new Set(rehat.map(getNamaProgram))]
    tulis(`${program.length > 1 ? "Kuliah" : program[0]} dijangka bersambung semula`, CX, y + 45, 600, 29, "#fff", "center")
    tulis(`${hariDari(sambung)}, ${tarikhPenuh(sambung)} ${sambung.slice(0, 4)}`, CX, y + 89, 800, 38, "#fff", "center")
  }
  lukisKaki(ctx, logo, rona.gelap, data?.masjid || "Masjid Parit Setongkat", { nota: ["Mohon maklumkan", "jika ada perubahan"] })

  const bulanSlug = bulanLabel.toLowerCase().replace(/\s+/g, "-")
  const filename = `kad-penceramah-${namaPenceramah.toLowerCase().replace(/\s+/g, "-")}${bulanSlug ? `-${bulanSlug}` : ""}.png`
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename, bulan: bulanLabel, isKad: true, noTel: pObj?.no_tel || "",
    mesej: mesejKad({ nama: namaPenceramah, senarai, bulan: bulanAktif?.bulan, bulanLabel, takwim: takwimLabel, hariIni: isoHariIni(), sambung }) })
}

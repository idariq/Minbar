// Kad penceramah: senarai semua kuliah seorang penceramah dalam sebulan, gaya sama dengan poster.
// Tinggi kad ikut bilangan kuliah; setiap baris berwarna ikut programnya.
import { QIAM } from "../konstanta.js"
import { mesejKad } from "../mesejKad.js"
import { getNamaProgram } from "../program.js"
import { isoHariIni } from "../ringkasan.js"
import { sebabBatal } from "../programBesar.js"
import { ditangguh } from "../slot.js"
import { tarikhKeISO } from "../tarikh.js"
import { BLN, KAKI, KELABU, SELA, TEPI, TINTA, W, lukisBaris, lukisKaki, pastikanFon, pecahPengisian, susunBaris } from "./kertas.js"
import { MALAM, lukisLatarPoster, mulaMaklumat } from "./latarPoster.js"
import { muatImej } from "./foto.js"
import { redupkan, ronaPoster } from "./ronaPoster.js"

const LEBAR_TARIKH = 172, JINGGA = "#8a4b00" // Batal dan Tangguh sama-sama ditulis "Ditangguhkan": kad ini dibaca oleh penceramah sendiri
const KAD_Y = 700   // lebih tinggi daripada poster: tiada ayat di atas tajuk
const TEKS_X = TEPI + LEBAR_TARIKH + 28, LEBAR_TEKS = W - TEKS_X - 76

export async function janaKadPenceramah(ruj, namaPenceramah) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj
  const iso = s => tarikhKeISO(s.tarikh, bulanAktif?.bulan)
  const senarai = (data?.minggu || [])
    .flatMap(mg => mg.slots || [])
    .filter(s => s.penceramah === namaPenceramah && s.waktu !== QIAM) // imam Qiamullail mendapat kad jemputan sendiri (posterQiam.js)
    .map(s => ({ ...s, ganti: "", sebab: s.ditangguhJadual ? sebabBatal(s, data, bulanAktif?.bulan) : "" })) // takwim penceramah asal: pengisiannya sendiri, bukan pengisian pengganti
    .sort((a, b) => iso(a).localeCompare(iso(b)))
  if (!senarai.length) return

  // Tajuk dan warna kad ikut program yang paling kerap; jika seri, kuliah didahulukan
  const kuliah = n => /^(Kuliah|Tazkirah) /.test(n)
  const kira = {}, berlangsung = senarai.filter(s => !ditangguh(s))
  ;(berlangsung.length ? berlangsung : senarai).forEach(s => { const n = getNamaProgram(s); kira[n] = (kira[n] || 0) + 1 })
  const program = Object.keys(kira).sort((a, b) => kira[b] - kira[a] || kuliah(b) - kuliah(a))[0]
  const slotUtama = senarai.find(s => getNamaProgram(s) === program)
  const rona = ronaPoster(slotUtama)
  const takwimLabel = kuliah(program) ? "Takwim Kuliah" : `Takwim ${program}`
  const [thn, bln] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BLN[parseInt(bln) - 1] || ""} ${thn || ""}`.trim()
  const pObj = semPenceramah.find(p => p.nama === namaPenceramah)

  const [logo] = await Promise.all([muatImej("/logo-masjid.jpg"), pastikanFon()])
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d")
  const padat = senarai.length > 5, malam = MALAM.includes(slotUtama.waktu)
  const baris = senarai.map(s => {
    const nama = getNamaProgram(s)
    if (ditangguh(s)) return susunBaris(ctx, { slot: s, rona: redupkan(ronaPoster(s)), atas: [[nama, 700, 34, 30, KELABU], ["Ditangguhkan", 800, 34, 30, JINGGA], [s.sebab, 600, 29, 27, TINTA]], lebar: LEBAR_TEKS, padat, minTinggi: padat ? 118 : 136 })
    return susunBaris(ctx, { slot: s, rona: ronaPoster(s), atas: [[nama, 800, 38, 32, TINTA]], ...pecahPengisian(getPengisian(s), nama), masa: getMasaSlot(s), lebar: LEBAR_TEKS, padat, minTinggi: padat ? 118 : 136 })
  })
  const nama = namaPenceramah.trim()
  canvas.width = W; canvas.height = mulaMaklumat(ctx, nama, KAD_Y) + baris.reduce((n, b) => n + b.tinggi + SELA, 0) + 14 + KAKI
  let y = await lukisLatarPoster(ctx, { H: canvas.height, rona, waktu: slotUtama.waktu, tajuk: takwimLabel, bulan: bulanLabel, kadY: KAD_Y, nama, gambarUrl: pObj?.gambar_url })
  for (const b of baris) { lukisBaris(ctx, b, y, LEBAR_TARIKH, TEKS_X, malam); y += b.tinggi + SELA }
  lukisKaki(ctx, logo, rona.gelap, data?.masjid || "Masjid Parit Setongkat", { nota: ["Mohon maklumkan", "jika ada perubahan"] })

  const bulanSlug = bulanLabel.toLowerCase().replace(/\s+/g, "-")
  const filename = `kad-penceramah-${namaPenceramah.toLowerCase().replace(/\s+/g, "-")}${bulanSlug ? `-${bulanSlug}` : ""}.png`
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename, isKad: true, noTel: pObj?.no_tel || "",
    mesej: mesejKad({ nama: namaPenceramah, senarai, bulan: bulanAktif?.bulan, bulanLabel, takwim: takwimLabel, hariIni: isoHariIni() }) })
}

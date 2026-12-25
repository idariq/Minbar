// Kad penceramah: senarai semua kuliah seorang penceramah dalam sebulan, gaya sama dengan poster.
// Tinggi kad ikut bilangan kuliah; setiap baris berwarna ikut programnya.
import { getNamaProgram } from "../program.js"
import { tarikhKeISO } from "../tarikh.js"
import { BLN, CX, SELA, TEPI, TINTA, W, lukisBaris, lukisKertas, pecahPengisian, susunBaris } from "./kertas.js"
import { ronaPoster } from "./ronaPoster.js"

const LEBAR_TARIKH = 172
const TEKS_X = TEPI + LEBAR_TARIKH + 28, LEBAR_TEKS = W - TEKS_X - 76
const KAKI = 80

export async function janaKadPenceramah(ruj, namaPenceramah) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj
  const iso = s => tarikhKeISO(s.tarikh, bulanAktif?.bulan)
  const senarai = (data?.minggu || [])
    .flatMap(mg => mg.slots || [])
    .filter(s => s.penceramah === namaPenceramah && !s.ditangguhJadual)
    .sort((a, b) => iso(a).localeCompare(iso(b)))
  if (!senarai.length) return

  // Tajuk dan warna kad ikut program yang paling kerap; jika seri, kuliah didahulukan
  const kuliah = n => /^(Kuliah|Tazkirah) /.test(n)
  const kira = {}
  senarai.forEach(s => { const n = getNamaProgram(s); kira[n] = (kira[n] || 0) + 1 })
  const program = Object.keys(kira).sort((a, b) => kira[b] - kira[a] || kuliah(b) - kuliah(a))[0]
  const slotUtama = senarai.find(s => getNamaProgram(s) === program)
  const rona = ronaPoster(slotUtama)
  const takwimLabel = kuliah(program) ? "Takwim Kuliah" : `Takwim ${program}`
  const [thn, bln] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BLN[parseInt(bln) - 1] || ""} ${thn || ""}`.trim()
  const pObj = semPenceramah.find(p => p.nama === namaPenceramah)

  let baris
  const { canvas, ctx, tulis, y: bawahNama } = await lukisKertas({
    H: (c, y) => {
      const padat = senarai.length > 5
      baris = senarai.map(s => {
        const nama = getNamaProgram(s)
        return susunBaris(c, { slot: s, rona: ronaPoster(s), atas: [[nama, 800, 38, 32, TINTA]], ...pecahPengisian(getPengisian(s), nama), masa: getMasaSlot(s), lebar: LEBAR_TEKS, padat, minTinggi: padat ? 118 : 136 })
      })
      return y - SELA + baris.reduce((n, b) => n + b.tinggi + SELA, 0) + 14 + KAKI
    },
    rona, waktu: slotUtama.waktu, tajuk: takwimLabel, topik: bulanLabel, kitab: "", biro: true,
    masjid: data?.masjid || "Masjid Parit Setongkat", nama: namaPenceramah.trim(), gambarUrl: pObj?.gambar_url,
  })

  let y = bawahNama - SELA
  for (const b of baris) { lukisBaris(ctx, b, y, LEBAR_TARIKH, TEKS_X); y += b.tinggi + SELA }

  ctx.fillStyle = rona.gelap; ctx.fillRect(0, canvas.height - KAKI, W, KAKI)
  tulis("Mohon maklumkan jika ada perubahan. Terima kasih.", CX, canvas.height - 29, 600, 30, "#fff", "center")

  const bulanSlug = bulanLabel.toLowerCase().replace(/\s+/g, "-")
  const filename = `kad-penceramah-${namaPenceramah.toLowerCase().replace(/\s+/g, "-")}${bulanSlug ? `-${bulanSlug}` : ""}.png`
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename, isKad: true, namaPenceramah, noTel: pObj?.no_tel || "", bulanLabel, takwimLabel })
}

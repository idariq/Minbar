// Kad penceramah: senarai semua kuliah seorang penceramah dalam sebulan, gaya sama dengan poster.
// Tinggi kad ikut bilangan kuliah; setiap baris berwarna ikut programnya.
import { getNamaProgram } from "../program.js"
import { formatTarikh, tarikhKeISO } from "../tarikh.js"
import { BLN, CX, KELABU, TINTA, W, berbayang, campur, lukisKertas, muatTeks, pecahPengisian } from "./kertas.js"
import { ronaPoster } from "./ronaPoster.js"

const TEPI = 48, LEBAR_TARIKH = 172, SELA = 16
const TEKS_X = TEPI + LEBAR_TARIKH + 28, LEBAR_TEKS = W - TEKS_X - 76
const KAKI = 80

/** Teks satu kuliah: [teks, berat, saiz, warna] sebaris demi sebaris. Kad padat menggabungkan pengisian dan masa jika muat sebaris. */
function susunBaris(ctx, slot, { padat, masa, pengisian }) {
  const program = getNamaProgram(slot), rona = ronaPoster(slot)
  const { topik, kitab } = pecahPengisian(pengisian, program)
  const isi = [topik, kitab].filter(Boolean).join(" – ")
  const gabung = [isi, masa].filter(Boolean).join(", ")
  const sebaris = padat && muatTeks(ctx, gabung, 600, LEBAR_TEKS, 29, 27).baris.length === 1
  const butir = sebaris ? [[gabung, rona.gelap]] : [[isi, rona.gelap], [masa, KELABU]]
  const teks = []
  const tambah = (t, berat, mula, min, warna) => { const m = muatTeks(ctx, t, berat, LEBAR_TEKS, mula, min); m.baris.forEach(b => teks.push([b, berat, m.saiz, warna])) }
  tambah(program, 800, 38, 32, TINTA)
  butir.filter(([t]) => t).forEach(([t, warna]) => tambah(t, 600, 29, 27, warna))
  const tinggiTeks = teks.reduce((n, [, , s]) => n + s * 1.3, 0)
  return { slot, rona, teks, tinggiTeks, tinggi: Math.max(padat ? 118 : 136, Math.round(tinggiTeks + 34)) }
}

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
      baris = senarai.map(s => susunBaris(c, s, { padat: senarai.length > 5, masa: getMasaSlot(s) || "", pengisian: (getPengisian(s) || "").trim() }))
      return y - SELA + baris.reduce((n, b) => n + b.tinggi + SELA, 0) + 14 + KAKI
    },
    rona, waktu: slotUtama.waktu, tajuk: takwimLabel, topik: bulanLabel, kitab: "", biro: true,
    masjid: data?.masjid || "Masjid Parit Setongkat", nama: namaPenceramah.trim(), gambarUrl: pObj?.gambar_url,
  })

  let y = bawahNama - SELA
  for (const { slot, rona: r, teks, tinggiTeks, tinggi } of baris) {
    const kecil = tinggi < 130, tengah = y + tinggi / 2, tx = TEPI + LEBAR_TARIKH / 2
    ctx.fillStyle = campur("#ffffff", r.utama, 0.1); ctx.beginPath(); ctx.roundRect(TEPI, y, W - TEPI * 2, tinggi, 32); ctx.fill()
    berbayang(ctx, () => { ctx.fillStyle = r.utama; ctx.beginPath(); ctx.roundRect(TEPI, y, LEBAR_TARIKH, tinggi, 32); ctx.fill() }, 10, 0.22)
    tulis(slot.hari || "", tx, tengah - (kecil ? 22 : 28), 700, kecil ? 26 : 29, "#fff", "center")
    tulis(formatTarikh(slot.tarikh).replace(/\s.*$/, "") || "–", tx, tengah + (kecil ? 42 : 46), 800, kecil ? 68 : 78, "#fff", "center")
    let ty = tengah - tinggiTeks / 2
    for (const [t, berat, saiz, warna] of teks) { tulis(t, TEKS_X, ty + saiz, berat, saiz, warna); ty += saiz * 1.3 }
    y += tinggi + SELA
  }

  ctx.fillStyle = rona.gelap; ctx.fillRect(0, canvas.height - KAKI, W, KAKI)
  tulis("Mohon maklumkan jika ada perubahan. Terima kasih.", CX, canvas.height - 29, 600, 30, "#fff", "center")

  const bulanSlug = bulanLabel.toLowerCase().replace(/\s+/g, "-")
  const filename = `kad-penceramah-${namaPenceramah.toLowerCase().replace(/\s+/g, "-")}${bulanSlug ? `-${bulanSlug}` : ""}.png`
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename, isKad: true, namaPenceramah, noTel: pObj?.no_tel || "", bulanLabel, takwimLabel })
}

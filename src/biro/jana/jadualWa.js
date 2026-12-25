// Jadual mingguan untuk WhatsApp: satu gambar menegak bagi satu minggu (Isnin–Ahad), gaya sama dengan poster.
// Setiap baris berwarna ikut programnya; tinggi gambar ikut bilangan kuliah.
import { WAKTU_SORT } from "../konstanta.js"
import { isninAhad } from "../lejar.js"
import { getNamaProgram } from "../program.js"
import { cariPenceramahDalam, namaSebenar } from "../slot.js"
import { formatTarikh, tambahHari, tarikhKeISO } from "../tarikh.js"
import { BLN, CX, KERTAS, SELA, TEPI, TINTA, W, berbayang, campur, lukisAwan, lukisBaris, lukisCakerawala, lukisKepala, lukisPanel, muatTeks, pastikanFon, pecahPengisian, penulis, susunBaris } from "./kertas.js"
import { lukisFotoDalam, muatImej } from "./posterMihrab.js"
import { ronaPoster } from "./ronaPoster.js"

const PANEL_Y = 500, KAKI = 80
const LEBAR_TARIKH = 150, FOTO = 124
const TEKS_X = TEPI + LEBAR_TARIKH + 26, FOTO_X = W - TEPI - 24 - FOTO, LEBAR_TEKS = FOTO_X - 20 - TEKS_X

/** Kuliah yang berlangsung bulan ini, dikumpul ikut minggu Isnin–Ahad: [{ ke, dari, hingga, slots }]. Minggu tanpa kuliah tiada dalam senarai. */
export function mingguJadual(data, bulan) {
  const semua = (data?.minggu || []).flatMap(m => m.slots || [])
    .filter(s => (namaSebenar(s) || s.programRasmi) && !s.ditangguhJadual && s.status !== "Tangguh")
    .map(slot => ({ slot, iso: tarikhKeISO(slot.tarikh, bulan) }))
    .filter(x => x.iso.startsWith(bulan))
    .sort((a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9))
  const [thn, bln] = bulan.split("-").map(Number)
  const akhirBulan = `${bulan}-${new Date(thn, bln, 0).getDate()}`
  const hasil = []
  for (let dari = `${bulan}-01`, ke = 1; dari <= akhirBulan; ke++) {
    const { ahad } = isninAhad(dari), hingga = ahad < akhirBulan ? ahad : akhirBulan
    const slots = semua.filter(x => x.iso >= dari && x.iso <= hingga).map(x => x.slot)
    if (slots.length) hasil.push({ ke, dari, hingga, slots })
    dari = tambahHari(hingga, 1)
  }
  return hasil
}

/** "21 – 27 Dis" */
export const julatMinggu = ({ dari, hingga }) => (dari === hingga ? formatTarikh(dari) : `${+dari.slice(8)} – ${formatTarikh(hingga)}`)

export async function janaJadualWA(ruj, minggu) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj
  const { ke, dari, hingga, slots } = minggu
  const [thn, bln] = bulanAktif.bulan.split("-")
  const bulanLabel = `${BLN[parseInt(bln) - 1]} ${thn}`
  const nama = [...new Set(slots.map(namaSebenar).filter(Boolean))]
  const foto = {}
  const [logo, masjidImg] = await Promise.all([
    muatImej("/logo-masjid.jpg"), muatImej("/poster-masjid.webp"), pastikanFon(),
    ...nama.map(async n => { const url = cariPenceramahDalam(semPenceramah, n)?.gambar_url; if (url) foto[n] = await muatImej(url) }),
  ])

  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  const tulis = penulis(ctx)
  const padat = slots.length > 7
  const baris = slots.map(s => {
    const program = getNamaProgram(s), rona = ronaPoster(s), penceramah = (namaSebenar(s) || "").trim()
    const atas = penceramah ? [[program, 700, 30, 27, rona.utama], [penceramah, 800, 37, 33, TINTA]] : [[program, 800, 37, 33, TINTA]]
    return { ...susunBaris(ctx, { slot: s, rona, atas, ...pecahPengisian(getPengisian(s), program), masa: getMasaSlot(s), lebar: LEBAR_TEKS, padat, minTinggi: 148 }), penceramah }
  })
  canvas.width = W; canvas.height = PANEL_Y + 40 + baris.reduce((n, b) => n + b.tinggi + SELA, 0) + 14 + KAKI

  // ── Langit tengah hari, masjid, tajuk ──
  const rona = ronaPoster({ waktu: "Jumaat" })
  const langit = ctx.createLinearGradient(0, 0, 0, PANEL_Y + 60)
  for (const [p, w] of rona.langit) langit.addColorStop(p, w)
  ctx.fillStyle = langit; ctx.fillRect(0, 0, W, canvas.height)
  for (const [x, y, p] of [[20, 214, 0.72], [1062, 214, 0.72], [330, 470, 0.8], [735, 480, 0.8]]) lukisAwan(ctx, x, y, 0.7, campur(rona.utama, rona.awan, p))
  lukisCakerawala(ctx, "Jumaat", { separuh: 0, atas: 130 })
  if (masjidImg) berbayang(ctx, () => ctx.drawImage(masjidImg, 0, 196), 18, 0.42)
  lukisKepala(ctx, logo, data?.masjid || "Masjid Parit Setongkat", true)
  tulis("Jadual Kuliah", CX, 206, 800, 92, "#fff", "center")
  berbayang(ctx, () => { ctx.fillStyle = KERTAS; ctx.beginPath(); ctx.roundRect(CX - 215, 262, 430, 132, 34); ctx.fill() }, 18, 0.35)
  tulis(`Minggu ${ke}`, CX, 322, 800, 50, rona.gelap, "center")
  const julat = muatTeks(ctx, `${+dari.slice(8)}${dari === hingga ? "" : ` – ${+hingga.slice(8)}`} ${bulanLabel}`, 700, 400, 31, 26)
  tulis(julat.baris[0], CX, 367, 700, julat.saiz, rona.utama, "center")
  lukisPanel(ctx, PANEL_Y, rona.cerah)

  // ── Senarai kuliah ──
  let y = PANEL_Y + 40
  for (const b of baris) {
    lukisBaris(ctx, b, y, LEBAR_TARIKH, TEKS_X)
    if (b.penceramah) lukisFotoBulat(ctx, foto[b.penceramah], y + b.tinggi / 2, b.rona)
    y += b.tinggi + SELA
  }

  ctx.fillStyle = rona.gelap; ctx.fillRect(0, canvas.height - KAKI, W, KAKI)
  tulis("Jadual tertakluk kepada perubahan", CX, canvas.height - 29, 600, 30, "#fff", "center")
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename: `Jadual Kuliah Minggu ${ke} - ${bulanLabel}.png`, tajuk: "Jadual minggu" })
}

function lukisFotoBulat(ctx, foto, cy, rona) {
  const cx = FOTO_X + FOTO / 2, atas = cy - FOTO / 2
  const bulatan = () => { ctx.beginPath(); ctx.arc(cx, cy, FOTO / 2, 0, Math.PI * 2) }
  ctx.save(); bulatan(); ctx.fillStyle = rona.cerah; ctx.fill(); ctx.clip()
  if (foto) lukisFotoDalam(ctx, foto, FOTO_X - 8, atas + 2, FOTO + 16, FOTO * 1.3)
  else {
    ctx.fillStyle = rona.utama; ctx.globalAlpha = 0.4
    ctx.beginPath(); ctx.arc(cx, atas + 48, 23, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(cx, atas + FOTO + 4, 43, 44, 0, Math.PI, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; bulatan(); ctx.stroke()
}

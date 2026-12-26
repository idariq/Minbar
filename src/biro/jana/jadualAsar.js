// Jadual Kuliah Asar Ramadan: satu gambar kalendar Isnin–Ahad, gaya sama dengan poster.
// Penceramah tetap mengikut hari, jadi nama dan gambarnya dinyatakan sekali di kepala lajur; setiap petak hanya tarikh.
import { HARI_MINGGU, tahunHijri } from "../musim.js"
import { cariPenceramahDalam } from "../slot.js"
import { formatTarikh, hariDari, tambahHari } from "../tarikh.js"
import { muatImej } from "./foto.js"
import { bungkus } from "./jadualCetak.js"
import { BLN, CX, FON, KAKI, TINTA, W, berbayang, campur, lukisAwan, lukisBintang, lukisBulan, lukisFotoBulat, lukisKaki, lukisPanel, pastikanFon, penulis } from "./kertas.js"
import { ronaPoster } from "./ronaPoster.js"

const TEPI = 26, SELA = 8, LEBAR = (W - TEPI * 2 - SELA * 6) / 7
const PANEL_Y = 640, MASJID_Y = 146, KEPALA_Y = PANEL_Y + 80, HARI_T = 54, FOTO = 112, PETAK_T = 124
const RONA_HARI = [ // [utama, cerah] Isnin–Ahad: teks putih boleh dibaca di atas `utama`
  ["#2b4bb5", "#d5dfff"], ["#1b7a43", "#c9f0d8"], ["#946500", "#fff0b8"], ["#5f2bb0", "#dcc8ff"], ["#b8265c", "#ffcfe0"], ["#c2410c", "#ffe2c2"], ["#0f766e", "#b5f2e8"],
]

/** Hari Ramadan mengikut minggu Isnin–Ahad: [[{ ke, iso } | null × 7], …]. */
export function mingguRamadan({ mula, raya }) {
  const petak = Array(HARI_MINGGU.indexOf(hariDari(mula))).fill(null)
  for (let iso = mula, ke = 1; iso < raya; iso = tambahHari(iso, 1), ke++) petak.push({ ke, iso })
  while (petak.length % 7) petak.push(null)
  return Array.from({ length: petak.length / 7 }, (_, i) => petak.slice(i * 7, i * 7 + 7))
}

/** "8 Februari – 9 Mac 2027" */
function julatPenuh(dari, hingga) {
  const t = (iso, tahun) => `${+iso.slice(8)} ${BLN[+iso.slice(5, 7) - 1]}${tahun ? ` ${iso.slice(0, 4)}` : ""}`
  return `${t(dari, dari.slice(0, 4) !== hingga.slice(0, 4))} – ${t(hingga, true)}`
}

function lukisPelita(ctx, x, y, z) {
  ctx.save(); ctx.translate(x, y); ctx.scale(z, z)
  ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -y / z); ctx.lineTo(0, -62); ctx.stroke()
  const bentuk = (warna, titik) => { ctx.fillStyle = warna; ctx.beginPath(); titik.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath(); ctx.fill() }
  berbayang(ctx, () => { bentuk("#702206", [[0, -66], [30, -34], [-30, -34]]); bentuk("#702206", [[-36, -34], [36, -34], [48, 0], [30, 56], [-30, 56], [-48, 0]]) }, 12)
  bentuk("#ffd76a", [[-27, -25], [-5, -25], [-5, 47], [-23, 47], [-37, 0]]); bentuk("#ffd76a", [[27, -25], [5, -25], [5, 47], [23, 47], [37, 0]])
  ctx.fillStyle = "#702206"; ctx.beginPath(); ctx.roundRect(-36, 54, 72, 13, 5); ctx.fill()
  ctx.restore()
}

export async function janaJadualAsar({ musim, masjid = "Masjid Parit Setongkat", semPenceramah, setPratontonPoster }) {
  const minggu = mingguRamadan(musim)
  const lajur = HARI_MINGGU.map((hari, i) => ({ hari, x: TEPI + i * (LEBAR + SELA), nama: musim.asar.find(a => a.hari === hari)?.penceramah?.trim() || "", rona: { utama: RONA_HARI[i][0], cerah: RONA_HARI[i][1] } }))
  const [logo, masjidImg] = await Promise.all([
    muatImej("/logo-masjid.jpg"), muatImej("/masjid-siang.webp"), pastikanFon(),
    ...lajur.map(async l => { const url = cariPenceramahDalam(semPenceramah, l.nama)?.gambar_url; if (url) l.foto = await muatImej(url) }),
  ])
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d"), tulis = penulis(ctx)

  // Satu saiz tulisan untuk semua nama: terbesar yang tidak memotong perkataan dan tidak melebihi lima baris
  let saiz = 31
  const had = LEBAR - 8
  const susun = () => lajur.map(l => bungkus(ctx, l.nama || "Belum ada", 800, saiz, () => had))
  const muat = b => b.every(baris => baris.length <= 5 && baris.every(t => ctx.measureText(t).width <= had))
  let nama = susun()
  while (saiz > 20 && !muat(nama)) { saiz--; nama = susun() }
  const jarak = saiz * 1.2, tinggiNama = Math.max(...nama.map(b => b.length)) * jarak
  const kepalaT = HARI_T + 14 + FOTO + 14 + tinggiNama + 14, gridY = KEPALA_Y + kepalaT + SELA
  canvas.width = W; canvas.height = Math.round(gridY + minggu.length * (PETAK_T + SELA) + 18 + KAKI)

  // ── Langit petang, pelita, masjid, tajuk ──
  const rona = ronaPoster({ waktu: "Asar" }), tahun = tahunHijri(musim.mula)
  const langit = ctx.createLinearGradient(0, 0, 0, PANEL_Y + 60)
  for (const [p, w] of rona.langit) langit.addColorStop(p, w)
  ctx.fillStyle = langit; ctx.fillRect(0, 0, W, canvas.height)
  for (const [x, y, p] of [[20, 300, 0.72], [470, 340, 0.8], [1050, 380, 0.8]]) lukisAwan(ctx, x, y, 0.7, campur(rona.utama, rona.awan, p))
  if (masjidImg) berbayang(ctx, () => ctx.drawImage(masjidImg, 0, MASJID_Y, W, W * masjidImg.height / masjidImg.width), 18, 0.42)
  lukisBulan(ctx, 972, 232); lukisBintang(ctx, 890, 196, 11); lukisBintang(ctx, 1040, 170, 9)
  lukisPelita(ctx, 78, 128, 0.95); lukisPelita(ctx, W - 78, 84, 0.72)
  tulis("Kuliah Asar", CX, 104, 800, 92, "#fff", "center")
  tulis(`Ramadan${tahun ? ` ${tahun} H` : ""}`, CX, 188, 800, 68, "#ffe9a8", "center")
  lukisPanel(ctx, PANEL_Y, rona.cerah)

  const label = julatPenuh(musim.mula, tambahHari(musim.raya, -1)), masa = (musim.masaAsar || "").trim()
  ctx.font = `800 40px ${FON}`; const lebar = Math.max(ctx.measureText(label).width, masa ? ctx.measureText(masa).width : 0) + 90, tinggi = masa ? 126 : 84
  berbayang(ctx, () => { ctx.fillStyle = rona.gelap; ctx.beginPath(); ctx.roundRect(CX - lebar / 2, PANEL_Y + 52 - tinggi, lebar, tinggi, 42); ctx.fill() }, 16, 0.35)
  tulis(label, CX, PANEL_Y + 52 - tinggi + 56, 800, 40, "#fff", "center")
  if (masa) tulis(masa, CX, PANEL_Y + 32, 700, 34, rona.cerah, "center")

  // ── Kepala lajur: hari, gambar, nama ──
  lajur.forEach((l, i) => {
    const cx = l.x + LEBAR / 2
    berbayang(ctx, () => { ctx.fillStyle = campur("#ffffff", l.rona.utama, 0.12); ctx.beginPath(); ctx.roundRect(l.x, KEPALA_Y, LEBAR, kepalaT, 22); ctx.fill() }, 8, 0.18)
    ctx.fillStyle = l.rona.utama; ctx.beginPath(); ctx.roundRect(l.x, KEPALA_Y, LEBAR, HARI_T, [22, 22, 0, 0]); ctx.fill()
    tulis(l.hari, cx, KEPALA_Y + 38, 800, 31, "#fff", "center")
    lukisFotoBulat(ctx, l.foto, cx, KEPALA_Y + HARI_T + 14 + FOTO / 2, FOTO / 2, l.rona)
    let y = KEPALA_Y + HARI_T + 28 + FOTO + (tinggiNama - nama[i].length * jarak) / 2
    for (const b of nama[i]) { tulis(b, cx, y + saiz * 0.95, 800, saiz, TINTA, "center"); y += jarak }
  })

  // ── Petak: hari Ramadan (besar) dan tarikh Masihi ──
  minggu.forEach((m, r) => m.forEach((d, i) => {
    const { x, rona: w } = lajur[i], y = gridY + r * (PETAK_T + SELA), cx = x + LEBAR / 2
    const petak = () => { ctx.beginPath(); ctx.roundRect(x, y, LEBAR, PETAK_T, 20); ctx.fill() }
    if (!d) { ctx.fillStyle = "#f3eee6"; petak(); return }
    berbayang(ctx, () => { ctx.fillStyle = campur("#ffffff", w.utama, 0.12); petak() }, 8, 0.18)
    tulis(String(d.ke), cx, y + 67, 800, 62, w.utama, "center")
    tulis(formatTarikh(d.iso), cx, y + 105, 700, 31, TINTA, "center")
  }))

  lukisKaki(ctx, logo, rona.gelap, masjid, { nota: ["Jadual tertakluk", "kepada perubahan"] })
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename: `Jadual Kuliah Asar Ramadan ${tahun || musim.mula.slice(0, 4)}.png`, tajuk: "Jadual Kuliah Asar Ramadan" })
}

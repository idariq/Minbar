// Bahagian atas yang sama bagi poster Kuliah Asar dan Qiamullail Ramadan: ayat, tajuk, pelita, bulan, masjid, panel dan pil.
import { CX, FON, W, berbayang, campur, lukisAwan, lukisBintang, lukisBulan, lukisPanel, penulis } from "./kertas.js"
import { lukisAyat, susunAyat } from "./latarPoster.js"

export const PANEL_Y = 760

function lukisPelita(ctx, x, y, z, bingkai) {
  ctx.save(); ctx.translate(x, y); ctx.scale(z, z)
  const tali = ctx.createLinearGradient(0, -130, 0, -62)
  tali.addColorStop(0, "#ffe9a800"); tali.addColorStop(1, "#ffe9a8")
  ctx.strokeStyle = tali; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -130); ctx.lineTo(0, -62); ctx.stroke()
  const bentuk = (warna, titik) => { ctx.fillStyle = warna; ctx.beginPath(); titik.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath(); ctx.fill() }
  berbayang(ctx, () => { bentuk(bingkai, [[0, -66], [30, -34], [-30, -34]]); bentuk(bingkai, [[-36, -34], [36, -34], [48, 0], [30, 56], [-30, 56], [-48, 0]]) }, 12)
  bentuk("#ffd76a", [[-27, -25], [-5, -25], [-5, 47], [-23, 47], [-37, 0]]); bentuk("#ffd76a", [[27, -25], [5, -25], [5, 47], [23, 47], [37, 0]])
  ctx.fillStyle = bingkai; ctx.beginPath(); ctx.roundRect(-36, 54, 72, 13, 5); ctx.fill()
  ctx.restore()
}

/** Lukis hingga panel di PANEL_Y. `ayat` = { ayat, terjemah, src }; `pil` = satu atau dua baris pada tepi atas panel (yang kosong diabaikan); `pelita` = warna bingkai pelita. */
export function lukisKepalaRamadan(ctx, { H, rona, masjidImg, ayat, tajuk, sub, pil, pelita }) {
  const tulis = penulis(ctx), at = susunAyat(ctx, ayat), tajukY = at.bawah + 112
  const langit = ctx.createLinearGradient(0, 0, 0, PANEL_Y)
  for (const [p, w] of rona.langit) langit.addColorStop(p, w)
  ctx.fillStyle = langit; ctx.fillRect(0, 0, W, H)
  for (const [x, y, p] of [[20, tajukY + 90, 0.65], [470, tajukY + 190, 0.8], [1050, tajukY + 130, 0.65]]) lukisAwan(ctx, x, y, 0.7, campur(rona.utama, rona.awan, p))
  lukisPelita(ctx, 104, tajukY - 2, 0.9, pelita)
  lukisBulan(ctx, 978, tajukY - 34); lukisBintang(ctx, 896, tajukY - 74, 10); lukisBintang(ctx, 190, tajukY - 66, 9)
  if (masjidImg) berbayang(ctx, () => ctx.drawImage(masjidImg, 0, tajukY + 58, W, W * masjidImg.height / masjidImg.width), 18, 0.42)
  lukisAyat(ctx, at)
  tulis(tajuk, CX, tajukY, 800, 112, "#fff", "center")
  tulis(sub, CX, tajukY + 62, 700, 42, rona.cerah, "center")
  lukisPanel(ctx, PANEL_Y, rona.cerah, rona.kad)

  const isi = pil.map(t => t?.trim()).filter(Boolean)
  if (!isi.length) return
  ctx.font = `800 42px ${FON}`
  const lebar = Math.max(...isi.map(t => ctx.measureText(t).width)) + 90, tinggi = isi.length > 1 ? 130 : 84, y = PANEL_Y + 42 - tinggi
  berbayang(ctx, () => { ctx.fillStyle = rona.gelap; ctx.beginPath(); ctx.roundRect(CX - lebar / 2, y, lebar, tinggi, 42); ctx.fill() }, 16, 0.35)
  isi.forEach((t, i) => tulis(t, CX, y + 57 + i * 50, 800, 42, i ? rona.cerah : "#fff", "center"))
}

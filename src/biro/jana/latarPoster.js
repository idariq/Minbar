// Bahagian atas poster kuliah dan kad penceramah: ayat, tajuk, masjid di belakang, penceramah berbingkai di hadapan, dan kad maklumat.
// Foto masjid (public/masjid-siang.webp, masjid-malam.webp) ialah potongan foto sebenar, sudut dan saiz yang sama.
import {
  CX, FON, KERTAS, W, berbayang, campur, lukisAwan, lukisBintang, lukisBulan, lukisLangit, lukisMatahari, lukisPanel, muatTeks, penulis,
} from "./kertas.js"
import { lukisFotoDalam, muatImej, muatkanBaris } from "./foto.js"

const KAD_Y = 850, MAKS_ANGKAT = 220   // tepi atas kad, dan had ia boleh naik apabila maklumat banyak
const BINGKAI = { x: W - 500, lebar: 440, tepi: 20 }
const MASJID = { atas: 54, tinggi: 572, menara: 64 }   // ruang kosong atas, tinggi kandungan dan tepi kiri menara dalam foto
const PAPAN = { tepi: 36, naik: 26, baris: 56, jarak: 30, saiz: 50 }   // papan nama: `naik` = tindihan ke atas kad, `jarak` = ruang di bawahnya
export const MALAM = ["Qiamullail", "Subuh", "Maghrib", "Isyak"]

/** Susun ayat Arab dan terjemahan di bahagian paling atas. */
export function susunAyat(ctx, { ayat, terjemah, src }) {
  const lebar = W - 110
  const { baris, saiz } = muatkanBaris(ctx, `${terjemah} (${src})`, z => `600 ${z}px ${FON}`, lebar, 25, 24)
  let a = 50
  ctx.font = `${a}px Amiri`
  while (a > 32 && ctx.measureText(ayat).width > lebar) ctx.font = `${--a}px Amiri`
  const y = Math.max(24 + a * 1.1, ctx.measureText(ayat).actualBoundingBoxAscent + 16)   // tanda bacaan tinggi tidak terpotong
  return { ayat, a, y, baris, saiz, bawah: Math.round(y + a * 0.5 + baris.length * (saiz + 7)) }
}

export function lukisAyat(ctx, { ayat, a, y, baris, saiz }) {
  ctx.save()
  ctx.textAlign = "center"; ctx.fillStyle = "#fff"
  ctx.save(); ctx.font = `${a}px Amiri`; ctx.direction = "rtl"; ctx.fillText(ayat, CX, y); ctx.restore()
  ctx.font = `600 ${saiz}px ${FON}`
  baris.forEach((b, i) => ctx.fillText(b, CX, y + a * 0.5 + (i + 1) * (saiz + 7) - 4))
  ctx.restore()
}

/** Matahari atau bulan di sisi tajuk; jika tajuk lebar, di antara menara dan bumbung. Subuh: fajar sahaja. Tanpa waktu (takwim sebulan): tiada. */
function lukisSuria(ctx, waktu, { separuh, atas, bawah }) {
  if (!waktu || waktu === "Subuh") return
  const malam = MALAM.includes(waktu), sisi = separuh < 370
  const [x, y, s] = sisi ? [waktu === "Duha" ? 92 : 986, atas + 41, 0.86] : [322, bawah + 84, 0.66]
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  if (malam) lukisBulan(ctx, 0, 0); else lukisMatahari(ctx, 0, 0)
  ctx.restore()
  if (malam && sisi) for (const [bx, by, br] of [[84, 30, 12], [146, 80, 8]]) lukisBintang(ctx, bx, atas + by, br)
}

function susunPapan(ctx, nama) {
  const nm = muatTeks(ctx, nama, 800, W - 120, PAPAN.saiz, PAPAN.saiz)
  return { nm, tinggi: nm.baris.length * PAPAN.baris + 40 }
}

/** y permulaan maklumat bagi kad di `kadY`: untuk mengira tinggi kanvas sebelum melukis. */
export const mulaMaklumat = (ctx, nama, kadY) => kadY - PAPAN.naik + susunPapan(ctx, nama).tinggi + PAPAN.jarak

/** `ayat` di atas tajuk (poster) atau `bulan` di bawahnya (kad penceramah). `kadY` = tepi atas kad jika maklumat sedikit.
 *  Lukis hingga papan nama penceramah dan pulangkan y permulaan maklumat. `tinggiIsi` = ruang yang diperlukan dari situ hingga `kakiY`;
 *  `ikon` = pelukis ikon yang menggantikan gambar orang (lihat LUKIS_IKON); tanpa kedua-dua ukuran itu kad kekal di `kadY` (tinggi kanvas ikut kandungan). */
export async function lukisLatarPoster(ctx, { H, kakiY = H, tinggiIsi = 0, rona, waktu, tajuk, ayat, bulan, kadY = KAD_Y, nama, gambarUrl, ikon }) {
  const { gelap, utama, cerah, pudar } = rona
  const malam = MALAM.includes(waktu)
  const [foto, masjid] = await Promise.all([gambarUrl ? muatImej(gambarUrl) : null, muatImej(malam ? "/masjid-malam.webp" : "/masjid-siang.webp")])
  const tulis = penulis(ctx)
  const warnaKad = malam ? rona.kad || campur(pudar, cerah, 0.3) : KERTAS   // kad putih menyilau di atas langit gelap

  // ── Susun: ayat → tajuk → kad ──
  const at = ayat ? susunAyat(ctx, ayat) : { bawah: 22 }, turun = KAD_Y - kadY
  let tj = muatTeks(ctx, tajuk, 800, W - 110, 98, 58)
  if (tj.baris.length > 1) tj = muatTeks(ctx, tajuk, 800, W - 110, Math.min(tj.saiz, 80), 58)
  const tajukY = at.bawah + (tj.baris.length > 1 ? tj.saiz + 2 : 100)
  const bawah = tajukY + (tj.baris.length - 1) * tj.saiz + (bulan ? 58 : 0)
  ctx.font = `800 ${tj.saiz}px ${FON}`
  const separuh = Math.max(...tj.baris.map(b => ctx.measureText(b).width)) / 2
  const { nm, tinggi: tinggiPapan } = susunPapan(ctx, nama)
  const lebihan = kadY - PAPAN.naik + tinggiPapan + PAPAN.jarak + tinggiIsi - kakiY
  const py = kadY - Math.min(MAKS_ANGKAT, Math.max(0, lebihan)), papanY = py - PAPAN.naik

  // ── Langit ──
  lukisLangit(ctx, rona, H, 650 - turun)
  const awan = p => rona.awan ? campur(utama, rona.awan, p + 0.3) : campur(utama, cerah, p)
  for (const x of [20, 1062]) lukisAwan(ctx, x, Math.max(344 - turun, bawah + 60), 0.8, awan(0.42))
  lukisAwan(ctx, 262, Math.max(470 - turun, bawah + 160), 0.72, awan(0.62))
  lukisSuria(ctx, waktu, { separuh, atas: tajukY - tj.saiz * 0.75, bawah })

  // ── Masjid: duduk di atas kad; jika kad tinggi, bahagian bawahnya terlindung ──
  if (masjid) {
    const s = Math.max(0.88, Math.min(0.96, (py + 16 - bawah - 30) / MASJID.tinggi))
    const y = Math.max(py + 16 - masjid.height * s, bawah + 34 - MASJID.atas * s)
    berbayang(ctx, () => ctx.drawImage(masjid, 8 - MASJID.menara * s, y, masjid.width * s, masjid.height * s), 18, 0.42)
  }

  // ── Kad dan bingkai penceramah: satu kepingan kertas ──
  lukisPanel(ctx, py, cerah, warnaKad)
  const { x, lebar, tepi } = BINGKAI, y = bawah + 74, tinggi = py + 10 - y, tinggiFoto = papanY + 14 - y   // foto berakhir di papan nama supaya tidak terlindung
  const bentuk = t => { ctx.beginPath(); ctx.roundRect(x - t, y - t, lebar + 2 * t, tinggi + 2 * t, [lebar / 2 + t, lebar / 2 + t, 40, 40]) }
  ctx.fillStyle = warnaKad
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, py + 4); ctx.clip()   // bayang di atas kad sahaja
  ctx.shadowColor = "rgba(0,0,0,0.4)"; ctx.shadowBlur = 30; bentuk(tepi); ctx.fill(); ctx.restore()
  bentuk(tepi); ctx.fill()
  ctx.save(); bentuk(0); ctx.clip()
  const dalam = ctx.createLinearGradient(0, y, 0, y + tinggi)
  dalam.addColorStop(0, cerah); dalam.addColorStop(1, campur(utama, cerah, 0.62))
  ctx.fillStyle = dalam; ctx.fillRect(x, y, lebar, tinggi)
  if (foto) lukisFotoDalam(ctx, foto, x, y, lebar, tinggiFoto)
  else if (ikon) ikon(ctx, x + lebar / 2, y + tinggiFoto * 0.52, 150, rona)
  else {
    const cx = x + lebar / 2, r = tinggiFoto * 0.17
    ctx.fillStyle = campur(gelap, utama, 0.6); ctx.globalAlpha = 0.45
    ctx.beginPath(); ctx.arc(cx, y + tinggiFoto * 0.42, r, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(cx, y + tinggiFoto + 6, r * 2.05, tinggiFoto * 0.36, 0, Math.PI, Math.PI * 2); ctx.fill()
  }
  ctx.restore()

  if (ayat) lukisAyat(ctx, at)
  if (bulan) tulis(bulan, CX, bawah, 700, 42, cerah, "center")
  tj.baris.forEach((b, i) => tulis(b, CX, tajukY + i * tj.saiz, 800, tj.saiz, "#fff", "center"))

  // ── Papan nama: mengikat nama dengan gambar di atasnya ──
  berbayang(ctx, () => { ctx.fillStyle = utama; ctx.beginPath(); ctx.roundRect(PAPAN.tepi, papanY, W - PAPAN.tepi * 2, tinggiPapan, 34); ctx.fill() }, 18, 0.35)
  nm.baris.forEach((b, i) => tulis(b, CX, papanY + 65 + i * PAPAN.baris, 800, nm.saiz, "#fff", "center"))
  return papanY + tinggiPapan + PAPAN.jarak
}

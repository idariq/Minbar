// Rupa yang sama bagi jadual Kuliah Asar dan poster semua malam Qiamullail, supaya dikenali sebagai program Ramadan yang sama:
// kepala (ayat, tajuk, pelita, bulan, masjid, pil) dan senarai (hari dan gambar, nama besar, petak tarikh).
import { CX, FON, KELABU, KERTAS, TINTA, W, berbayang, campur, lukisAwan, lukisBintang, lukisBulan, lukisFotoBulat, lukisPanel, muatTeks, penulis } from "./kertas.js"
import { lukisAyat, susunAyat } from "./latarPoster.js"

export const PANEL_Y = 850 // tingkat paling atas bumbung masjid mesti nampak dari hujung ke hujung, di atas pil
const TEPI = 24, SELA = 10, KEPALA_Y = PANEL_Y + 62, KEPALA_T = 62, BARIS_Y = KEPALA_Y + KEPALA_T + SELA, BARIS_T = 152, HARI_L = 156
/** y di bawah senarai yang mempunyai `n` baris. */
export const bawahSenarai = n => BARIS_Y + n * (BARIS_T + SELA)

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

/** Senarai di bawah kepala. `kepala` = [tajuk kiri, tajuk kanan]; `petak` = { bil, lebar, saiz }: petak tarikh paling banyak dalam satu baris;
 *  `baris` = [{ hari, foto, nama, kosong, sub, rona, petak: [[atas, bawah], …] }]; `kosong` = teks jika tiada nama, `sub` = teks kecil di bawah nama. `latar` = warna baris (pilihan). */
export function lukisSenaraiRamadan(ctx, { rona, kepala, petak, baris, latar }) {
  const tulis = penulis(ctx), kotak = (x, y, l, t, r, warna) => { ctx.fillStyle = warna; ctx.beginPath(); ctx.roundRect(x, y, l, t, r); ctx.fill() }
  const petakX = W - TEPI - 12 - (petak.lebar * petak.bil + 5 * (petak.bil - 1)), namaX = TEPI + HARI_L + 18
  kotak(TEPI, KEPALA_Y, petakX - 12 - TEPI, KEPALA_T, 20, campur("#ffffff", rona.utama, 0.16)); kotak(petakX - 4, KEPALA_Y, W - TEPI - petakX + 4, KEPALA_T, 20, rona.utama)
  tulis(kepala[0], (TEPI + petakX - 12) / 2, KEPALA_Y + 43, 800, 34, rona.gelap, "center")
  tulis(kepala[1], (petakX - 4 + W - TEPI) / 2, KEPALA_Y + 43, 800, 36, "#fff", "center")
  // Semua nama bersaiz sama: yang panjang menjadi dua baris, bukan mengecil
  const lebar = petakX - 14 - namaX, sub = baris.map(b => (b.sub ? muatTeks(ctx, b.sub, 600, lebar, 29, 25) : { baris: [], saiz: 0 }))
  let saizNama = sub.some(s => s.baris.length > 1) ? 34 : 38
  while (saizNama > 29 && baris.some(b => muatTeks(ctx, b.nama || b.kosong, 800, lebar, saizNama, saizNama).baris.length > 2)) saizNama--
  baris.forEach((b, i) => {
    const y = BARIS_Y + i * (BARIS_T + SELA), { utama } = b.rona, tengah = TEPI + HARI_L / 2
    berbayang(ctx, () => kotak(TEPI, y, W - TEPI * 2, BARIS_T, 26, latar || campur("#ffffff", utama, 0.12)), 8, 0.18)
    kotak(TEPI, y, HARI_L, BARIS_T, 26, utama)
    tulis(b.hari, tengah, y + 37, 800, 33, "#fff", "center")
    lukisFotoBulat(ctx, b.foto, tengah, y + 95, 48, b.rona)
    const s = sub[i], jarakSub = s.saiz * 1.12
    const nama = muatTeks(ctx, b.nama || b.kosong, 800, lebar, saizNama, saizNama), jarak = nama.saiz * 1.14, tinggiSub = b.sub ? s.baris.length * jarakSub + 5 : 0
    const atas = y + (BARIS_T - nama.baris.length * jarak - tinggiSub) / 2
    nama.baris.forEach((n, k) => tulis(n, namaX, atas + k * jarak + nama.saiz * 0.92, 800, nama.saiz, b.nama ? TINTA : KELABU))
    s.baris.forEach((n, k) => tulis(n, namaX, atas + nama.baris.length * jarak + 5 + k * jarakSub + s.saiz * 0.88, 600, s.saiz, TINTA))
    b.petak.forEach(([besar, kecil], k) => {
      const x = petakX + k * (petak.lebar + 5), cx = x + petak.lebar / 2
      kotak(x, y + 16, petak.lebar, BARIS_T - 32, 18, KERTAS)
      tulis(besar, cx, y + 78, 800, petak.saiz, utama, "center"); tulis(kecil, cx, y + 116, 700, petak.bil > 1 ? 26 : 30, TINTA, "center")
    })
  })
}

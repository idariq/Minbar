// Poster kuliah dan majlis. Bahagian atas (ayat, tajuk, masjid, penceramah, nama) dilukis oleh latarPoster.js.
// Dibaca di WhatsApp oleh warga emas: maklumat penting ≥ 38px pada kanvas 1080×1440.
import { MAJLIS_BESAR_DATA } from "../konstanta.js"
import { getNamaProgram } from "../program.js"
import { tarikhKeISO } from "../tarikh.js"
import { bolehTasbih } from "../templat.js"
import { BLN, CX, KELABU, TINTA, W, berbayang, muatTeks, pastikanFon, pecahPengisian, penulis } from "./kertas.js"
import { lukisLatarPoster } from "./latarPoster.js"
import { muatImej } from "./posterMihrab.js"
import { ronaPoster } from "./ronaPoster.js"

const H = 1440, KAKI_Y = H - 92
const PETAK = 212, TASBIH = 62, SELA_TASBIH = 22   // tinggi minimum petak tarikh dan jalur solat tasbih
const MAKLUMAT_X = 366

const AYAT_LALAI = {
  ayat: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
  terjemah: "Sesiapa menempuh jalan menuntut ilmu, Allah mudahkan jalannya ke syurga.", src: "HR Muslim",
}
const AYAT_ZIKIR = {
  ayat: "أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ",
  terjemah: "Ketahuilah, dengan zikrullah itu, tenang tenteramlah hati manusia.", src: "Surah Ar-Ra'd: 28",
}

export async function janaPosterId(ruj, slot, mingguKe = 1) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj

  // ── Data ──
  const program = getNamaProgram(slot)
  const majlis = MAJLIS_BESAR_DATA[program]
  const rona = ronaPoster(slot)
  const { gelap, utama, pudar } = rona
  const masjid = data?.masjid || "Masjid Parit Setongkat"
  const penceramah = (slot.penceramah || "").trim()
  const iso = tarikhKeISO(slot.tarikh, bulanAktif?.bulan)
  const dt = iso ? new Date(iso + "T00:00:00") : null
  const masa = majlis?.masa || getMasaSlot(slot) || ""   // kosong = tidak dipaparkan
  const { topik, kitab } = pecahPengisian(getPengisian(slot), program)
  const tasbih = slot.solatTasbih && bolehTasbih(slot.waktu, slot.jenisProgram)
  const jemputan = program === "Kelas Muslimat" ? "Muslimat" : program === "Tazkirah Jumaat" ? "Muslimin" : "Muslimin dan Muslimat"

  const [logo] = await Promise.all([muatImej("/logo-masjid.jpg"), pastikanFon()])
  const canvas = document.createElement("canvas")
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext("2d")
  const tulis = penulis(ctx)

  // ── Maklumat di sebelah petak tarikh; yang kosong tidak dipaparkan ──
  const blok = [
    ["Masa", masa, 800, 48, 38, TINTA], ["Pengisian", topik, 800, 44, 36, utama],
    ["", kitab, 600, 34, 30, TINTA], ["Tempat", masjid, 800, 38, 32, TINTA],
  ].filter(([, teks]) => teks).map(([label, teks, berat, mula, min, warna], i) => {
    const { baris, saiz } = muatTeks(ctx, teks, berat, W - MAKLUMAT_X - 60, mula, min)
    return { label, baris, saiz, berat, warna, sela: !i ? 0 : label ? 16 : 4 }
  })
  const tinggiBlok = blok.reduce((n, b) => n + b.sela + (b.label ? 32 : 0) + b.baris.length * b.saiz * 1.12, 0)
  const PH = Math.max(PETAK, tinggiBlok + 8), tinggiSemua = PH + (tasbih ? SELA_TASBIH + TASBIH : 0)

  const mula = await lukisLatarPoster(ctx, {
    H, kakiY: KAKI_Y, tinggiIsi: tinggiSemua + 26, rona, waktu: slot.waktu, tajuk: program,
    ayat: majlis || (program === "Majlis Zikir" ? AYAT_ZIKIR : AYAT_LALAI), nama: penceramah,
    gambarUrl: semPenceramah.find(p => p.nama === slot.penceramah)?.gambar_url,
  })
  const PY = Math.round(mula + Math.max(0, Math.min(40, (KAKI_Y - 26 - mula - tinggiSemua) / 2)))

  // ── Petak tarikh ──
  berbayang(ctx, () => { ctx.fillStyle = utama; ctx.beginPath(); ctx.roundRect(60, PY, 270, PH, 36); ctx.fill() }, 14)
  const ty = PY + (PH - PETAK) / 2
  if (dt) {
    tulis(slot.hari || "", 195, ty + 52, 700, 36, "#fff", "center")
    tulis(String(dt.getDate()), 195, ty + 144, 800, 108, "#fff", "center")
    tulis(`${BLN[dt.getMonth()]} ${dt.getFullYear()}`, 195, ty + 189, 700, 30, "#fff", "center")
  } else tulis(slot.tarikh || "", 195, ty + 118, 800, 40, "#fff", "center")

  let my = PY + (PH - tinggiBlok) / 2
  for (const { label, baris, saiz, berat, warna, sela } of blok) {
    my += sela
    if (label) { tulis(label, MAKLUMAT_X, my + 23, 600, 27, KELABU); my += 32 }
    for (const b of baris) { tulis(b, MAKLUMAT_X, my + saiz * 0.84, berat, saiz, warna); my += saiz * 1.12 }
  }
  if (tasbih) {
    const y = PY + PH + SELA_TASBIH
    ctx.fillStyle = pudar; ctx.beginPath(); ctx.roundRect(60, y, W - 120, TASBIH, 31); ctx.fill()
    tulis("Didahului Solat Sunat Tasbih", CX, y + 42, 700, 32, gelap, "center")
  }

  // ── Kaki: penganjur di kiri (majlis besar ialah acara masjid, bukan satu biro), jemputan di kanan ──
  ctx.fillStyle = gelap; ctx.fillRect(0, KAKI_Y, W, H - KAKI_Y)
  const ky = (KAKI_Y + H) / 2, LOGO = 27, LEMBUT = "rgba(255,255,255,0.88)"
  if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(60 + LOGO, ky, LOGO, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip(); ctx.drawImage(logo, 60, ky - LOGO, LOGO * 2, LOGO * 2); ctx.restore() }
  if (majlis) tulis(masjid, 128, ky + 9, 700, 26, "#fff")
  else { tulis("Biro Pendidikan dan Dakwah", 128, ky - 5, 700, 25, "#fff"); tulis(masjid, 128, ky + 25, 500, 23, LEMBUT) }
  tulis(jemputan, W - 60, ky - 5, 700, 25, "#fff", "right"); tulis("dijemput hadir", W - 60, ky + 25, 700, 25, "#fff", "right")

  // ── Pratonton ──
  const [fy, fm] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BLN[parseInt(fm) - 1] || ""} ${fy || ""}`.trim()
  const filename = `${program} (${slot.hari || ""}, Minggu ${mingguKe}) - ${slot.penceramah || ""}${bulanLabel ? ` - ${bulanLabel}` : ""}.png`.replace(/\s+/g, " ").trim()
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename })
}

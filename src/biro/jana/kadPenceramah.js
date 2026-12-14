import { formatTarikh, tarikhKeISO } from "../tarikh.js"
import { POSTER_THEMES } from "../konstanta.js"
import { getNamaProgram, pastikanFontPoster } from "../program.js"
import { hexRgba, ikon, lukisLengkungFoto, muatkanBaris, teksSpasi } from "./posterMihrab.js"

export async function janaKadPenceramah(ruj, namaPenceramah) {
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj
  const semSlot = (data?.minggu || [])
    .flatMap(mg => mg.slots || [])
    .filter(s => s.penceramah === namaPenceramah && !s.ditangguhJadual && !s.kewanganSahaja)
    .sort((a, b) => tarikhKeISO(a.tarikh, bulanAktif?.bulan).localeCompare(tarikhKeISO(b.tarikh, bulanAktif?.bulan)))
  if (!semSlot.length) return

  const pObj = semPenceramah.find(p => p.nama === namaPenceramah)
  const gambarUrl = pObj?.gambar_url

  await pastikanFontPoster()
  const loadImg = url => new Promise(res => {
    const img = new Image(); img.crossOrigin = "anonymous"
    img.onload = () => res(img); img.onerror = () => res(null); img.src = url
  })
  const [photoImg, logoImg, masjidImg] = await Promise.all([
    gambarUrl ? loadImg(gambarUrl) : Promise.resolve(null),
    loadImg(window.location.origin + "/logo-masjid.jpg"),
    loadImg(window.location.origin + "/masjid-bg.jpg"),
  ])

  // ── Tema: rawak setiap kali dijana (sengaja, untuk kepelbagaian) ──
  // Kumpulan = warna khas kad (ada yang tiada pada poster) + semua warna tema poster.
  const TEMA_KAD = [
    { bg: [28, 14, 2], acc: "#d97706", acl: "#fbbf24" },  // Emas/Amber
    { bg: [4, 20, 10], acc: "#059669", acl: "#6ee7b7" },  // Zamrud
    { bg: [4, 10, 30], acc: "#1d4ed8", acl: "#93c5fd" },  // Nilam
    { bg: [24, 4, 4], acc: "#b91c1c", acl: "#fca5a5" },   // Delima
    { bg: [2, 16, 20], acc: "#0e7490", acl: "#67e8f9" },  // Langit/Teal
    { bg: [20, 6, 2], acc: "#b45309", acl: "#fdba74" },   // Gangsa
    ...Object.values(POSTER_THEMES),
  ]
  const theme = TEMA_KAD[Math.floor(Math.random() * TEMA_KAD.length)]
  const [TR, TG, TB] = theme.bg
  const ACC = theme.acc, ACL = theme.acl
  const GOLD = "#c9a227"
  const goldRgba = a => `rgba(201,162,39,${a})`
  const BNAM = ["", "Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"]
  const [tY, tM] = (bulanAktif?.bulan || "").split("-")
  const bulanLabel = `${BNAM[parseInt(tM)] || ""} ${tY || ""}`.trim()

  // ── Reka letak ──
  const CW = 1080, CX = CW / 2
  // Saiz kad slot SAMA tidak kira bilangan; yang berubah ialah bilangan lajur/baris & saiz poster keseluruhan.
  const BIL = semSlot.length
  const COLS = BIL <= 2 ? BIL : BIL === 4 ? 2 : 3
  const PAD = 30, GAP = 14
  const cardW = Math.floor((CW - PAD * 2 - GAP * 2) / 3)   // lebar tetap (= kad satu lajur drpd tiga)
  // Rincian setiap kad: dibungkus (maks 2 baris setiap bahagian), tidak dipotong sehingga hilang makna.
  const FON = { prog: "700 25px Lato", topik: "italic 400 22px Lato", kitab: "400 21px Lato", masa: "600 19px Lato" }
  const LH = { prog: 31, topik: 27, kitab: 26, masa: 25 }
  const ukurK = document.createElement("canvas").getContext("2d")
  const bungkus = (teks, font, maxW, maxBaris = 2) => {
    if (!teks) return []
    ukurK.font = font
    const baris = []; let b = ""
    for (const k of teks.split(" ")) {
      const t = b ? b + " " + k : k
      if (b && ukurK.measureText(t).width > maxW) { baris.push(b); b = k } else b = t
    }
    if (b) baris.push(b)
    if (baris.length > maxBaris) {
      let akhir = baris.slice(maxBaris - 1).join(" ")
      while (akhir.length > 4 && ukurK.measureText(akhir + "…").width > maxW) akhir = akhir.slice(0, -1).trimEnd()
      return [...baris.slice(0, maxBaris - 1), akhir + "…"]
    }
    return baris
  }
  const dalamW = cardW - 36
  const rincian = sl => {
    const raw = (getPengisian(sl) || "").trim()
    const idx = raw.indexOf(" – ")
    const topikRaw = idx >= 0 ? raw.slice(0, idx).trim() : raw
    const topik = ["umum", "am", "tiada", "-", "–"].includes(topikRaw.toLowerCase()) ? "" : topikRaw
    const kitab = idx >= 0 ? raw.slice(idx + 3).trim() : ""
    return {
      prog: bungkus(getNamaProgram(sl), FON.prog, dalamW, 3),
      topik: bungkus(topik, FON.topik, dalamW),
      kitab: bungkus(kitab, FON.kitab, dalamW),
      masa: bungkus(getMasaSlot(sl) || sl.waktu || "", FON.masa, dalamW - 26),
    }
  }
  const rincianSemua = semSlot.map(rincian)
  const tinggiRincian = r => r.prog.length * LH.prog + r.topik.length * LH.topik + r.kitab.length * LH.kitab + r.masa.length * LH.masa + (r.topik.length || r.kitab.length ? 8 : 0) + 8
  const cardH = 112 + Math.max(...rincianSemua.map(tinggiRincian)) + 14
  const ROWS = Math.ceil(BIL / COLS)
  const gridH = ROWS * cardH + Math.max(0, ROWS - 1) * GAP

  const prefix = namaPenceramah.includes("Ustazah") ? "Al-Fadhilah" : "Al-Fadhil"
  const ukur = document.createElement("canvas").getContext("2d")
  const plW = 720
  const nm = muatkanBaris(ukur, `${prefix} ${namaPenceramah}`, sz => `italic 700 ${sz}px 'Playfair Display'`, plW - 70, 44, 28)
  const plH = 44 + nm.baris.length * (nm.saiz + 6) + 24

  const hY = 100
  // Bahagian atas (lengkung gambar) mengecil bila slot sedikit supaya poster keseluruhan tidak terlalu besar
  const HK = BIL === 1 ? 0.68 : BIL === 2 ? 0.78 : BIL <= 4 ? 0.9 : 1
  const aw = Math.round(400 * HK), ah = Math.round(460 * HK), ax = CX - aw / 2, ay = 190
  const plY = ay + ah - 34
  const KULIAH_PROGS = ["Kuliah Subuh", "Kuliah Duha", "Kuliah Asar", "Kuliah Maghrib", "Kuliah Isyak", "Tazkirah Jumaat", "Pengajian Am"]
  const bilangan = {}
  semSlot.forEach(sl => { const n = getNamaProgram(sl); bilangan[n] = (bilangan[n] || 0) + 1 })
  const progUtama = Object.keys(bilangan).sort((a, b) => bilangan[b] - bilangan[a])[0]
  const takwimLabel = KULIAH_PROGS.includes(progUtama) ? "TAKWIM KULIAH" : `TAKWIM ${progUtama.toUpperCase()}`
  const tajukY = plY + plH + 84
  const bulanY = tajukY + 56
  const rowStartY = bulanY + 50
  const footY = rowStartY + gridH + 28
  const CH = footY + 100

  const canvas = document.createElement("canvas")
  canvas.width = CW; canvas.height = CH
  const ctx = canvas.getContext("2d")

  // ── Latar: gambar masjid warna asal + lapisan tema (pekat hanya di kawasan jadual) ──
  ctx.fillStyle = `rgb(${TR},${TG},${TB})`; ctx.fillRect(0, 0, CW, CH)
  // Gambar sentiasa muat lebar penuh dari atas (tiada pembesaran/pemotongan sisi bumbung);
  // jika poster lebih tinggi daripada gambar, bahagian bawah gambar dipudarkan ke warna tema.
  let bgRect = null
  if (masjidImg) {
    const dh = Math.round(CW * masjidImg.naturalHeight / masjidImg.naturalWidth)
    bgRect = { x: 0, y: 0, w: CW, h: dh }
    ctx.drawImage(masjidImg, 0, 0, CW, dh)
    if (dh < CH) {
      const pd = ctx.createLinearGradient(0, dh - 260, 0, dh)
      pd.addColorStop(0, `rgba(${TR},${TG},${TB},0)`); pd.addColorStop(1, `rgba(${TR},${TG},${TB},1)`)
      ctx.fillStyle = pd; ctx.fillRect(0, dh - 260, CW, 260)
    }
  }
  const lap = ctx.createLinearGradient(0, 0, 0, CH)
  const fr = v => Math.min(1, Math.max(0, v / CH))
  lap.addColorStop(0, `rgba(${TR},${TG},${TB},0.25)`)
  lap.addColorStop(fr(plY), `rgba(${TR},${TG},${TB},0.18)`)
  lap.addColorStop(fr(tajukY - 60), `rgba(${TR},${TG},${TB},0.6)`)
  lap.addColorStop(fr(rowStartY), `rgba(${TR},${TG},${TB},0.82)`)
  lap.addColorStop(1, `rgba(${Math.round(TR * 0.6)},${Math.round(TG * 0.6)},${Math.round(TB * 0.6)},0.94)`)
  ctx.fillStyle = lap; ctx.fillRect(0, 0, CW, CH)
  const atas = ctx.createLinearGradient(0, 0, 0, 230)
  atas.addColorStop(0, "rgba(0,0,0,0.6)"); atas.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = atas; ctx.fillRect(0, 0, CW, 230)

  // Bingkai emas berganda
  ctx.strokeStyle = goldRgba(0.55); ctx.lineWidth = 2; ctx.strokeRect(26, 26, CW - 52, CH - 52)
  ctx.strokeStyle = goldRgba(0.25); ctx.lineWidth = 1; ctx.strokeRect(38, 38, CW - 76, CH - 76)

  // ── Pengepala ──
  const lokasi = data?.masjid || "Masjid Parit Setongkat"
  const tajuk1 = "BIRO PENDIDIKAN DAN DAKWAH"
  ctx.font = "700 21px Lato"
  const t1W = ctx.measureText(tajuk1).width + tajuk1.length * 4
  ctx.font = "700 36px 'Playfair Display'"
  const t2W = ctx.measureText(lokasi).width
  const gx = CX - (84 + 26 + Math.max(t1W, t2W)) / 2
  ctx.save(); ctx.beginPath(); ctx.arc(gx + 42, hY, 42, 0, Math.PI * 2); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip()
  if (logoImg) ctx.drawImage(logoImg, gx, hY - 42, 84, 84)
  ctx.restore()
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(gx + 42, hY, 42, 0, Math.PI * 2); ctx.stroke()
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2
  ctx.textAlign = "left"; ctx.fillStyle = "#e0b93a"; ctx.font = "700 21px Lato"
  teksSpasi(ctx, tajuk1, gx + 110, hY - 6, 4)
  ctx.fillStyle = "#fff"; ctx.font = "700 36px 'Playfair Display'"
  ctx.fillText(lokasi, gx + 110, hY + 34)
  ctx.restore()

  // ── Lengkung mihrab + plat nama ──
  lukisLengkungFoto(ctx, { W: CW, H: CH, ax, ay, aw, ah, fotoImg: photoImg, bgImg: masjidImg, bgRect, ACC })
  if (!photoImg) {
    const inisial = namaPenceramah.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase()
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "700 84px Lato"; ctx.textAlign = "center"
    ctx.fillText(inisial, CX, ay + ah * 0.42 + 30)
  }
  ctx.save()
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8
  ctx.fillStyle = `rgba(${Math.round(TR * 0.6)},${Math.round(TG * 0.6)},${Math.round(TB * 0.6)},0.96)`
  ctx.beginPath(); ctx.roundRect(CX - plW / 2, plY, plW, plH, 6); ctx.fill(); ctx.restore()
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(CX - plW / 2, plY, plW, plH, 6); ctx.stroke()
  ctx.textAlign = "center"; ctx.fillStyle = GOLD; ctx.font = "700 17px Lato"
  teksSpasi(ctx, "PENCERAMAH", CX, plY + 30, 5)
  ctx.fillStyle = "#fff"; ctx.font = `italic 700 ${nm.saiz}px 'Playfair Display'`
  nm.baris.forEach((b, i) => ctx.fillText(b, CX, plY + 44 + nm.saiz + i * (nm.saiz + 6) - 6))

  // ── Tajuk takwim ──
  const tj = muatkanBaris(ctx, takwimLabel, sz => `900 ${sz}px 'Playfair Display'`, CW - 150, 68, 40)
  ctx.font = `900 ${tj.saiz}px 'Playfair Display'`
  const tjW = ctx.measureText(tj.baris[0]).width
  const tg = ctx.createLinearGradient(CX - tjW / 2, 0, CX + tjW / 2, 0)
  tg.addColorStop(0, "#fff4c9"); tg.addColorStop(0.5, "#e6c04f"); tg.addColorStop(1, "#b8891b")
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3
  ctx.fillStyle = tg; ctx.textAlign = "center"; ctx.fillText(tj.baris[0], CX, tajukY); ctx.restore()
  ctx.fillStyle = ACL; ctx.font = "italic 700 40px 'Playfair Display'"
  ctx.fillText(bulanLabel, CX, bulanY)

  // ── Grid kalendar ──
  semSlot.forEach((sl, i) => {
    const r = rincianSemua[i]
    const col = i % COLS, row = Math.floor(i / COLS)
    const bilBaris = Math.min(COLS, BIL - row * COLS)
    const lebarBaris = bilBaris * cardW + (bilBaris - 1) * GAP
    const cx = Math.round((CW - lebarBaris) / 2) + col * (cardW + GAP)
    const cy = rowStartY + row * (cardH + GAP)

    ctx.save()
    ctx.shadowColor = "rgba(0,0,0,0.4)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4
    const cBg = ctx.createLinearGradient(cx, cy, cx, cy + cardH)
    cBg.addColorStop(0, `rgba(${TR + 14},${TG + 14},${TB + 18},0.88)`)
    cBg.addColorStop(1, `rgba(${TR},${TG},${TB},0.84)`)
    ctx.fillStyle = cBg; ctx.beginPath(); ctx.roundRect(cx, cy, cardW, cardH, 16); ctx.fill()
    ctx.restore()
    ctx.strokeStyle = goldRgba(0.4); ctx.lineWidth = 1.2
    ctx.beginPath(); ctx.roundRect(cx, cy, cardW, cardH, 16); ctx.stroke()

    // Tarikh besar + bulan
    const dateNum = formatTarikh(sl.tarikh).replace(/\s.*$/, "") || "–"
    ctx.textAlign = "left"
    ctx.fillStyle = "#fff"; ctx.font = "900 78px 'Playfair Display'"
    ctx.fillText(dateNum, cx + 18, cy + 82)
    const numW = ctx.measureText(dateNum).width
    ctx.fillStyle = ACL; ctx.font = "italic 700 28px 'Playfair Display'"
    ctx.fillText((BNAM[parseInt(tM)] || "").slice(0, 3), cx + 18 + numW + 10, cy + 64)

    // Hari — pil aksen
    if (sl.hari) {
      ctx.font = "700 17px Lato"
      const hari = sl.hari.toUpperCase()
      const hw = ctx.measureText(hari).width + 28 + hari.length * 1.5
      ctx.fillStyle = hexRgba(ACC, 0.92)
      ctx.beginPath(); ctx.roundRect(cx + cardW - hw - 14, cy + 14, hw, 31, 15); ctx.fill()
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"
      teksSpasi(ctx, hari, cx + cardW - hw / 2 - 14 - hari.length * 0.75, cy + 36, 1.5)
      ctx.textAlign = "left"
    }

    ctx.save(); ctx.globalAlpha = 0.3; ctx.strokeStyle = GOLD; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(cx + 18, cy + 100); ctx.lineTo(cx + cardW - 18, cy + 100); ctx.stroke(); ctx.restore()

    let yy = cy + 108
    const tulis = (baris, font, warna, lh, dx = 0) => {
      ctx.font = font; ctx.fillStyle = warna; ctx.textAlign = "left"
      baris.forEach(b => { yy += lh; ctx.fillText(b, cx + 18 + dx, yy - 8) })
    }
    tulis(r.prog, FON.prog, "#fff", LH.prog)
    tulis(r.topik, FON.topik, ACL, LH.topik)
    tulis(r.kitab, FON.kitab, "rgba(255,255,255,0.88)", LH.kitab)
    if (r.masa.length) {
      yy += (r.topik.length || r.kitab.length ? 8 : 0)
      const y0 = yy + LH.masa
      ikon(ctx, "jam", cx + 28, y0 - 14, 15)
      tulis(r.masa, FON.masa, "rgba(255,255,255,0.92)", LH.masa, 26)
    }
  })

  // ── Kaki ──
  ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = "italic 400 18px Lato"
  ctx.fillText("Mohon maklumkan sebarang perubahan jadual kepada pihak masjid.", CX, footY + 32)
  ctx.fillText("Kerjasama ustaz/ustazah amat dihargai.", CX, footY + 56)

  const bulanSlug = `${BNAM[parseInt(tM)] || ""}-${tY || ""}`.toLowerCase().replace(/^-+|-+$/g, "")
  const filename = `kad-penceramah-${namaPenceramah.toLowerCase().replace(/\s+/g, "-")}${bulanSlug ? `-${bulanSlug}` : ""}.png`
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename, isKad: true, namaPenceramah, noTel: pObj?.no_tel || "", bulanLabel, takwimLabel })
}

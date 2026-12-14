import { formatTarikh, tarikhKeISO } from "../tarikh.js"
import { getNamaProgram, pastikanFontPoster } from "../program.js"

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

  // ── Layout constants ──
  const CW = 1080
  const GOLD = "#c9a227"; const GOLDL = "#fcd34d"
  const goldRgba = a => `rgba(201,162,39,${a})`
  // Random card theme — varies each time button is clicked
  const CARD_THEMES = [
    { TR:28, TG:14, TB:2,  acc:"#d97706", aR:217, aG:119, aB:6   }, // Emas/Amber
    { TR:4,  TG:20, TB:10, acc:"#059669", aR:5,   aG:150, aB:105 }, // Zamrud/Emerald
    { TR:4,  TG:10, TB:30, acc:"#1d4ed8", aR:29,  aG:78,  aB:216 }, // Nilam/Blue
    { TR:24, TG:4,  TB:4,  acc:"#b91c1c", aR:185, aG:28,  aB:28  }, // Delima/Red
    { TR:2,  TG:16, TB:20, acc:"#0e7490", aR:14,  aG:116, aB:144 }, // Langit/Teal
    { TR:20, TG:6,  TB:2,  acc:"#b45309", aR:180, aG:83,  aB:9   }, // Coklat/Bronze
  ]
  const ct = CARD_THEMES[Math.floor(Math.random() * CARD_THEMES.length)]
  const TR = ct.TR, TG = ct.TG, TB = ct.TB
  const acRgba = a => `rgba(${ct.aR},${ct.aG},${ct.aB},${a})`

  // Grid layout
  const COLS = semSlot.length <= 4 ? 2 : 3
  const PAD = 30, GAP = 14
  const cardW = Math.floor((CW - PAD * 2 - GAP * (COLS - 1)) / COLS)
  const cardH = 212
  const ROWS = Math.ceil(semSlot.length / COLS)
  const gridH = ROWS * cardH + Math.max(0, ROWS - 1) * GAP

  const logoY = 58, logoR = 42
  const orn1Y = logoY + logoR + 66
  const photoR = 145, photoX = CW / 2, photoY = orn1Y + 20 + photoR
  const orn2Y = photoY + photoR + 124
  const schY  = photoY + photoR + 160
  const orn3Y = schY + 72
  const rowStartY = schY + 90
  const CH = rowStartY + gridH + 90

  const canvas = document.createElement("canvas")
  canvas.width = CW; canvas.height = CH
  const ctx = canvas.getContext("2d")

  // ── Layer 1: Mosque photo background (blurred, cover-fill) ──
  if (masjidImg) {
    ctx.filter = "blur(7px)"
    const imgA = masjidImg.naturalWidth / masjidImg.naturalHeight
    const canA = CW / CH
    let dw, dh, dx = 0, dy = 0
    if (imgA > canA) { dh = CH + 14; dw = dh * imgA; dx = (CW - dw) / 2 + (dw - CW) * 0.15 }
    else             { dw = CW + 14; dh = dw / imgA; dy = (CH - dh) / 2 }
    ctx.drawImage(masjidImg, dx, dy, dw, dh)
    ctx.filter = "none"
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, CH)
    bg.addColorStop(0, `rgb(${TR},${TG},${TB})`); bg.addColorStop(1, "rgb(6,4,16)")
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH)
  }

  // ── Layer 2: Dark overlay ──
  const ov = ctx.createLinearGradient(0, 0, 0, CH)
  ov.addColorStop(0,   `rgba(${TR},${TG},${TB},0.86)`)
  ov.addColorStop(0.45,`rgba(${TR},${TG},${TB},0.82)`)
  ov.addColorStop(1,   `rgba(${TR},${TG},${TB},0.91)`)
  ctx.fillStyle = ov; ctx.fillRect(0, 0, CW, CH)

  // ── Layer 3: Islamic Girih tile pattern (full-width, fades at edges) ──
  {
    const TS = 96, hS = TS / 2
    const patC = document.createElement('canvas')
    patC.width = TS; patC.height = TS
    const pc = patC.getContext('2d')
    pc.strokeStyle = GOLD; pc.lineWidth = 1.2; pc.lineCap = 'round'
    const sR = TS * 0.295, sI = TS * 0.122
    pc.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI / 8) - Math.PI / 2
      const r = i % 2 === 0 ? sR : sI
      i === 0 ? pc.moveTo(hS + Math.cos(a) * r, hS + Math.sin(a) * r)
              : pc.lineTo(hS + Math.cos(a) * r, hS + Math.sin(a) * r)
    }
    pc.closePath(); pc.stroke()
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI / 4) - Math.PI / 2
      const sx = hS + Math.cos(a) * sR, sy = hS + Math.sin(a) * sR
      const dist = i % 2 === 0 ? hS : hS * Math.SQRT2
      pc.beginPath(); pc.moveTo(sx, sy); pc.lineTo(hS + Math.cos(a) * dist, hS + Math.sin(a) * dist); pc.stroke()
    }
    const kS = TS * 0.058
    ;[[hS,0],[TS,hS],[hS,TS],[0,hS]].forEach(([ex,ey]) => {
      pc.save(); pc.translate(ex,ey); pc.rotate(Math.PI/4); pc.strokeRect(-kS,-kS,kS*2,kS*2); pc.restore()
    })
    const tmpC = document.createElement('canvas')
    tmpC.width = CW; tmpC.height = CH
    const tc = tmpC.getContext('2d')
    tc.fillStyle = tc.createPattern(patC, 'repeat'); tc.fillRect(0, 0, CW, CH)
    const msk = tc.createLinearGradient(0, 0, CW, 0)
    msk.addColorStop(0,    'rgba(0,0,0,0.24)')
    msk.addColorStop(0.35, 'rgba(0,0,0,0.09)')
    msk.addColorStop(0.65, 'rgba(0,0,0,0.09)')
    msk.addColorStop(1,    'rgba(0,0,0,0.24)')
    tc.globalCompositeOperation = 'destination-in'
    tc.fillStyle = msk; tc.fillRect(0, 0, CW, CH)
    ctx.drawImage(tmpC, 0, 0)
  }

  // ── Layer 4: Gold frame ──
  ctx.fillStyle = GOLD
  ctx.fillRect(0, 0, CW, 4); ctx.fillRect(0, CH - 4, CW, 4)
  ctx.save(); ctx.strokeStyle = goldRgba(0.32); ctx.lineWidth = 1
  ctx.strokeRect(18, 18, CW - 36, CH - 36); ctx.restore()

  // ── Helpers ──
  function ornLine(y, x1 = 80, x2 = CW - 80) {
    ctx.save()
    const lg = ctx.createLinearGradient(x1, 0, x2, 0)
    lg.addColorStop(0, "rgba(201,162,39,0)")
    lg.addColorStop(0.3, "rgba(201,162,39,0.65)")
    lg.addColorStop(0.7, "rgba(201,162,39,0.65)")
    lg.addColorStop(1, "rgba(201,162,39,0)")
    ctx.strokeStyle = lg; ctx.lineWidth = 1; ctx.globalAlpha = 0.75
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke()
    ctx.globalAlpha = 0.55; ctx.fillStyle = GOLD
    ctx.save(); ctx.translate(CW / 2, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-4, -4, 8, 8); ctx.restore()
    ctx.restore()
  }
  function rrect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r)
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r)
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath()
  }

  // ── Top accent bar ──
  const topG = ctx.createLinearGradient(0, 0, CW, 0)
  topG.addColorStop(0, "rgba(201,162,39,0)"); topG.addColorStop(0.5, "rgba(201,162,39,0.38)"); topG.addColorStop(1, "rgba(201,162,39,0)")
  ctx.fillStyle = topG; ctx.fillRect(0, 0, CW, 5)

  // ── Logo + Biro header ──
  if (logoImg) {
    ctx.save(); ctx.beginPath(); ctx.arc(CW / 2, logoY, logoR, 0, Math.PI * 2); ctx.clip()
    ctx.drawImage(logoImg, CW / 2 - logoR, logoY - logoR, logoR * 2, logoR * 2); ctx.restore()
    ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = GOLD; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(CW / 2, logoY, logoR + 2, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
  }
  ctx.fillStyle = "rgba(255,255,255,0.90)"; ctx.font = "700 26px Lato"; ctx.textAlign = "center"
  ctx.fillText("BIRO PENDIDIKAN DAN DAKWAH", CW / 2, logoY + logoR + 36)
  ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = "400 18px Lato"
  ctx.fillText(data?.masjid || "Masjid Parit Setongkat", CW / 2, logoY + logoR + 61)
  ornLine(orn1Y)

  // ── Speaker photo ──
  const glowG = ctx.createRadialGradient(photoX, photoY, photoR - 15, photoX, photoY, photoR + 55)
  glowG.addColorStop(0, acRgba(0.30)); glowG.addColorStop(1, acRgba(0))
  ctx.fillStyle = glowG; ctx.beginPath(); ctx.arc(photoX, photoY, photoR + 55, 0, Math.PI * 2); ctx.fill()

  ctx.save(); ctx.beginPath(); ctx.arc(photoX, photoY, photoR, 0, Math.PI * 2); ctx.clip()
  if (photoImg) {
    ctx.drawImage(photoImg, photoX - photoR, photoY - photoR, photoR * 2, photoR * 2)
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(photoX - photoR, photoY - photoR, photoR * 2, photoR * 2)
    const initials = namaPenceramah.split(" ").slice(0, 2).map(w => w[0]).join("")
    ctx.fillStyle = goldRgba(0.45); ctx.font = "700 84px Lato"; ctx.textAlign = "center"
    ctx.fillText(initials.toUpperCase(), photoX, photoY + 28)
  }
  ctx.restore()

  ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; ctx.globalAlpha = 0.82
  ctx.beginPath(); ctx.arc(photoX, photoY, photoR + 6, 0, Math.PI * 2); ctx.stroke()
  ctx.globalAlpha = 0.22; ctx.lineWidth = 1
  ctx.beginPath(); ctx.arc(photoX, photoY, photoR + 18, 0, Math.PI * 2); ctx.stroke()
  ctx.restore()

  // ── Speaker name ──
  const prefix = namaPenceramah.includes("Ustazah") ? "Al-Fadhilah" : "Al-Fadhil"
  ctx.fillStyle = goldRgba(0.82); ctx.font = "italic 400 26px Lato"; ctx.textAlign = "center"
  ctx.fillText(prefix, CW / 2, photoY + photoR + 40)

  let nf = 50; ctx.font = `700 ${nf}px 'Playfair Display'`
  while (ctx.measureText(namaPenceramah).width > CW - 80 && nf > 30) { nf -= 2; ctx.font = `700 ${nf}px 'Playfair Display'` }
  const nameG = ctx.createLinearGradient(CW / 2 - 320, 0, CW / 2 + 320, 0)
  nameG.addColorStop(0, GOLD); nameG.addColorStop(0.5, GOLDL); nameG.addColorStop(1, GOLD)
  ctx.fillStyle = nameG; ctx.textAlign = "center"
  ctx.fillText(namaPenceramah, CW / 2, photoY + photoR + 92)
  const ulW = ctx.measureText(namaPenceramah).width + 32
  ctx.fillStyle = goldRgba(0.20); ctx.fillRect(CW / 2 - ulW / 2, photoY + photoR + 102, ulW, 5)
  ornLine(orn2Y)

  // ── Schedule header ──
  const KULIAH_PROGS = ["Kuliah Subuh","Kuliah Duha","Kuliah Asar","Kuliah Maghrib","Kuliah Isyak","Tazkirah Jumaat","Pengajian Am"]
  const firstProg = getNamaProgram(semSlot[0])
  const takwimLabel = KULIAH_PROGS.includes(firstProg) ? "TAKWIM KULIAH" : `TAKWIM ${firstProg.toUpperCase()}`
  ctx.fillStyle = goldRgba(0.95); ctx.font = "700 36px Lato"; ctx.textAlign = "center"
  ctx.fillText(takwimLabel, CW / 2, schY)
  const [tY, tM] = (bulanAktif?.bulan || "").split("-")
  const BNAM = ["","Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"]
  ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.font = "400 31px Lato"
  ctx.fillText(`${BNAM[parseInt(tM)] || ""} ${tY || ""}`, CW / 2, schY + 52)
  ornLine(orn3Y, 56, CW - 56)

  // ── Calendar grid ──
  semSlot.forEach((s, i) => {
    const col = i % COLS
    const row = Math.floor(i / COLS)
    const cx = semSlot.length === 1 ? Math.floor((CW - cardW) / 2) : PAD + col * (cardW + GAP)
    const cy = rowStartY + row * (cardH + GAP)

    // Card bg — dark glass, subtle gradient top→bottom
    const cBg = ctx.createLinearGradient(cx, cy, cx, cy + cardH)
    cBg.addColorStop(0, `rgba(${Math.min(TR+16,255)},${Math.min(TG+12,255)},${Math.min(TB+16,255)},0.82)`)
    cBg.addColorStop(1, `rgba(${TR},${TG},${TB},0.74)`)
    ctx.fillStyle = cBg; rrect(cx, cy, cardW, cardH, 14); ctx.fill()

    // Card border — very subtle gold
    ctx.save(); ctx.strokeStyle = goldRgba(0.22); ctx.lineWidth = 1
    rrect(cx, cy, cardW, cardH, 14); ctx.stroke(); ctx.restore()

    // Left accent bar — theme accent, soft
    ctx.fillStyle = acRgba(0.38); ctx.fillRect(cx, cy + 16, 3, cardH - 32)

    // Date number + month name side by side
    const dateNum = formatTarikh(s.tarikh).replace(/\s.*$/, "") || "–"
    const dateMonthStr = BNAM[parseInt(tM)] || ""
    ctx.fillStyle = "rgba(255,255,255,0.97)"; ctx.font = "900 82px Lato"; ctx.textAlign = "left"
    ctx.fillText(dateNum, cx + 16, cy + 84)
    const numW = ctx.measureText(dateNum).width
    ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.font = "400 26px Lato"
    ctx.fillText(dateMonthStr, cx + 16 + numW + 8, cy + 66)

    // Day name — top right
    ctx.textAlign = "right"
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "600 17px Lato"
    ctx.fillText(s.hari || "", cx + cardW - 16, cy + 28)

    // Thin gold separator below date area
    ctx.save(); ctx.globalAlpha = 0.13; ctx.strokeStyle = GOLD; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(cx + 16, cy + 100); ctx.lineTo(cx + cardW - 16, cy + 100); ctx.stroke()
    ctx.restore()

    // Program name
    const namaProgram = getNamaProgram(s)
    const _rawPengisian = getPengisian(s)
    const pengisian = ["umum","am","tiada","-","–"].includes(_rawPengisian.trim().toLowerCase()) ? "" : _rawPengisian
    ctx.textAlign = "left"
    let pf = 22; ctx.font = `700 ${pf}px Lato`
    while (ctx.measureText(namaProgram).width > cardW - 32 && pf > 15) { pf--; ctx.font = `700 ${pf}px Lato` }
    ctx.fillStyle = "rgba(255,255,255,0.93)"
    ctx.fillText(namaProgram, cx + 16, cy + (pengisian ? 122 : 136))

    // Topic / pengisian — muted italic
    if (pengisian) {
      ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.font = "italic 400 18px Lato"
      let pt = pengisian
      while (ctx.measureText(pt).width > cardW - 32 && pt.length > 10) pt = pt.slice(0, -4) + "…"
      ctx.fillText(pt, cx + 16, cy + 156)
    }

    // Waktu — bottom left, soft gold
    const waktuLabel = getMasaSlot(s) || s.waktu || ""
    if (waktuLabel) {
      let wf = 16; ctx.font = `400 ${wf}px Lato`
      while (ctx.measureText(waktuLabel).width > cardW - 32 && wf > 12) { wf--; ctx.font = `400 ${wf}px Lato` }
      ctx.fillStyle = goldRgba(0.52); ctx.textAlign = "left"
      ctx.fillText(waktuLabel, cx + 16, cy + cardH - 16)
    }
  })

  // ── Footer ──
  const footY = rowStartY + gridH + 14
  ornLine(footY, 56, CW - 56)
  ctx.fillStyle = "rgba(255,255,255,0.32)"; ctx.font = "italic 400 16px Lato"; ctx.textAlign = "center"
  ctx.fillText("Mohon maklumkan sebarang perubahan jadual kepada pihak masjid.", CW / 2, footY + 34)
  ctx.fillText("Kerjasama ustaz/ustazah amat dihargai.", CW / 2, footY + 54)
  const botG = ctx.createLinearGradient(0, 0, CW, 0)
  botG.addColorStop(0, "rgba(201,162,39,0)"); botG.addColorStop(0.5, "rgba(201,162,39,0.38)"); botG.addColorStop(1, "rgba(201,162,39,0)")
  ctx.fillStyle = botG; ctx.fillRect(0, CH - 5, CW, 5)

  const bulanSlug = `${BNAM[parseInt(tM)] || ""}-${tY || ""}`.toLowerCase().replace(/^-+|-+$/g, "")
  const filename = `kad-penceramah-${namaPenceramah.toLowerCase().replace(/\s+/g, "-")}${bulanSlug ? `-${bulanSlug}` : ""}.png`
  const bulanLabel = `${BNAM[parseInt(tM)] || ""} ${tY || ""}`.trim()
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename, isKad: true, namaPenceramah, noTel: pObj?.no_tel || "", bulanLabel, takwimLabel })
}

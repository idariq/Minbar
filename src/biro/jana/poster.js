import { MAJLIS_BESAR_DATA } from "../konstanta.js"
import { getNamaProgram, getPosterTheme, pastikanFontPoster } from "../program.js"
import { tarikhKeISO } from "../tarikh.js"
import { bolehTasbih } from "../templat.js"
import { janaPosterMihrab } from "./posterMihrab.js"

export async function janaPosterId(ruj, slot, mingguKe = 1) {
  // Program rutin & Majlis Zikir → rangka Mihrab; majlis besar kekal reka bentuk khas di bawah.
  if (!MAJLIS_BESAR_DATA[getNamaProgram(slot)]) return janaPosterMihrab(ruj, slot, mingguKe)
  const { bulanAktif, data, getMasaSlot, getPengisian, semPenceramah, setPratontonPoster } = ruj
  const pObj = semPenceramah.find(p => p.nama === slot.penceramah)
  const gambarUrl = pObj?.gambar_url
  const theme = getPosterTheme(slot)
  const [TR, TG, TB] = theme.bg
  const ACC = theme.acc, ACL = theme.acl
  const hexRgba = (hex, a) => { const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)); return `rgba(${r},${g},${b},${a})` }
  const GOLD = "#c9a227", GOLDL = "#fcd34d"
  const goldRgba = a => `rgba(201,162,39,${a})`
  const W = 1080, H = 1440
  const canvas = document.createElement("canvas")
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext("2d")

  // ── Load Google Fonts (dikongsi semua penjana poster — lihat pastikanFontPoster) ──
  await pastikanFontPoster()

  // ── Load images ──
  const loadImg = url => new Promise(resolve => {
    const img = new Image(); img.crossOrigin = "anonymous"
    img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = url
  })
  const slotMbd = MAJLIS_BESAR_DATA[slot.jenisProgram || ""]
  const bgImgUrl = slotMbd?.bgImg ? window.location.origin + slotMbd.bgImg : window.location.origin + "/masjid-bg.jpg"
  // If this majlis besar has a dedicated ustaz photo, prefer it over the db gambar
  const ustazImgUrl = slotMbd?.ustazImg ? window.location.origin + slotMbd.ustazImg : null
  const [speakerImg, logoImg, masjidImg] = await Promise.all([
    ustazImgUrl ? loadImg(ustazImgUrl) : (gambarUrl ? loadImg(gambarUrl) : Promise.resolve(null)),
    loadImg(window.location.origin + "/logo-masjid.jpg"),
    loadImg(bgImgUrl),
  ])

  // Layout constants — Portrait 1080×1920
  const CX = W / 2               // 540 — vertical centre axis
  const PR = 140, PX = CX, PY = 800   // speaker photo (PR=radius, PY approx for spotlight)

  // ── Layer 1: Background photo (light blur so image shows through — gaya Ceramah Perdana kini default) ──
  if (masjidImg) {
    ctx.filter = "blur(2px)"
    const imgA = masjidImg.naturalWidth / masjidImg.naturalHeight
    const canA = W / H
    let dw, dh, dx = 0, dy = 0
    if (imgA > canA) { dh = H + 14; dw = dh * imgA; dx = (W - dw) / 2 + (dw - W) * 0.15 }
    else              { dw = W + 14; dh = dw / imgA; dy = (H - dh) / 2 }
    ctx.drawImage(masjidImg, dx, dy, dw, dh)
    ctx.filter = "none"
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, "#0a1f4a"); bg.addColorStop(1, "#0e3a2a")
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  }

  // ── Layer 2: Dark overlay (lebih telus supaya gambar latar nampak — gaya Ceramah Perdana kini default) ──
  const ov = ctx.createLinearGradient(0, 0, 0, H)
  ov.addColorStop(0,   `rgba(${TR},${TG},${TB},0.82)`)
  ov.addColorStop(0.25,`rgba(${TR},${TG},${TB},0.60)`)
  ov.addColorStop(0.5, `rgba(${TR},${TG},${TB},0.38)`)
  ov.addColorStop(0.75,`rgba(${TR},${TG},${TB},0.60)`)
  ov.addColorStop(1,   `rgba(${TR},${TG},${TB},0.82)`)
  ctx.fillStyle = ov; ctx.fillRect(0, 0, W, H)

  // ── Layer 2b: Vignette sinematik ──
  const vig = ctx.createRadialGradient(CX, H * 0.52, H * 0.22, CX, H * 0.52, H * 0.82)
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,0.48)")
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H)
  // ── Layer 2c: Spotlight centred on speaker photo area ──
  const spot = ctx.createRadialGradient(PX, PY, 0, PX, PY, PR + 280)
  spot.addColorStop(0, hexRgba(ACC, 0.20)); spot.addColorStop(0.55, hexRgba(ACC, 0.07)); spot.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = spot; ctx.fillRect(0, 0, W, H)

  // ── Layer 3: Islamic Girih tile pattern (full width, fades at edges) ──
  {
    const TS = 96, hS = TS / 2
    const patC = document.createElement('canvas')
    patC.width = TS; patC.height = TS
    const pc = patC.getContext('2d')
    pc.strokeStyle = ACC; pc.lineWidth = 1.5; pc.lineCap = 'round'

    // 8-pointed star at tile center
    const sR = TS * 0.295, sI = TS * 0.122
    pc.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI / 8) - Math.PI / 2
      const r = i % 2 === 0 ? sR : sI
      i === 0 ? pc.moveTo(hS + Math.cos(a) * r, hS + Math.sin(a) * r)
              : pc.lineTo(hS + Math.cos(a) * r, hS + Math.sin(a) * r)
    }
    pc.closePath(); pc.stroke()

    // Lines from each outer star point to tile edge midpoint (cardinal) or corner (diagonal)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI / 4) - Math.PI / 2
      const sx = hS + Math.cos(a) * sR, sy = hS + Math.sin(a) * sR
      const dist = i % 2 === 0 ? hS : hS * Math.SQRT2
      pc.beginPath(); pc.moveTo(sx, sy)
      pc.lineTo(hS + Math.cos(a) * dist, hS + Math.sin(a) * dist); pc.stroke()
    }

    // Decorative rotated square (knot) at each edge midpoint
    const kS = TS * 0.058
    ;[[hS,0],[TS,hS],[hS,TS],[0,hS]].forEach(([ex, ey]) => {
      pc.save(); pc.translate(ex, ey); pc.rotate(Math.PI / 4)
      pc.strokeRect(-kS, -kS, kS * 2, kS * 2); pc.restore()
    })

    // Render pattern to temp canvas, then apply gradient alpha mask for edge-to-center fade
    const tmpC = document.createElement('canvas')
    tmpC.width = W; tmpC.height = H
    const tc = tmpC.getContext('2d')
    tc.fillStyle = tc.createPattern(patC, 'repeat')
    tc.fillRect(0, 0, W, H)
    const msk = tc.createLinearGradient(0, 0, W, 0)
    msk.addColorStop(0,    'rgba(0,0,0,0.22)')
    msk.addColorStop(0.28, 'rgba(0,0,0,0.06)')
    msk.addColorStop(0.72, 'rgba(0,0,0,0.06)')
    msk.addColorStop(1,    'rgba(0,0,0,0.22)')
    tc.globalCompositeOperation = 'destination-in'
    tc.fillStyle = msk; tc.fillRect(0, 0, W, H)
    ctx.drawImage(tmpC, 0, 0)
  }

  // ── Layer 4: Accent lines + frame ──
  ctx.fillStyle = GOLD
  ctx.fillRect(0, 0, W, 4); ctx.fillRect(0, H - 4, W, 4)
  ctx.strokeStyle = goldRgba(0.35); ctx.lineWidth = 1
  ctx.strokeRect(22, 22, W - 44, H - 44)

  // ── Data ──
  const BLN = ["Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"]
  const iso = tarikhKeISO(slot.tarikh, bulanAktif?.bulan)
  const dt = iso ? new Date(iso + "T00:00:00") : null
  const tarikhStr = dt ? `${slot.hari||""}, ${dt.getDate()} ${BLN[dt.getMonth()]} ${dt.getFullYear()}` : (slot.tarikh || "")
  const masaStr = slotMbd?.masa || getMasaSlot(slot)

  // ── Helpers ──
  const dmd = (x, y, s, al = 1) => {
    ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = GOLD
    ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-s/2, -s/2, s, s); ctx.restore()
  }
  const ornLine = (y, x1, x2) => {
    const mx = (x1 + x2) / 2
    ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = GOLD; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(mx - 14, y); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(mx + 14, y); ctx.lineTo(x2, y); ctx.stroke()
    ctx.restore(); dmd(mx, y, 12)
  }
  // ── Corner medallions ──
  ;[[38, 38], [W-38, 38], [38, H-38], [W-38, H-38]].forEach(([cmx, cmy]) => {
    dmd(cmx, cmy, 12, 0.65)
    ;[[-14,0],[14,0],[0,-14],[0,14]].forEach(([dx, dy]) => dmd(cmx+dx, cmy+dy, 5, 0.65))
  })
  // Canvas-drawn UI icons — calendar, clock, location pin
  const calIcon = (cx, cy, sz) => {
    const s = sz * 0.86, hs = s / 2
    const bx = cx - hs, by = cy - hs * 0.88, bw = s, bh = s * 0.88
    ctx.fillStyle = GOLD; ctx.fillRect(bx, by, bw, bh)
    ctx.fillStyle = "rgba(0,0,0,0.52)"; ctx.fillRect(bx, by, bw, bh * 0.30)
    ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.fillRect(bx + 2, by + bh * 0.30, bw - 4, bh - bh * 0.30 - 2)
    const pg = s * 0.22
    ctx.fillStyle = GOLDL
    ctx.fillRect(cx - pg - sz * 0.055, by - sz * 0.1, sz * 0.11, sz * 0.14)
    ctx.fillRect(cx + pg - sz * 0.055, by - sz * 0.1, sz * 0.11, sz * 0.14)
    ctx.fillStyle = GOLD
    const dotY = by + bh * 0.63
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(cx + i * s * 0.24 - sz * 0.05, dotY - sz * 0.05, sz * 0.1, sz * 0.1)
    }
  }
  const clockIcon = (cx, cy, sz) => {
    const r = sz * 0.42
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = GOLD; ctx.lineWidth = sz * 0.09; ctx.stroke()
    ctx.beginPath(); ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(-Math.PI / 2 - Math.PI / 5) * r * 0.54, cy + Math.sin(-Math.PI / 2 - Math.PI / 5) * r * 0.54)
    ctx.strokeStyle = GOLD; ctx.lineWidth = sz * 0.09; ctx.stroke()
    ctx.beginPath(); ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(-Math.PI / 2 + Math.PI / 3) * r * 0.70, cy + Math.sin(-Math.PI / 2 + Math.PI / 3) * r * 0.70)
    ctx.lineWidth = sz * 0.065; ctx.stroke()
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, sz * 0.07, 0, Math.PI * 2); ctx.fill()
  }
  const pinIcon = (cx, cy, sz) => {
    const r = sz * 0.38
    const topY = cy - r * 0.5
    ctx.fillStyle = GOLD
    ctx.beginPath(); ctx.arc(cx, topY, r, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath()
    ctx.moveTo(cx - r * 0.5, topY + r * 0.7)
    ctx.lineTo(cx + r * 0.5, topY + r * 0.7)
    ctx.lineTo(cx, topY + r * 1.85)
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = `rgba(${TR},${TG},${TB},0.88)`
    ctx.beginPath(); ctx.arc(cx, topY, r * 0.42, 0, Math.PI * 2); ctx.fill()
  }
  // Draw icon + text centred at cx using a canvas draw function for the icon
  const withIcon = (drawFn, iconSz, text, cx, y, tFont, tClr) => {
    ctx.save()
    ctx.font = tFont
    const tw = ctx.measureText(text).width
    const gap = iconSz * 0.48
    const totalW = iconSz + gap + tw
    const ix = cx - totalW / 2 + iconSz / 2
    const icY = y - iconSz * 0.30
    const tx = cx - totalW / 2 + iconSz + gap
    drawFn(ix, icY, iconSz)
    ctx.textAlign = "left"; ctx.fillStyle = tClr; ctx.font = tFont
    ctx.fillText(text, tx, y)
    ctx.restore()
  }

  // ── Portrait layout — stacked top-to-bottom (1080×1440, fits WhatsApp chat preview) ──
  const isMajlisZikir = getNamaProgram(slot) === "Majlis Zikir"
  const isMajlisBesar = !!MAJLIS_BESAR_DATA[getNamaProgram(slot)]
  const mbd = MAJLIS_BESAR_DATA[getNamaProgram(slot)]
  const maxAW = W - 100
  const ayatGrad = ctx.createLinearGradient(CX - 280, 0, CX + 280, 0)
  ayatGrad.addColorStop(0, ACC); ayatGrad.addColorStop(0.5, ACL); ayatGrad.addColorStop(1, ACC)

  // ── Org header — logo & teks diselaraskan supaya sepadan dari segi saiz ──
  const LOGO_R = 36, LOGO_CY = 64
  if (logoImg) {
    ctx.save(); ctx.beginPath(); ctx.arc(CX, LOGO_CY, LOGO_R, 0, Math.PI * 2); ctx.clip()
    ctx.drawImage(logoImg, CX - LOGO_R, LOGO_CY - LOGO_R, LOGO_R * 2, LOGO_R * 2); ctx.restore()
    ctx.save(); ctx.globalAlpha = 0.65; ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(CX, LOGO_CY, LOGO_R, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
  }
  if (isMajlisBesar) {
    // Majlis besar: masjid name only — not specific to one biro
    ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.font = "700 27px Lato"; ctx.textAlign = "center"
    ctx.fillText((data?.masjid || "Masjid Parit Setongkat").toUpperCase(), CX, LOGO_CY + LOGO_R + 34)
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.88)"; ctx.font = "700 27px Lato"; ctx.textAlign = "center"
    ctx.fillText("BIRO PENDIDIKAN DAN DAKWAH", CX, LOGO_CY + LOGO_R + 28)
    ctx.fillStyle = "rgba(255,255,255,0.68)"; ctx.font = "400 20px Lato"
    ctx.fillText(data?.masjid || "Masjid Parit Setongkat", CX, LOGO_CY + LOGO_R + 54)
  }

  // ── Ayat / Hadith section ──
  const HD_TOP = LOGO_CY + LOGO_R + 130
  const maxTW = W - 80
  let sepY
  ctx.textAlign = "center"

  if (isMajlisBesar) {
    // ── Majlis Besar: Ayat Quran (single line, shrink to fit) ──
    let abf = 48; ctx.font = `400 ${abf}px Amiri`
    while (abf > 30 && ctx.measureText(mbd.ayat).width > maxAW) { abf -= 2; ctx.font = `400 ${abf}px Amiri` }
    ctx.save()
    ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.fillStyle = ayatGrad; ctx.font = `400 ${abf}px Amiri`
    ctx.fillText(mbd.ayat, CX, HD_TOP)
    ctx.restore()
    const terjemahTop = HD_TOP + abf * 0.3 + 44
    // Terjemahan — 2 balanced lines
    const tWords = mbd.terjemah.split(" ")
    let trf = 21; ctx.font = `italic 400 ${trf}px Lato`
    let tL1 = mbd.terjemah, tL2 = ""
    if (tWords.length > 2) {
      let best = { split: 1, diff: Infinity }
      for (let i = 1; i < tWords.length; i++) {
        const d = Math.abs(ctx.measureText(tWords.slice(0,i).join(" ")).width - ctx.measureText(tWords.slice(i).join(" ")).width)
        if (d < best.diff) best = { split: i, diff: d }
      }
      tL1 = tWords.slice(0, best.split).join(" ")
      tL2 = tWords.slice(best.split).join(" ")
      while (trf > 16 && (ctx.measureText(tL1).width > maxTW || ctx.measureText(tL2).width > maxTW)) {
        trf--; ctx.font = `italic 400 ${trf}px Lato`
      }
    } else {
      while (trf > 16 && ctx.measureText(tL1).width > maxTW) { trf--; ctx.font = `italic 400 ${trf}px Lato` }
    }
    ctx.fillStyle = "rgba(255,255,255,0.88)"; ctx.textAlign = "center"
    ctx.fillText(tL1, CX, terjemahTop)
    if (tL2) ctx.fillText(tL2, CX, terjemahTop + trf + 10)
    const tLastY = tL2 ? terjemahTop + trf + 10 : terjemahTop
    ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = "400 16px Lato"
    ctx.fillText(`— ${mbd.src} —`, CX, tLastY + 30)
    sepY = tLastY + 56

  } else {
    // ── Kuliah biasa: Hadith ──
    const hdLineRef = "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ"
    let ahf = 46; ctx.font = `400 ${ahf}px Amiri`
    while (ahf > 30 && ctx.measureText(hdLineRef).width > maxAW) { ahf -= 2; ctx.font = `400 ${ahf}px Amiri` }
    let hdArabicBottomY
    ctx.save()
    ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.fillStyle = ayatGrad; ctx.font = `400 ${ahf}px Amiri`
    if (isMajlisZikir) {
      const hdL1 = "إِذَا مَرَرْتُمْ بِرِيَاضِ الْجَنَّةِ فَارْتَعُوا"
      const hdL2 = "قَالُوا: وَمَا رِيَاضُ الْجَنَّةِ؟ قَالَ: حِلَقُ الذِّكْرِ"
      ctx.fillText(hdL1, CX, HD_TOP); ctx.fillText(hdL2, CX, HD_TOP + ahf + 16)
      hdArabicBottomY = HD_TOP + ahf + 16
    } else {
      ctx.fillText(hdLineRef, CX, HD_TOP); hdArabicBottomY = HD_TOP
    }
    ctx.restore()
    if (isMajlisZikir) {
      const hdTransY = hdArabicBottomY + 36
      const tL1 = "\"Apabila kamu melalui taman-taman syurga, maka singgahlah.\""
      const tL2 = "Sahabat bertanya: \"Apakah taman-taman syurga itu?\""
      const tL3 = "Nabi SAW menjawab: \"Halaqah-halaqah zikir.\""
      let trf = 20; ctx.font = `italic 400 ${trf}px Lato`
      while (trf > 15 && (ctx.measureText(tL1).width > maxTW || ctx.measureText(tL2).width > maxTW || ctx.measureText(tL3).width > maxTW)) { trf--; ctx.font = `italic 400 ${trf}px Lato` }
      const tL2Y = hdTransY + trf + 10, tL3Y = hdTransY + 2*(trf + 10), srcY = tL3Y + 30
      ctx.fillStyle = "rgba(255,255,255,0.85)"
      ctx.fillText(tL1, CX, hdTransY); ctx.fillText(tL2, CX, tL2Y); ctx.fillText(tL3, CX, tL3Y)
      ctx.fillStyle = "rgba(255,255,255,0.42)"; ctx.font = "400 17px Lato"
      ctx.fillText("— Hadis Riwayat At-Tirmidzi —", CX, srcY)
      sepY = srcY + 40
    } else {
      const hdTransY = hdArabicBottomY + ahf * 0.3 + 48
      let trf = 23; ctx.font = `italic 400 ${trf}px Lato`
      const transTxt = "\"Sesiapa yang menempuh jalan menuntut ilmu, Allah mudahkan baginya jalan ke syurga.\""
      while (trf > 17 && ctx.measureText(transTxt).width > maxTW) { trf--; ctx.font = `italic 400 ${trf}px Lato` }
      ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillText(transTxt, CX, hdTransY)
      ctx.fillStyle = "rgba(255,255,255,0.42)"; ctx.font = "400 18px Lato"
      ctx.fillText("— Hadis Riwayat Muslim —", CX, hdTransY + 42)
      sepY = hdTransY + 74
    }
  }
  ctx.save(); ctx.globalAlpha = 0.38; ctx.strokeStyle = GOLD; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(CX - 200, sepY); ctx.lineTo(CX + 200, sepY); ctx.stroke(); ctx.restore()

  // ── JEMPUTAN KE ──
  const jemputanLabel = isMajlisBesar ? "JEMPUTAN KHAS KE" : isMajlisZikir ? "JEMPUTAN KE" : "JEMPUTAN KE MAJLIS ILMU"
  ctx.fillStyle = goldRgba(0.88); ctx.font = "700 30px Lato"; ctx.textAlign = "center"
  ctx.fillText(jemputanLabel, CX, sepY + 38)
  ornLine(sepY + 62, 80, W - 80)

  // ── Program name ──
  const waktuLabel = getNamaProgram(slot).toUpperCase()

  // Cuba muat 1 baris dahulu (mengecut fon); jika masih terlalu lebar pada saiz minimum,
  // pecah kepada 2 baris seimbang dengan fon lebih besar — gaya Ceramah Perdana kini default.
  let titleLines, wf = 104
  ctx.font = `900 ${wf}px 'Playfair Display'`
  while (ctx.measureText(waktuLabel).width > W - 60 && wf > 62) { wf -= 4; ctx.font = `900 ${wf}px 'Playfair Display'` }
  if (ctx.measureText(waktuLabel).width <= W - 60) {
    titleLines = [waktuLabel]
  } else {
    wf = 92
    const words = waktuLabel.split(" ")
    let best = { split: 1, diff: Infinity }
    ctx.font = `900 ${wf}px 'Playfair Display'`
    for (let i = 1; i < words.length; i++) {
      const d = Math.abs(ctx.measureText(words.slice(0,i).join(" ")).width - ctx.measureText(words.slice(i).join(" ")).width)
      if (d < best.diff) best = { split: i, diff: d }
    }
    titleLines = words.length > 1
      ? [words.slice(0, best.split).join(" "), words.slice(best.split).join(" ")]
      : [waktuLabel]
    while (titleLines.some(l => ctx.measureText(l).width > W - 60) && wf > 54) { wf -= 4; ctx.font = `900 ${wf}px 'Playfair Display'` }
  }

  const wGrad = ctx.createLinearGradient(CX - 380, 0, CX + 380, 0)
  wGrad.addColorStop(0, ACC); wGrad.addColorStop(0.5, ACL); wGrad.addColorStop(1, ACC)
  ctx.textAlign = "center"
  const titleLineH = wf + 10
  const titleY = Math.round(sepY + 62 + 28 + wf * 0.85)
  const lastTitleY = titleY + (titleLines.length - 1) * titleLineH

  ctx.save()
  // Bayang berlapis dalam — tiada jalur latar
  ctx.shadowColor = "rgba(0,0,0,1)"
  ctx.shadowBlur = 55
  ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 8
  ctx.fillStyle = wGrad
  // Lukis 3× untuk timbunkan kelegapan bayang supaya mudah dibaca tanpa jalur latar
  for (let pass = 0; pass < 3; pass++)
    titleLines.forEach((ln, i) => ctx.fillText(ln, CX, titleY + i * titleLineH))
  ctx.restore()
  ctx.lineWidth = 2.5; ctx.strokeStyle = hexRgba(ACC, 0.45)
  titleLines.forEach((ln, i) => ctx.strokeText(ln, CX, titleY + i * titleLineH))
  const ulW = Math.max(...titleLines.map(l => ctx.measureText(l).width)) + 28
  ctx.fillStyle = hexRgba(ACC, 0.35); ctx.fillRect(CX - ulW / 2, lastTitleY + 13, ulW, 6)

  const orn1Y = lastTitleY + 44
  ornLine(orn1Y, 48, W - 48)

  // ── Topic / Pengisian (dilukis dalam lajur kanan — lihat bawah) ──
  const LABEL_GENERIK = ["umum", "am", "tiada", "-", "–"]
  const slotPengisian = getPengisian(slot)
  const sepIdx = slotPengisian ? slotPengisian.indexOf(" – ") : -1
  const rawTopik = slotPengisian ? (sepIdx >= 0 ? slotPengisian.slice(0, sepIdx) : slotPengisian) : ""
  const topikStr = LABEL_GENERIK.includes(rawTopik.trim().toLowerCase()) ? "" : rawTopik
  const kitabStr = slotPengisian && sepIdx >= 0 ? slotPengisian.slice(sepIdx + 3) : ""
  const hasKitab = kitabStr.length > 0

  // ── Speaker photo + name + event details ──
  const prefix = (slot.penceramah || "").includes("Ustazah") ? "Al-Fadhilah" : "Al-Fadhil"

  {
    // ── Lajur 2: kiri=gambar+nama, kanan=tajuk+butiran acara — gaya Ceramah Perdana kini default ──
    const LCX = Math.round(W / 4)          // 270
    const RCX = Math.round(3 * W / 4) - 8  // 802 — nudged left so right text keeps an edge margin
    const colTop = orn1Y + 24

    // ── LEFT: gambar bulat + speaker name ──
    const frameW = 400
    const frameH = 500
    const frameY = colTop
    const photoCX = LCX
    const photoCY = frameY + frameH / 2
    const photoR = Math.min(frameW, frameH) / 2

    if (speakerImg) {
      ctx.save()
      ctx.strokeStyle = ACC; ctx.lineWidth = 2.5
      ctx.shadowColor = ACC; ctx.shadowBlur = 18
      ctx.beginPath(); ctx.arc(photoCX, photoCY, photoR + 3, 0, Math.PI * 2); ctx.stroke()
      ctx.restore()
      ctx.save(); ctx.globalAlpha = 0.25; ctx.strokeStyle = GOLD; ctx.lineWidth = 1
      ctx.beginPath(); ctx.arc(photoCX, photoCY, photoR + 12, 0, Math.PI * 2); ctx.stroke()
      ctx.restore()
      ctx.save()
      ctx.beginPath(); ctx.arc(photoCX, photoCY, photoR, 0, Math.PI * 2); ctx.clip()
      const imgA = speakerImg.naturalWidth / speakerImg.naturalHeight
      let pdw, pdh
      if (imgA > 1) { pdh = photoR * 2; pdw = pdh * imgA } else { pdw = photoR * 2; pdh = pdw / imgA }
      ctx.drawImage(speakerImg, photoCX - pdw / 2, photoCY - pdh / 2, pdw, pdh)
      ctx.restore()
    } else {
      ctx.fillStyle = hexRgba(ACC, 0.10)
      ctx.beginPath(); ctx.arc(photoCX, photoCY, photoR, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = hexRgba(ACC, 0.45); ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(photoCX, photoCY, photoR, 0, Math.PI * 2); ctx.stroke()
    }
    const photoBottomY = photoCY + photoR

    // Label "PENCERAMAH JEMPUTAN" + speaker name below photo
    const maxSideNameW = frameW + 10
    const labelY = photoBottomY + 30
    ctx.save()
    ctx.shadowColor = "rgba(0,0,0,0.9)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2
    ctx.fillStyle = goldRgba(0.95); ctx.font = "700 22px Lato"; ctx.textAlign = "center"
    ctx.fillText(isMajlisZikir ? "PEMIMPIN MAJLIS" : "PENCERAMAH JEMPUTAN", LCX, labelY)
    ctx.restore()
    ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = GOLD; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(LCX - 72, labelY + 12); ctx.lineTo(LCX + 72, labelY + 12); ctx.stroke(); ctx.restore()

    // Gelaran "Al-Fadhil" in front of the name — wrap to at most 2 lines
    const fullName = `${prefix} ${slot.penceramah || ""}`.trim()
    let snf = 36
    const wrapName = () => {
      ctx.font = `700 ${snf}px 'Playfair Display'`
      let line = "", lines = []
      for (const w of fullName.split(" ")) {
        const t = line ? line + " " + w : w
        if (ctx.measureText(t).width > maxSideNameW) { lines.push(line); line = w } else line = t
      }
      if (line) lines.push(line)
      return lines
    }
    let nameLines = wrapName()
    while ((nameLines.length > 2 || nameLines.some(l => ctx.measureText(l).width > maxSideNameW)) && snf > 24) { snf -= 2; nameLines = wrapName() }
    let snY = labelY + 32 + snf
    nameLines.forEach((ln, i) => {
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.9)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 2
      ctx.fillStyle = "#ffffff"; ctx.font = `700 ${snf}px 'Playfair Display'`; ctx.textAlign = "center"
      ctx.fillText(ln, LCX, snY + i * (snf + 6)); ctx.restore()
    })
    snY = snY + (nameLines.length - 1) * (snf + 6)

    // Vertical gold divider between columns
    const divBot = snY + 22
    ctx.save(); ctx.globalAlpha = 0.38; ctx.strokeStyle = GOLD; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(CX, colTop); ctx.lineTo(CX, divBot); ctx.stroke(); ctx.restore()
    dmd(CX, colTop, 8, 0.55)
    dmd(CX, divBot, 8, 0.55)

    // ── RIGHT: TAJUK label (majlis besar sahaja) + topic + event details ──
    const rightTop = colTop + 14

    if (isMajlisBesar) {
      ctx.save()
      ctx.shadowColor = "rgba(0,0,0,1)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 3
      ctx.fillStyle = goldRgba(0.98); ctx.font = "700 26px Lato"; ctx.textAlign = "center"
      ctx.fillText("— T A J U K —", RCX, rightTop + 22)
      ctx.restore()
    }

    // Topic lines — re-wrap for narrower right column
    const maxRTopW = W / 2 - 76
    let rtf = isMajlisBesar ? 48 : 54
    let rTopLines = []
    if (topikStr) {
      const buildRL = () => {
        ctx.font = `italic 700 ${rtf}px 'Playfair Display'`
        let rl = "", rll = []
        for (const w of topikStr.split(" ")) {
          const t2 = rl ? rl + " " + w : w
          if (ctx.measureText(t2).width > maxRTopW) { rll.push(rl); rl = w } else rl = t2
        }
        if (rl) rll.push(rl)
        return rll
      }
      rTopLines = buildRL()
      // Kecutkan fon dahulu supaya muat dalam 3 baris — jangan potong perkataan tajuk secara senyap
      while (rtf > 32 && rTopLines.length > 3) { rtf -= 2; rTopLines = buildRL() }
      if (rTopLines.length > 3) rTopLines = rTopLines.slice(0, 3)
    }
    let rkf = 34, rKitabLines = []
    const kitabWeight = 600
    if (hasKitab) {
      const buildRKL = () => {
        ctx.font = `italic ${kitabWeight} ${rkf}px Lato`
        let rl = "", rll = []
        for (const w of kitabStr.split(" ")) {
          const t2 = rl ? rl + " " + w : w
          if (ctx.measureText(t2).width > maxRTopW) { if (rl) rll.push(rl); rl = w } else rl = t2
        }
        if (rl) rll.push(rl)
        return rll
      }
      rKitabLines = buildRKL()
      while (rkf > 26 && rKitabLines.length > 2) { rkf -= 2; rKitabLines = buildRKL() }
      if (rKitabLines.length > 2) rKitabLines = rKitabLines.slice(0, 2)
    }
    const rKitabLineH = rkf + 8

    let rtY = isMajlisBesar ? (rightTop + 22 + 28) : (rightTop + 10)
    if (rTopLines.length > 0) {
      const rGap = rtf + 10
      ctx.save()
      ctx.shadowColor = "rgba(0,0,0,0.95)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 5
      ctx.fillStyle = "rgba(255,255,255,0.97)"; ctx.textAlign = "center"
      for (let pass = 0; pass < 3; pass++)
        rTopLines.forEach((ln, i) => { ctx.font = `italic 700 ${rtf}px 'Playfair Display'`; ctx.fillText(ln, RCX, rtY + rtf + i * rGap) })
      ctx.restore()
      ctx.lineWidth = 2.0; ctx.strokeStyle = hexRgba(ACC, 0.45)
      rTopLines.forEach((ln, i) => { ctx.font = `italic 700 ${rtf}px 'Playfair Display'`; ctx.strokeText(ln, RCX, rtY + rtf + i * rGap) })
      if (hasKitab) {
        const kitabY = rtY + rtf + (rTopLines.length - 1) * rGap + rkf + 14
        ctx.font = `italic ${kitabWeight} ${rkf}px Lato`; ctx.fillStyle = goldRgba(0.95); ctx.textAlign = "center"
        rKitabLines.forEach((ln, i) => ctx.fillText(ln, RCX, kitabY + i * rKitabLineH))
        rtY = kitabY + (rKitabLines.length - 1) * rKitabLineH
      } else {
        rtY = rtY + rtf + (rTopLines.length - 1) * rGap
      }
    } else if (hasKitab) {
      ctx.font = `italic ${kitabWeight} ${rkf}px Lato`; ctx.fillStyle = goldRgba(0.95); ctx.textAlign = "center"
      rKitabLines.forEach((ln, i) => ctx.fillText(ln, RCX, rtY + rkf + i * rKitabLineH))
      rtY = rtY + rkf + (rKitabLines.length - 1) * rKitabLineH
    }

    // Thin ornament line (right side only)
    const rightOrnY = rtY + 40
    ornLine(rightOrnY, CX + 20, W - 44)

    // ── Event details — tarikh / masa / lokasi ──
    const rPanelW = W / 2 - 24
    const rPanelX = RCX - rPanelW / 2
    const evGap = 66                  // tighter spacing between rows
    const evStartY = rightOrnY + 58   // push tarikh clear of the ornament line

    // Tarikh — shrink font to fit within the (narrower) right-column panel
    const tarikhMaxW = rPanelW - 150
    let tdf = 42
    ctx.font = `700 ${tdf}px 'Playfair Display'`
    while (tdf > 30 && ctx.measureText(tarikhStr).width > tarikhMaxW) { tdf -= 2; ctx.font = `700 ${tdf}px 'Playfair Display'` }

    // Masa — bungkus & kecutkan fon supaya sentiasa muat dalam panel (jangan sampai melimpah keluar poster)
    let mfSize = mbd?.masa ? 32 : 34
    const masaMaxW = rPanelW - 150
    const buildMasaBalanced = () => {
      ctx.font = `400 ${mfSize}px Lato`
      if (ctx.measureText(masaStr).width <= masaMaxW) return [masaStr]
      const mw = masaStr.split(" ")
      let best = { split: 1, diff: Infinity }
      for (let i = 1; i < mw.length; i++) {
        const a = ctx.measureText(mw.slice(0, i).join(" ")).width
        const b = ctx.measureText(mw.slice(i).join(" ")).width
        if (Math.max(a, b) <= masaMaxW && Math.abs(a - b) < best.diff) best = { split: i, diff: Math.abs(a - b) }
      }
      return best.diff < Infinity ? [mw.slice(0, best.split).join(" "), mw.slice(best.split).join(" ")] : null
    }
    let masaLines = buildMasaBalanced()
    while (!masaLines && mfSize > 20) { mfSize -= 2; masaLines = buildMasaBalanced() }
    if (!masaLines) {
      // Jaring keselamatan — bungkus rakus (dijamin muat) untuk teks masa yang amat panjang
      ctx.font = `400 ${mfSize}px Lato`
      let line = "", lines = []
      for (const w of masaStr.split(" ")) {
        const test = line ? line + " " + w : w
        if (ctx.measureText(test).width > masaMaxW) { if (line) lines.push(line); line = w } else line = test
      }
      if (line) lines.push(line)
      masaLines = lines
    }
    const masaFont = `400 ${mfSize}px Lato`
    const masaLineH = mfSize + 6
    const masaExtra = masaLines.length > 1 ? masaLineH : 0

    // Row baselines — bring the three details closer together
    const adaTasbih = !!slot.solatTasbih && bolehTasbih(slot.waktu, slot.jenisProgram)
    const tarikhY = evStartY
    const masaY   = tarikhY + evGap
    const tasbihY = masaY + masaExtra + evGap
    const lokasiY = adaTasbih ? tasbihY + evGap : masaY + masaExtra + evGap

    // Dark gradient panel sized to actual content
    const evPanelTop = tarikhY - 46
    const evPanelH = (lokasiY + 26) - evPanelTop
    const rPanelGrad = ctx.createLinearGradient(rPanelX, 0, rPanelX + rPanelW, 0)
    rPanelGrad.addColorStop(0,    'rgba(0,0,0,0)')
    rPanelGrad.addColorStop(0.14, 'rgba(0,0,0,0.75)')
    rPanelGrad.addColorStop(0.86, 'rgba(0,0,0,0.75)')
    rPanelGrad.addColorStop(1,    'rgba(0,0,0,0)')
    ctx.save(); ctx.fillStyle = rPanelGrad; ctx.fillRect(rPanelX, evPanelTop, rPanelW, evPanelH); ctx.restore()

    // Helper: icon + (possibly 2-line) text, centred at cx
    const iconTextRows = (drawFn, iconSz, lines, cx, yTop, font, clr, lineH) => {
      ctx.save(); ctx.font = font
      const maxLineW = Math.max(...lines.map(l => ctx.measureText(l).width))
      const gap = iconSz * 0.48
      const totalW = iconSz + gap + maxLineW
      const startX = cx - totalW / 2
      const blockH = (lines.length - 1) * lineH
      drawFn(startX + iconSz / 2, yTop + blockH / 2 - iconSz * 0.30, iconSz)
      ctx.textAlign = "left"; ctx.fillStyle = clr; ctx.font = font
      lines.forEach((ln, i) => ctx.fillText(ln, startX + iconSz + gap, yTop + i * lineH))
      ctx.restore()
    }

    ctx.save()
    ctx.shadowColor = "rgba(0,0,0,0.95)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3
    withIcon(calIcon, 46, tarikhStr, RCX, tarikhY, `700 ${tdf}px 'Playfair Display'`, "#ffffff")
    if (masaLines.length > 1) iconTextRows(clockIcon, 35, masaLines, RCX, masaY, masaFont, "rgba(255,255,255,0.88)", masaLineH)
    else withIcon(clockIcon, 35, masaLines[0], RCX, masaY, masaFont, "rgba(255,255,255,0.88)")
    if (adaTasbih) {
      const tasbihTxt = "✦ Didahului Solat Sunat Tasbih ✦"
      let tsf = 30
      ctx.font = `700 ${tsf}px Lato`
      while (tsf > 20 && ctx.measureText(tasbihTxt).width > rPanelW - 40) { tsf -= 2; ctx.font = `700 ${tsf}px Lato` }
      ctx.fillStyle = goldRgba(0.96); ctx.textAlign = "center"
      ctx.fillText(tasbihTxt, RCX, tasbihY)
    }
    withIcon(pinIcon, 32, data?.masjid || "Masjid Parit Setongkat", RCX, lokasiY, "700 32px Lato", goldRgba(0.98))
    ctx.restore()

    // Invitation pill — teks berbeza ikut jenis program
    const namaProgramJemputan = getNamaProgram(slot)
    const inviteTxt = namaProgramJemputan === "Kelas Muslimat" ? "Muslimat dijemput hadir"
      : namaProgramJemputan === "Tazkirah Jumaat" ? "Muslimin dijemput hadir"
      : "Muslimin dan Muslimat dijemput hadir"
    ctx.font = "italic 400 24px Lato"
    const ipillW = ctx.measureText(inviteTxt).width + 56
    const ipillH = 54
    const ipillX = RCX - ipillW / 2
    const inviteCenterY = lokasiY + 64
    const ipillY = inviteCenterY - ipillH / 2
    ctx.save()
    ctx.fillStyle = "rgba(0,0,0,0.42)"
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(ipillX, ipillY, ipillW, ipillH, ipillH / 2); ctx.fill() }
    else ctx.fillRect(ipillX, ipillY, ipillW, ipillH)
    ctx.strokeStyle = goldRgba(0.55); ctx.lineWidth = 1.5
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(ipillX, ipillY, ipillW, ipillH, ipillH / 2); ctx.stroke() }
    else ctx.strokeRect(ipillX, ipillY, ipillW, ipillH)
    ctx.restore()
    ctx.save()
    ctx.shadowColor = "rgba(0,0,0,0.9)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2
    ctx.fillStyle = goldRgba(0.96); ctx.font = "italic 400 24px Lato"; ctx.textAlign = "center"
    ctx.fillText(inviteTxt, RCX, inviteCenterY + 8)
    ctx.restore()
    const footerBottomY = ipillY + ipillH

    // Bottom ornament
    const bottomOrnY = Math.min(Math.max(footerBottomY + 40, H - 100), H - 52)
    ornLine(bottomOrnY, 80, W - 80)

    // Nota kaki — di footer poster (bawah sekali), merentasi lebar penuh
    if (!isMajlisBesar) {
      ctx.save()
      ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = "italic 400 21px Lato"; ctx.textAlign = "center"
      ctx.fillText("*Tertakluk kepada perubahan tanpa notis awal", CX, bottomOrnY + 34)
      ctx.restore()
    }
  }

  // ── Preview (bukan terus muat turun) ──
  const namaProgram = getNamaProgram(slot)
  const penceramahNama = slot.penceramah || ""
  const BNAM_FN = ["","Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"]
  const [fnY, fnM] = (bulanAktif?.bulan || "").split("-")
  const bulanLabelFn = `${BNAM_FN[parseInt(fnM)] || ""} ${fnY || ""}`.trim()
  const filename = `${namaProgram} (${slot.hari || ""}, Minggu ${mingguKe}) - ${penceramahNama}${bulanLabelFn ? ` - ${bulanLabelFn}` : ""}.png`.replace(/\s+/g, " ").trim()
  setPratontonPoster({ dataUrl: canvas.toDataURL("image/png"), filename })
}

import { getNamaProgram, pastikanFontPoster } from "../program.js"
import { importSelamat } from "../../importSelamat.js"
import { renderPdfKeImej } from "./pdfImej.js"
import { tarikhKeISO } from "../tarikh.js"

export async function janaJadualWA(ctx) {
  const { bulanAktif, data, getPengisian, notis, semPenceramah, setPraState, setWaLoading, waLoading } = ctx
  if (!data || !bulanAktif || waLoading) return
  setWaLoading(true)
  try {
    await pastikanFontPoster()
    const loadImg = url => new Promise(res => {
      const img = new Image(); img.crossOrigin = "anonymous"
      img.onload = () => res(img); img.onerror = () => res(null); img.src = url
    })
    const [logoImg, masjidImg] = await Promise.all([
      loadImg(window.location.origin + "/logo-masjid.jpg"),
      loadImg(window.location.origin + "/masjid-bg.jpg"),
    ])

    const photoMap = {}
    const uniqueNames = [...new Set(
      (data.minggu || []).flatMap(m => (m.slots || []).map(s => s.penceramah)).filter(Boolean)
    )]
    await Promise.all(uniqueNames.map(async nama => {
      const pObj = semPenceramah.find(p => p.nama === nama)
      if (pObj?.gambar_url) photoMap[nama] = await loadImg(pObj.gambar_url)
    }))

    const [yr, mo] = bulanAktif.bulan.split("-").map(Number)
    const BNAM = ["","Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"]
    const HARI_LIST = ["Ahad","Isnin","Selasa","Rabu","Khamis","Jumaat","Sabtu"]
    const bulanLabel = `${BNAM[mo]} ${yr}`
    const LABEL_GENERIK = ["umum","am","tiada","-","–"]
    const WAKTU_ORD = ["Subuh","Duha","Asar","Jumaat","Maghrib","Isyak"]
    const GOLD = "#c9a227"
    const goldRgba = a => `rgba(201,162,39,${a})`

    // Collect all slots for the month, group by program type
    const allSlots = (data.minggu || [])
      .flatMap(mg => mg.slots || [])
      .filter(s => s.penceramah && !s.ditangguhJadual && tarikhKeISO(s.tarikh, bulanAktif.bulan))
      .map(s => ({ ...s, _iso: tarikhKeISO(s.tarikh, bulanAktif.bulan) }))
      .sort((a, b) => a._iso !== b._iso ? a._iso.localeCompare(b._iso) : WAKTU_ORD.indexOf(a.waktu) - WAKTU_ORD.indexOf(b.waktu))

    const programMap = {}
    allSlots.forEach(s => { const p = getNamaProgram(s); if (!programMap[p]) programMap[p] = []; programMap[p].push(s) })

    const PROG_ORDER = ["Kuliah Subuh","Kuliah Duha","Kuliah Asar","Tazkirah Jumaat","Kuliah Maghrib","Kuliah Isyak","Kelas Muslimat","Majlis Zikir","Kelas Pegawai","Majlis Yasin dan Tahlil"]
    const programs = [...PROG_ORDER.filter(p => programMap[p]), ...Object.keys(programMap).filter(p => !PROG_ORDER.includes(p))]
    if (!programs.length) return

    const PROG_C = {
      "Kuliah Subuh":"#4f46e5","Kuliah Duha":"#d97706","Kuliah Asar":"#ea580c",
      "Tazkirah Jumaat":"#16a34a","Kuliah Maghrib":"#b91c1c","Kuliah Isyak":"#7c3aed",
      "Kelas Muslimat":"#db2777","Majlis Zikir":"#0891b2","Kelas Pegawai":"#475569","Majlis Yasin dan Tahlil":"#0f766e"
    }

    // ── Layout constants — Landscape A4, 5-col program grid ──
    const CW = 1527, PH = 1080, HPAD = 32
    const HEADER_H = 112, FOOTER_H = 28
    const CONTENT_H = PH - HEADER_H - FOOTER_H
    const COLS = 5, COL_GAP = 8
    const COL_W = Math.floor((CW - HPAD * 2 - COL_GAP * (COLS - 1)) / COLS)
    const MAX_ROWS = 3, ROW_GAP = 8
    const SLOTS_PER_PAGE = COLS * MAX_ROWS
    const PHOTO_SZ = 150

    const { jsPDF } = await importSelamat(() => import("jspdf"))
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" })
    let pdfPageCount = 0

    function rrect(ctx, x, y, w, h, r) {
      ctx.beginPath()
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r)
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r)
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath()
    }
    function trunc(ctx, text, maxW) {
      if (!text || ctx.measureText(text).width <= maxW) return text || ""
      let t = text
      while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1)
      return t + "…"
    }
    function wrapText(ctx, text, maxW, maxLines) {
      const words = (text || "").split(" "); const lines = []; let line = ""
      for (const w of words) {
        const t = line ? line + " " + w : w
        if (ctx.measureText(t).width > maxW && line) { lines.push(line); if (lines.length >= maxLines) return lines; line = w }
        else line = t
      }
      if (line) lines.push(trunc(ctx, line, maxW))
      return lines
    }

    for (const prog of programs) {
      const progSlots = programMap[prog]
      const progColor = PROG_C[prog] || "#334155"
      const totalPages = Math.ceil(progSlots.length / SLOTS_PER_PAGE)

      for (let pi = 0; pi < totalPages; pi++) {
        const pageSlots = progSlots.slice(pi * SLOTS_PER_PAGE, (pi + 1) * SLOTS_PER_PAGE)
        const rowCount = Math.min(MAX_ROWS, Math.ceil(pageSlots.length / COLS))
        const ROW_H = Math.min(380, Math.floor((CONTENT_H - ROW_GAP * (rowCount - 1)) / rowCount))

        const canvas = document.createElement("canvas")
        canvas.width = CW; canvas.height = PH
        const ctx = canvas.getContext("2d")

        // ── Background ──
        if (masjidImg) {
          ctx.filter = "blur(10px)"
          const ia = masjidImg.naturalWidth / masjidImg.naturalHeight, ca = CW / PH
          let dw, dh, dx = 0, dy = 0
          if (ia > ca) { dh = PH + 20; dw = dh * ia; dx = (CW - dw) / 2 + (dw - CW) * 0.15 }
          else { dw = CW + 20; dh = dw / ia; dy = (PH - dh) / 2 }
          ctx.drawImage(masjidImg, dx, dy, dw, dh)
          ctx.filter = "none"
        }
        const ov = ctx.createLinearGradient(0, 0, 0, PH)
        ov.addColorStop(0, "rgba(4,10,24,0.93)"); ov.addColorStop(0.5, "rgba(5,12,28,0.89)"); ov.addColorStop(1, "rgba(4,10,24,0.94)")
        ctx.fillStyle = ov; ctx.fillRect(0, 0, CW, PH)

        // Subtle girih
        {
          const TS = 96, hS = TS / 2
          const patC = document.createElement("canvas"); patC.width = TS; patC.height = TS
          const pc = patC.getContext("2d")
          pc.strokeStyle = goldRgba(0.16); pc.lineWidth = 0.8
          const sR = TS * 0.295, sI = TS * 0.12
          pc.beginPath()
          for (let k = 0; k < 16; k++) {
            const a = (k * Math.PI / 8) - Math.PI / 2, r = k % 2 === 0 ? sR : sI
            k === 0 ? pc.moveTo(hS + Math.cos(a)*r, hS + Math.sin(a)*r) : pc.lineTo(hS + Math.cos(a)*r, hS + Math.sin(a)*r)
          }
          pc.closePath(); pc.stroke()
          const pat = ctx.createPattern(patC, "repeat")
          if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, CW, PH) }
        }

        ctx.fillStyle = GOLD; ctx.fillRect(0, 0, CW, 5); ctx.fillRect(0, PH - 5, CW, 5)
        ctx.save(); ctx.strokeStyle = goldRgba(0.22); ctx.lineWidth = 1; ctx.strokeRect(16, 16, CW - 32, PH - 32); ctx.restore()

        // ── Header ──
        if (logoImg) {
          ctx.save(); ctx.beginPath(); ctx.arc(CW / 2, 30, 20, 0, Math.PI * 2); ctx.clip()
          ctx.drawImage(logoImg, CW / 2 - 20, 10, 40, 40); ctx.restore()
          ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.65
          ctx.beginPath(); ctx.arc(CW / 2, 30, 22, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
        }
        ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"
        ctx.font = "700 20px Lato"; ctx.fillText("BIRO PENDIDIKAN DAN DAKWAH", CW / 2, 64)
        ctx.fillStyle = "rgba(255,255,255,0.42)"; ctx.font = "400 11px Lato"
        ctx.fillText(data?.masjid || "Masjid Parit Setongkat", CW / 2, 78)

        const bandY = 84, bandH = 26
        const hbg = ctx.createLinearGradient(HPAD, 0, CW - HPAD, 0)
        hbg.addColorStop(0, progColor + "40"); hbg.addColorStop(0.5, progColor + "99"); hbg.addColorStop(1, progColor + "40")
        ctx.fillStyle = hbg; rrect(ctx, HPAD, bandY, CW - HPAD * 2, bandH, 8); ctx.fill()
        ctx.save(); ctx.strokeStyle = progColor + "cc"; ctx.lineWidth = 1; rrect(ctx, HPAD, bandY, CW - HPAD * 2, bandH, 8); ctx.stroke(); ctx.restore()
        const pgLabel = totalPages > 1 ? ` (${pi + 1}/${totalPages})` : ""
        ctx.fillStyle = GOLD; ctx.font = "700 16px Lato"; ctx.textAlign = "center"
        ctx.fillText(`${prog.toUpperCase()}${pgLabel}  —  ${bulanLabel.toUpperCase()}`, CW / 2, bandY + 18)

        // ── Slot cards: 5 per row ──
        pageSlots.forEach((s, idx) => {
          const col = idx % COLS
          const row = Math.floor(idx / COLS)
          const cardX = HPAD + col * (COL_W + COL_GAP)
          const cardY = HEADER_H + row * (ROW_H + ROW_GAP)
          const ph = photoMap[s.penceramah] || null
          const dObj = new Date(s._iso + "T00:00:00")
          const dayName = s.hari || HARI_LIST[dObj.getDay()]
          const dateNum = dObj.getDate()

          // Card bg + accent
          ctx.fillStyle = "rgba(7,16,38,0.82)"
          rrect(ctx, cardX, cardY, COL_W, ROW_H, 10); ctx.fill()
          ctx.fillStyle = progColor; ctx.fillRect(cardX + 8, cardY, COL_W - 16, 4)
          ctx.save(); ctx.strokeStyle = goldRgba(0.18); ctx.lineWidth = 1
          rrect(ctx, cardX, cardY, COL_W, ROW_H, 10); ctx.stroke(); ctx.restore()

          // Date section
          ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "600 10px Lato"; ctx.textAlign = "left"
          ctx.fillText(dayName.toUpperCase(), cardX + 10, cardY + 18)
          ctx.fillStyle = "#ffffff"; ctx.font = "900 28px Lato"
          const dnW = ctx.measureText(String(dateNum)).width
          ctx.fillText(dateNum, cardX + 10, cardY + 46)
          ctx.fillStyle = "rgba(255,255,255,0.78)"; ctx.font = "700 13px Lato"
          ctx.fillText(BNAM[mo].toUpperCase(), cardX + 10 + dnW + 5, cardY + 46)

          // Divider
          ctx.save(); ctx.strokeStyle = goldRgba(0.28); ctx.lineWidth = 1
          ctx.beginPath(); ctx.moveTo(cardX + 10, cardY + 54); ctx.lineTo(cardX + COL_W - 10, cardY + 54); ctx.stroke(); ctx.restore()

          // Photo — square, centered
          const PS = Math.min(PHOTO_SZ, ROW_H - 120)
          const phX = cardX + Math.floor((COL_W - PS) / 2)
          const phY = cardY + 60
          ctx.save()
          rrect(ctx, phX, phY, PS, PS, 6); ctx.clip()
          if (ph) {
            const ia = ph.naturalWidth / ph.naturalHeight
            if (ia > 1) { const pdh = PS, pdw = pdh * ia; ctx.drawImage(ph, phX - (pdw - PS) / 2, phY, pdw, pdh) }
            else { const pdw = PS, pdh = pdw / ia; ctx.drawImage(ph, phX, phY - (pdh - PS) / 2, pdw, pdh) }
          } else {
            const gp = ctx.createRadialGradient(phX + PS / 2, phY + PS / 2, 0, phX + PS / 2, phY + PS / 2, PS / 2)
            gp.addColorStop(0, progColor + "55"); gp.addColorStop(1, progColor + "11")
            ctx.fillStyle = gp; ctx.fillRect(phX, phY, PS, PS)
            const ini = (s.penceramah || " ").split(" ").slice(0, 2).map(w => w[0] || "").join("").toUpperCase()
            ctx.fillStyle = goldRgba(0.9); ctx.font = `700 ${Math.floor(PS * 0.38)}px Lato`; ctx.textAlign = "center"
            ctx.fillText(ini, phX + PS / 2, phY + PS / 2 + Math.floor(PS * 0.14))
          }
          ctx.restore()
          ctx.save(); ctx.strokeStyle = goldRgba(0.45); ctx.lineWidth = 1
          rrect(ctx, phX, phY, PS, PS, 6); ctx.stroke(); ctx.restore()

          // Speaker name + pengisian — centered below photo
          const nameY = phY + PS + 14
          const txW = COL_W - 20
          ctx.font = "700 13px Lato"; ctx.textAlign = "center"
          const nameLines = wrapText(ctx, s.penceramah || "", txW, 2)
          ctx.fillStyle = "#ffffff"
          nameLines.forEach((line, li) => ctx.fillText(line, cardX + COL_W / 2, nameY + li * 15))
          const rawPg = getPengisian(s)
          const pgTxt = LABEL_GENERIK.includes(rawPg.trim().toLowerCase()) ? "" : rawPg
          if (pgTxt) {
            ctx.fillStyle = goldRgba(0.85); ctx.font = "italic 400 11px Lato"
            ctx.fillText(trunc(ctx, pgTxt, txW), cardX + COL_W / 2, nameY + nameLines.length * 15 + 4)
          }
        })

        // ── Footer ──
        const fy = PH - FOOTER_H
        ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.font = "italic 400 11px Lato"; ctx.textAlign = "center"
        ctx.fillText("*Tertakluk kepada perubahan tanpa notis awal", CW / 2, fy + 12)
        ctx.fillStyle = goldRgba(0.38); ctx.font = "400 11px Lato"
        ctx.fillText(`${bulanLabel}  •  Biro Pendidikan Dan Dakwah`, CW / 2, fy + 24)

        if (pdfPageCount > 0) pdf.addPage("a4", "landscape")
        pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 297, 210)
        pdfPageCount++
      }
    }

    const namaFail = `Jadual_WA_${bulanLabel.replace(/\s/g, "_")}.pdf`
    const blobUrl = pdf.output("bloburl")
    const pages = await renderPdfKeImej(pdf.output("arraybuffer"))
    setPraState({ url: blobUrl, namaFail, pages })
  } catch (err) {
    console.error("Ralat jana jadual WA:", err)
    notis(`Ralat: ${err?.message || String(err)}`)
  } finally {
    setWaLoading(false)
  }
}

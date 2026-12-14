import { getNamaProgram } from "../program.js"
import { importSelamat } from "../../importSelamat.js"
import { renderPdfKeImej } from "./pdfImej.js"
import { tarikhKeISO } from "../tarikh.js"

export async function janaJadualCetak(ctx) {
  const { bulanAktif, cetakLoading, data, notis, semPenceramah, setCetakLoading, setPraState } = ctx
  if (!data || !bulanAktif || cetakLoading) return
  setCetakLoading(true)
  let container = null
  try {
    const MASA = { Duha: "9:00am–10:30am", Jumaat: "12:30pm – waktu Jumaat" }
    const MASA_KHAS = { "Khamis|Duha": "10:00am–12:00pm" }
    const PANDUAN = {
      Subuh: "Selepas Subuh hingga waktu Isyrak",
      Duha: "9:00am hingga 10:30am (Selasa & Rabu) · 10:00am hingga 12:00pm (Khamis)",
      Jumaat: "12:30pm hingga waktu Jumaat",
      Maghrib: "Selepas Maghrib hingga waktu Isya'",
    }
    const WAKTU_C = { Subuh: "#4338ca", Duha: "#d97706", Asar: "#ea580c", Jumaat: "#16a34a", Maghrib: "#b91c1c", Isyak: "#7c3aed" }
    const WAKTU_ORD = ["Subuh", "Duha", "Asar", "Jumaat", "Maghrib", "Isyak"]

    const [yr, mo] = bulanAktif.bulan.split("-").map(Number)
    const dayMap = {}
    data.minggu.forEach(m => m.slots.forEach(s => {
      if (!s.tarikh || s.kewanganSahaja) return
      const iso = tarikhKeISO(s.tarikh, bulanAktif.bulan)
      if (!iso) return
      const d = new Date(iso + "T00:00:00").getDate()
      if (!dayMap[d]) dayMap[d] = []
      dayMap[d].push(s)
    }))
    Object.values(dayMap).forEach(arr => arr.sort((a, b) => WAKTU_ORD.indexOf(a.waktu) - WAKTU_ORD.indexOf(b.waktu)))

    const firstDow = new Date(yr, mo - 1, 1).getDay()
    const daysInMonth = new Date(yr, mo, 0).getDate()
    const cells = [...Array(firstDow).fill(null)]
    for (let d = 1; d <= daysInMonth; d++) cells.push(d)
    while (cells.length % 7) cells.push(null)
    const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))

    // A2 landscape — Islamik Elegan
    const S = {
      thPad:       "11px 6px",
      thFont:      "16pt",
      cellPad:     "5px",
      dateFont:    "19pt",
      dateMB:      "5px",
      nameFont:    "16pt",
      topicFont:   "13pt",
      waktuFont:   "14pt",
      masaFont:    "12pt",
      slotMB:      "3px",
      emptyH:      "30px",
      slotHdrPad:  "4px 8px",
      slotBodyPad: "5px 8px 6px 8px",
      hdrMB:       "10px",
      hdrFont:     "25pt",
      logoSize:    "110px",
      contPad:     "16px 22px",
    }

    // Preload logo sebagai dataURL supaya html2canvas boleh render tanpa CORS
    const logoDataUrl = await new Promise(resolve => {
      const img = new Image()
      img.onload = () => {
        const c = document.createElement("canvas")
        c.width = img.naturalWidth; c.height = img.naturalHeight
        c.getContext("2d").drawImage(img, 0, 0)
        try { resolve(c.toDataURL("image/png")) } catch { resolve("") }
      }
      img.onerror = () => resolve("")
      img.src = "/logo-masjid.jpg"
    })

    // Preload gambar penceramah sebagai dataURL (sama teknik, elak CORS html2canvas)
    const gambarCache = {}
    const pImgToDataUrl = url => new Promise(resolve => {
      const img = new Image(); img.crossOrigin = "anonymous"
      img.onload = () => {
        const c = document.createElement("canvas")
        c.width = img.naturalWidth; c.height = img.naturalHeight
        const pc2 = c.getContext("2d")
        pc2.fillStyle = "#ffffff"; pc2.fillRect(0, 0, c.width, c.height)
        pc2.drawImage(img, 0, 0)
        // Kesan & padamkan latar hitam: sampel 3 sudut gambar
        const id = pc2.getImageData(0, 0, c.width, c.height)
        const d = id.data, W4 = c.width * 4
        const c0=d[0]+d[1]+d[2], c1=d[W4-4]+d[W4-3]+d[W4-2]
        const c2=d[(c.height-1)*W4]+d[(c.height-1)*W4+1]+d[(c.height-1)*W4+2]
        if ((c0+c1+c2)/9 < 40) {
          for (let i = 0; i < d.length; i += 4) {
            if (0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2] < 50) {
              d[i]=255; d[i+1]=255; d[i+2]=255
            }
          }
          pc2.putImageData(id, 0, 0)
        }
        try { resolve(c.toDataURL("image/jpeg", 0.85)) } catch { resolve("") }
      }
      img.onerror = () => resolve("")
      img.src = url
    })
    const uniqueNama = [...new Set(Object.values(dayMap).flat().map(s => s.penceramah).filter(Boolean))]
    await Promise.all(uniqueNama.map(async nama => {
      const pObj = semPenceramah.find(p => p.nama === nama)
      if (pObj?.gambar_url) {
        const du = await pImgToDataUrl(pObj.gambar_url)
        if (du) gambarCache[nama] = du
      }
    }))

    // Lebar lajur dinamik — ikut bilangan slot maksimum bagi setiap hari seminggu
    const maxSlotsPerDow = Array(7).fill(0)
    weeks.forEach(week => week.forEach((d, dow) => {
      if (d) maxSlotsPerDow[dow] = Math.max(maxSlotsPerDow[dow], (dayMap[d] || []).length)
    }))
    // Berat: hari tiada slot = 0.6, 1 slot = 1.0, 2 slot = 1.6, 3+ = 2.1
    const colWeights = maxSlotsPerDow.map(n => n === 0 ? 0.6 : n === 1 ? 1.0 : n === 2 ? 1.6 : 2.1)
    const totalColW = colWeights.reduce((a, b) => a + b, 0)
    const colGroupHtml = colWeights.map(w => `<col style="width:${(w / totalColW * 100).toFixed(2)}%">`).join("")

    const DAYS = ["AHAD", "ISNIN", "SELASA", "RABU", "KHAMIS", "JUMAAT", "SABTU"]
    const dayHdr = DAYS.map((d, i) => {
      const [bg, bgDark] = i === 5 ? ["#166534","#0f3d20"] : i === 0 ? ["#7c1d1d","#4a0f0f"] : ["#1e3a5f","#0f1f35"]
      return `<th style="background:linear-gradient(180deg,${bg} 0%,${bgDark} 100%);color:#fff;font-size:${S.thFont};font-weight:800;padding:${S.thPad};text-align:center;letter-spacing:1.5px;border:1.5px solid #c9a227">${d}</th>`
    }).join("")

    const weekHtml = weeks.map(week => {
      const tds = week.map(d => {
        if (!d) return `<td style="background:#f5f3ee;border:1.5px solid #c9a227"></td>`
        const slots = dayMap[d] || []
        const dow = new Date(yr, mo - 1, d).getDay()
        const DAY_BG    = ["#fff7f7","#eff6ff","#faf5ff","#fff7ed","#f0fdfa","#f0fdf4","#fefce8"]
        const DAY_COLOR = ["#7c1d1d","#1d4ed8","#7c3aed","#c2410c","#0f766e","#166534","#a16207"]
        const dateBg    = DAY_BG[dow]
        const dateColor = DAY_COLOR[dow]
        const sHtml = slots.map(s => {
          const c = WAKTU_C[s.waktu] || "#475569"
          const masaLabel = s.waktu === "Duha" ? (MASA_KHAS[s.hari + "|" + s.waktu] || MASA[s.waktu] || "") : ""
          const isTangguh = !!s.ditangguhJadual
          const isProgramRasmi = !!s.programRasmi || (s.jenisProgram || "").startsWith("Program ")

          if (isProgramRasmi) {
            const namaProgram = s.penceramah ? `<div style="font-size:${S.nameFont};font-weight:700;color:#4a1d96;line-height:1.45;overflow-wrap:break-word;word-break:break-word">${s.penceramah}</div>` : ""
            const huraian = s.pengisian ? `<div style="font-size:${S.topicFont};color:#6b21a8;margin-top:3px;line-height:1.4;overflow-wrap:break-word;word-break:break-word">${s.pengisian}</div>` : ""
            const nota = s.notaProgram ? `<div style="font-size:9pt;color:#6b21a8;font-style:italic;margin-top:3px;line-height:1.4;overflow-wrap:break-word">${s.notaProgram}</div>` : ""
            return `<div style="border:1px solid #d8b4fe;border-left:5px solid #7e22ce;border-radius:0 5px 5px 0;margin-bottom:${S.slotMB};overflow:hidden;background:#faf5ff">
              <div style="padding:${S.slotHdrPad};border-bottom:1px solid #e9d5ff">
                <span style="font-size:${S.waktuFont};font-weight:800;color:#7e22ce">★ ${getNamaProgram(s).toUpperCase()}</span>
              </div>
              <div style="padding:${S.slotBodyPad}">${namaProgram}${huraian}${nota}</div>
            </div>`
          }

          const namaAsal = s.penceramah || ""
          const nama = namaAsal ? `<div style="font-size:${S.nameFont};font-weight:700;color:${isTangguh ? "#b91c1c" : "#1e293b"};line-height:1.45;overflow-wrap:break-word;word-break:break-word">${namaAsal}</div>` : ""
          const topik = s.pengisian ? `<div style="font-size:${S.topicFont};color:#64748b;margin-top:3px;line-height:1.4;overflow-wrap:break-word;word-break:break-word">${s.pengisian}</div>` : ""
          const tangguhBadge = isTangguh ? `<div style="display:inline-block;font-size:${S.waktuFont};font-weight:700;color:#b91c1c;background:#fee2e2;border-radius:3px;padding:3px 8px;margin-top:4px">✕ DITANGGUHKAN</div>` : ""
          const tangguhNota = (isTangguh && s.ganti) ? `<div style="font-size:${S.topicFont};color:#b91c1c;font-style:italic;margin-top:3px;line-height:1.4;overflow-wrap:break-word">${s.ganti}</div>` : ""
          const borderColor = isTangguh ? "#b91c1c" : c
          const gambarDataUrl = gambarCache[namaAsal]
          const photoHtml = gambarDataUrl
            ? `<img src="${gambarDataUrl}" style="width:52px;height:52px;border-radius:50%;object-fit:cover;flex-shrink:0;border:2px solid ${borderColor};margin-top:1px">`
            : ""
          const bodyInner = gambarDataUrl
            ? `<div style="display:flex;align-items:flex-start;gap:7px">${photoHtml}<div style="flex:1;min-width:0">${nama}${topik}${tangguhBadge}${tangguhNota}</div></div>`
            : `${nama}${topik}${tangguhBadge}${tangguhNota}`
          return `<div style="border:1px solid #e2e8f0;border-left:5px solid ${borderColor};border-radius:0 5px 5px 0;margin-bottom:${S.slotMB};overflow:hidden;background:${isTangguh ? "#fff5f5" : "white"}">
            <div style="padding:${S.slotHdrPad};display:flex;align-items:center;gap:7px;border-bottom:1px solid #f1f5f9">
              <span style="font-size:${S.waktuFont};font-weight:800;color:${borderColor};text-transform:uppercase">${getNamaProgram(s)}</span>
              ${masaLabel ? `<span style="font-size:${S.masaFont};color:#94a3b8">${masaLabel}</span>` : ""}
            </div>
            <div style="padding:${S.slotBodyPad}">${bodyInner}</div>
          </div>`
        }).join("")
        return `<td style="border:1.5px solid #c9a227;vertical-align:top;padding:${S.cellPad};background:${dateBg}">
          <div style="display:inline-block;font-size:${S.dateFont};font-weight:900;color:${dateColor};line-height:1;margin-bottom:${S.dateMB};padding-bottom:3px;border-bottom:2.5px solid ${dateColor}">${d}</div>
          ${sHtml}
        </td>`
      }).join("")
      return `<tr>${tds}</tr>`
    }).join("")

    const legendaHtml = Object.entries(WAKTU_C).filter(([w]) => PANDUAN[w]).map(([w, c]) =>
      `<div style="display:flex;align-items:center;gap:7px"><div style="width:4px;height:18px;border-radius:2px;background:${c};flex-shrink:0"></div><span style="font-size:10pt;color:#475569"><b style="color:${c}">${w}</b> — ${PANDUAN[w]}</span></div>`
    ).join("")

    const cornerTL = `<svg width="65" height="65" viewBox="0 0 65 65" xmlns="http://www.w3.org/2000/svg"><path d="M5 5 L5 38 L10 38 L10 10 L38 10 L38 5 Z" fill="#c9a227"/><path d="M14 14 L14 30 L19 30 L19 19 L30 19 L30 14 Z" fill="#c9a227" opacity="0.55"/><circle cx="5" cy="5" r="4" fill="#c9a227"/></svg>`
    const cornerTR = `<svg width="65" height="65" viewBox="0 0 65 65" xmlns="http://www.w3.org/2000/svg"><path d="M60 5 L60 38 L55 38 L55 10 L27 10 L27 5 Z" fill="#c9a227"/><path d="M51 14 L51 30 L46 30 L46 19 L35 19 L35 14 Z" fill="#c9a227" opacity="0.55"/><circle cx="60" cy="5" r="4" fill="#c9a227"/></svg>`
    const cornerBL = `<svg width="65" height="65" viewBox="0 0 65 65" xmlns="http://www.w3.org/2000/svg"><path d="M5 60 L5 27 L10 27 L10 55 L38 55 L38 60 Z" fill="#c9a227"/><path d="M14 51 L14 35 L19 35 L19 46 L30 46 L30 51 Z" fill="#c9a227" opacity="0.55"/><circle cx="5" cy="60" r="4" fill="#c9a227"/></svg>`
    const cornerBR = `<svg width="65" height="65" viewBox="0 0 65 65" xmlns="http://www.w3.org/2000/svg"><path d="M60 60 L60 27 L55 27 L55 55 L27 55 L27 60 Z" fill="#c9a227"/><path d="M51 51 L51 35 L46 35 L46 46 L35 46 L35 51 Z" fill="#c9a227" opacity="0.55"/><circle cx="60" cy="60" r="4" fill="#c9a227"/></svg>`
    const logoEl = logoDataUrl
      ? `<img src="${logoDataUrl}" style="width:${S.logoSize};height:${S.logoSize};object-fit:contain;flex-shrink:0;border-radius:50%;border:4px solid #c9a227;background:white;padding:4px;box-sizing:border-box">`
      : `<div style="width:${S.logoSize};flex-shrink:0"></div>`

    const innerHtml = `
      <div style="position:absolute;top:10px;left:10px;pointer-events:none">${cornerTL}</div>
      <div style="position:absolute;top:10px;right:10px;pointer-events:none">${cornerTR}</div>
      <div style="position:absolute;bottom:10px;left:10px;pointer-events:none">${cornerBL}</div>
      <div style="position:absolute;bottom:10px;right:10px;pointer-events:none">${cornerBR}</div>
      <div style="background:linear-gradient(135deg,#0f1f35 0%,#1e3a5f 60%,#2a4f7a 100%);padding:22px 32px;border-top:4px solid #c9a227;border-bottom:4px solid #c9a227;display:flex;align-items:center;gap:24px;margin-bottom:${S.hdrMB}">
        ${logoEl}
        <div style="flex:1;text-align:center">
          <div style="font-size:11pt;color:#c9a227;letter-spacing:6px;text-transform:uppercase;margin-bottom:6px">Jadual Kuliah Bulanan</div>
          <div style="font-size:${S.hdrFont};font-weight:900;color:#ffffff;letter-spacing:2px;line-height:1.1;text-transform:uppercase">${data.masjid}</div>
          <div style="width:200px;height:2px;background:linear-gradient(90deg,transparent,#c9a227,transparent);margin:8px auto"></div>
          <div style="font-size:18pt;color:#ffffff;font-weight:900;letter-spacing:3px;margin-bottom:4px">${bulanAktif.label.toUpperCase()}</div>
          <div style="font-size:10pt;color:rgba(201,162,39,0.85);letter-spacing:1.5px;text-transform:uppercase">Biro Pendidikan dan Dakwah</div>
        </div>
        <div style="width:${S.logoSize};flex-shrink:0"></div>
      </div>
      <div style="flex:1;min-height:0;overflow:hidden">
        <table style="width:100%;height:100%;border-collapse:collapse;table-layout:fixed"><colgroup>${colGroupHtml}</colgroup><thead><tr>${dayHdr}</tr></thead><tbody>${weekHtml}</tbody></table>
      </div>
      <div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;border-top:2px solid #c9a227;padding-top:8px">
        <div style="display:flex;gap:20px;flex-wrap:wrap;align-items:center">${legendaHtml}</div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-size:10pt;color:#64748b;letter-spacing:0.3px;white-space:nowrap">Disediakan Oleh Biro Pendidikan dan Dakwah MPS</div>
          <div style="font-size:9pt;color:#94a3b8;font-style:italic;white-space:nowrap;margin-top:2px">*Jadual ini tertakluk kepada perubahan tanpa notis awal.</div>
        </div>
      </div>
    `

    // A2 landscape = 594mm × 420mm = 2245px × 1587px @ 96dpi
    const CONT_W = 2245
    const MAX_H = 1587
    container = document.createElement("div")
    container.style.cssText = `position:fixed;top:0;left:0;width:${CONT_W}px;z-index:-9999;background:white;overflow:visible;pointer-events:none`
    document.body.appendChild(container)
    container.innerHTML = `<div class="_jkcetak" style="position:relative;width:${CONT_W}px;background:#fff;font-family:Arial,sans-serif;padding:${S.contPad};box-sizing:border-box;border:3px solid #c9a227;display:flex;flex-direction:column">${innerHtml}</div>`
    await new Promise(r => setTimeout(r, 300))

    const el = container.querySelector("._jkcetak")
    if (!el) throw new Error("Element not found")

    // Jika konten lebih pendek dari MAX_H, stretch jadual penuhi halaman
    if (el.scrollHeight <= MAX_H) {
      el.style.height = MAX_H + "px"
      el.style.overflow = "hidden"
      await new Promise(r => setTimeout(r, 100))
    }

    // Render canvas terus — jangan guna html2pdf (ia paginate automatik)
    const { default: html2canvas } = await importSelamat(() => import("html2canvas"))
    const canvas = await html2canvas(el, {
      scale: 1.5,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      windowWidth: CONT_W,
      width: CONT_W,
    })

    // Paksa imej isi penuh 1 halaman A2 landscape (594 × 420 mm)
    const { jsPDF } = await importSelamat(() => import("jspdf"))
    const namaFail = `Jadual_Kuliah_${bulanAktif.label.replace(/\s/g, "_")}.pdf`
    const pdf = new jsPDF({ unit: "mm", format: "a2", orientation: "landscape" })
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 594, 420)
    const blobUrl = URL.createObjectURL(pdf.output("blob"))

    document.body.removeChild(container)

    const resp = await fetch(blobUrl)
    const arrayBuffer = await resp.arrayBuffer()
    const pages = await renderPdfKeImej(arrayBuffer)
    setPraState({ url: blobUrl, namaFail, pages })
  } catch (err) {
    console.error("Ralat jana PDF:", err)
    notis("Ralat semasa menjana PDF. Sila cuba lagi.")
    container?.remove()
  } finally {
    setCetakLoading(false)
  }
}

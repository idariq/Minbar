import { getNamaProgram, pastikanFontPoster } from "../program.js"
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

    await pastikanFontPoster()
    const NAVY = "#14305a", GOLD = "#c9a227"
    const PIL_PENDEK = { "Kuliah Subuh": "Subuh", "Kuliah Duha": "Duha", "Kuliah Asar": "Asar", "Kuliah Maghrib": "Maghrib", "Kuliah Isyak": "Isyak", "Tazkirah Jumaat": "Tazkirah" }
    const esc = t => String(t ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]))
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

    // Lebar lajur — ikut bilangan slot maksimum bagi setiap hari seminggu (lembut supaya lajur tidak terlalu tidak seimbang)
    const maxSlotsPerDow = Array(7).fill(0)
    weeks.forEach(week => week.forEach((d, dow) => {
      if (d) maxSlotsPerDow[dow] = Math.max(maxSlotsPerDow[dow], (dayMap[d] || []).length)
    }))
    const colWeights = maxSlotsPerDow.map(n => n === 0 ? 0.7 : n === 1 ? 1.0 : n === 2 ? 1.25 : 1.45)
    const gridCols = colWeights.map(w => `minmax(0,${w}fr)`).join(" ")
    const DAYS = ["AHAD", "ISNIN", "SELASA", "RABU", "KHAMIS", "JUMAAT", "SABTU"]

    const avatarKosong = c => `<svg viewBox="0 0 48 48" style="width:100%;height:100%"><rect width="48" height="48" fill="${c}"/><circle cx="24" cy="18" r="8.5" fill="#fff" opacity=".92"/><path d="M6 48c1-11 9-17 18-17s17 6 18 17z" fill="#fff" opacity=".92"/></svg>`

    // Bina HTML satu halaman. F = faktor skala (kandungan sel sahaja; pengepala & kaki tetap)
    const binaHalaman = (weeksSub, F, nomorHalaman, jumlahHalaman) => {
      const u = v => `${(v * F).toFixed(2)}px`
      const th = DAYS.map((x, i) => `<div style="background:linear-gradient(180deg,${i === 5 ? "#22875a,#14583a" : "#14305a,#0c1e3b"});color:#fff;font-weight:900;font-size:24px;letter-spacing:6px;text-align:center;padding:9px 0;border-radius:6px 6px 0 0;border-bottom:3px solid ${GOLD}">${x}</div>`).join("")

      const cellsHtml = weeksSub.flat().map((d, idx) => {
        const dow = idx % 7
        const jm = dow === 5
        if (!d) return `<div style="background:repeating-linear-gradient(135deg,#f6f1e4 0 10px,#f9f5ea 10px 20px);border:1.5px dashed #e6dcc0;border-radius:6px;min-height:40px"></div>`
        const slots = dayMap[d] || []
        const sHtml = slots.map((sl, si) => {
          const c = WAKTU_C[sl.waktu] || "#475569"
          const isTangguh = !!sl.ditangguhJadual
          const isRasmi = !!sl.programRasmi || (sl.jenisProgram || "").startsWith("Program ")
          const pad = si === 0 ? `padding-right:${u(54)};` : ""
          if (isRasmi) {
            return `<div style="margin-top:${u(6)};border:2px solid ${GOLD};border-radius:8px;background:linear-gradient(135deg,#fff8dc,#fff);padding:${u(6)} ${u(10)};${pad}">
              <div style="font-weight:900;font-size:${u(17)};letter-spacing:2px;color:#8a6a0a;line-height:1.25">★ ${esc(getNamaProgram(sl).toUpperCase())}</div>
              ${sl.penceramah ? `<div style="font-family:'Playfair Display',serif;font-weight:700;font-size:${u(20)};color:#10213f;margin-top:2px;line-height:1.2;overflow-wrap:anywhere">${esc(sl.penceramah)}</div>` : ""}
              ${sl.pengisian ? `<div style="font-size:${u(16)};color:#6b21a8;margin-top:2px;line-height:1.3;overflow-wrap:anywhere">${esc(sl.pengisian)}</div>` : ""}
              ${sl.notaProgram ? `<div style="font-size:${u(15)};color:#6b21a8;font-style:italic;margin-top:2px;line-height:1.3;overflow-wrap:anywhere">${esc(sl.notaProgram)}</div>` : ""}
            </div>`
          }
          const nm = sl.penceramah || ""
          const prog = getNamaProgram(sl)
          const pil = (PIL_PENDEK[prog] || prog).toUpperCase()
          const masa = sl.waktu === "Duha" ? (MASA_KHAS[sl.hari + "|" + sl.waktu] || MASA[sl.waktu] || "") : ""
          const foto = gambarCache[nm]
          const cc = isTangguh ? "#b91c1c" : c
          const av = `<div style="flex:0 0 ${u(54)};width:${u(54)};height:${u(54)};border-radius:50%;border:${u(3)} solid ${GOLD};overflow:hidden;box-sizing:border-box;background:${cc}">${foto ? `<img src="${foto}" style="width:100%;height:100%;object-fit:cover;display:block">` : avatarKosong(cc)}</div>`
          const bd = isTangguh ? `<span style="background:#fee2e2;color:#b91c1c;font-weight:900;font-size:${u(13)};padding:${u(2)} ${u(7)};border-radius:8px;letter-spacing:1px">DITANGGUHKAN</span>` : ""
          return `<div style="display:flex;gap:${u(9)};align-items:center;padding:${u(5)} 0;${pad}border-bottom:1.5px dotted #d9ceb0">
            ${av}
            <div style="min-width:0;flex:1">
              ${nm ? `<div style="font-weight:900;font-size:${u(21)};line-height:1.15;color:${isTangguh ? "#b91c1c" : "#10213f"};${isTangguh ? "text-decoration:line-through;" : ""}overflow-wrap:anywhere">${esc(nm)}</div>` : ""}
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:${u(3)} ${u(7)};margin-top:${u(3)}">
                <span style="background:${cc};color:#fff;font-weight:900;font-size:${u(15)};letter-spacing:1.2px;padding:${u(2)} ${u(8)};border-radius:${u(9)};white-space:nowrap">${esc(pil)}</span>
                ${masa ? `<span style="font-size:${u(16)};color:#4b5563;font-weight:700;white-space:nowrap">${esc(masa)}</span>` : ""}
                ${bd}
              </div>
              ${sl.pengisian ? `<div style="font-size:${u(16)};color:#3f4a5e;font-style:italic;line-height:1.25;margin-top:${u(2)};overflow-wrap:anywhere">${esc(sl.pengisian)}</div>` : ""}
              ${isTangguh && sl.ganti ? `<div style="font-size:${u(15)};color:#b91c1c;font-style:italic;margin-top:2px;overflow-wrap:anywhere">${esc(sl.ganti)}</div>` : ""}
            </div>
          </div>`
        }).join("")
        return `<div style="position:relative;background:${jm ? "#f2f9f4" : "#fff"};border:1.5px solid ${jm ? "#cfe5d6" : "#e6dcc0"};border-radius:6px;padding:${u(6)} ${u(10)} ${u(8)};box-sizing:border-box;min-width:0">
          <div style="position:absolute;right:${u(12)};top:${u(5)};font-family:'Playfair Display',serif;font-weight:900;font-size:${u(46)};line-height:1;color:${jm ? "#14583a" : NAVY}">${d}</div>
          ${sHtml}
        </div>`
      }).join("")

      const progAda = [...new Set(Object.values(dayMap).flat().map(sl => sl.waktu))].filter(w => WAKTU_C[w])
      const legenda = WAKTU_ORD.filter(w => progAda.includes(w)).map(w => {
        const nama = { Subuh: "Kuliah Subuh", Duha: "Kuliah Duha", Asar: "Kuliah Asar", Jumaat: "Tazkirah Jumaat", Maghrib: "Kuliah Maghrib", Isyak: "Kuliah Isyak" }[w]
        return `<div style="display:flex;align-items:center;gap:9px;font-size:16px;color:#4b5563"><i style="width:14px;height:14px;border-radius:50%;background:${WAKTU_C[w]};display:block;flex:0 0 14px"></i><b style="color:#10213f">${nama}</b>${PANDUAN[w] ? `<span>${esc(PANDUAN[w])}</span>` : ""}</div>`
      }).join("")

      const logoEl = logoDataUrl
        ? `<img src="${logoDataUrl}" style="position:absolute;left:44px;top:23px;width:150px;height:150px;border-radius:50%;border:5px solid ${GOLD};background:#fff;object-fit:cover;box-sizing:border-box">`
        : ""
      const labelBulan = bulanAktif.label.toUpperCase() + (jumlahHalaman > 1 ? `  ·  ${nomorHalaman}/${jumlahHalaman}` : "")
      return `<div class="_jkcetak" style="position:relative;width:2245px;height:1587px;overflow:hidden;background:#fbf8f1;font-family:'Lato',Arial,sans-serif;color:#10213f;box-sizing:border-box;display:flex;flex-direction:column;padding:236px 44px 38px">
        <div style="position:absolute;inset:14px;border:3px solid ${GOLD};border-radius:4px;pointer-events:none"></div>
        <div style="position:absolute;inset:26px;border:1px solid rgba(201,162,39,.5);border-radius:3px;pointer-events:none"></div>
        <div style="position:absolute;left:26px;right:26px;top:26px;height:196px;background:linear-gradient(120deg,#0a1830 0%,#13294f 55%,#1d3d70 100%);display:flex;align-items:center;justify-content:center;border-bottom:4px solid ${GOLD}">
          <div style="position:absolute;inset:0;background-image:radial-gradient(circle at 20px 20px,rgba(201,162,39,.18) 1.5px,transparent 2px);background-size:40px 40px;opacity:.7"></div>
          ${logoEl}
          <div style="text-align:center;position:relative">
            <div style="font-size:21px;letter-spacing:12px;color:#e6c04f;font-weight:700">JADUAL KULIAH BULANAN</div>
            <div style="font-family:'Playfair Display',serif;font-size:${jumlahHalaman > 1 ? 82 : 92}px;font-weight:900;line-height:1.05;margin:2px 0 4px;color:#e6c04f;letter-spacing:4px">${esc(labelBulan)}</div>
            <div style="font-family:'Playfair Display',serif;font-size:26px;color:#fff;font-style:italic;font-weight:700">${esc(data.masjid)} <span style="color:${GOLD};margin:0 8px">·</span> Biro Pendidikan dan Dakwah</div>
          </div>
          <div style="position:absolute;right:44px;top:23px;width:150px;height:150px"><div style="width:112px;height:150px;margin-left:19px;border:4px solid ${GOLD};border-radius:56px 56px 4px 4px/80px 80px 4px 4px;background:radial-gradient(circle at 50% 40%,rgba(201,162,39,.35),transparent 70%);box-sizing:border-box"></div></div>
        </div>
        <div style="display:grid;grid-template-columns:${gridCols};gap:6px;margin-bottom:6px">${th}</div>
        <div class="_jkgrid" style="flex:1;min-height:0;overflow:hidden;display:grid;grid-template-columns:${gridCols};grid-auto-rows:auto;gap:6px;align-content:stretch">${cellsHtml}</div>
        <div style="height:96px;flex:0 0 96px;margin-top:10px;border-top:3px solid ${GOLD};display:flex;align-items:center;justify-content:space-between;padding-top:8px">
          <div style="display:flex;gap:6px 36px;flex-wrap:wrap;max-width:1500px">${legenda}</div>
          <div style="text-align:right;font-size:17px;color:#4b5563"><div>Disediakan oleh Biro Pendidikan dan Dakwah MPS</div><div style="font-size:15px;color:#6b7280;font-style:italic;margin-top:3px">*Jadual ini tertakluk kepada perubahan tanpa notis awal.</div></div>
        </div>
      </div>`
    }

    // A2 landscape = 594mm × 420mm = 2245px × 1587px @ 96dpi
    container = document.createElement("div")
    container.style.cssText = "position:fixed;top:0;left:-10000px;width:2245px;z-index:-9999;background:white;overflow:visible;pointer-events:none"
    document.body.appendChild(container)
    const tunggu = ms => new Promise(r => setTimeout(r, ms))
    const lukis = async (weeksSub, F, no, jum) => {
      container.innerHTML = binaHalaman(weeksSub, F, no, jum)
      await tunggu(120)
      const g = container.querySelector("._jkgrid")
      return { perlu: g.scrollHeight, ada: g.clientHeight }
    }
    // Cari skala terbesar (<=1) supaya semua baris muat dalam satu halaman — kandungan tidak dipotong/terherot
    const cariSkala = async (weeksSub, no, jum) => {
      let F = 1
      for (let i = 0; i < 6; i++) {
        const r = await lukis(weeksSub, F, no, jum)
        if (r.perlu <= r.ada + 2) return F
        F = Math.max(0.35, F * (r.ada / r.perlu) * 0.985)
      }
      return F
    }
    const SKALA_MIN = 0.85
    let halaman = [weeks]
    let skala = [await cariSkala(weeks, 1, 1)]
    if (skala[0] < SKALA_MIN && weeks.length >= 4) {
      // Terlalu padat untuk satu halaman: pecah kepada 2 halaman A2 supaya teks kekal besar
      const sep = Math.ceil(weeks.length / 2)
      halaman = [weeks.slice(0, sep), weeks.slice(sep)]
      skala = []
      for (let i = 0; i < halaman.length; i++) skala.push(await cariSkala(halaman[i], i + 1, halaman.length))
    }

    const { default: html2canvas } = await importSelamat(() => import("html2canvas"))
    const { jsPDF } = await importSelamat(() => import("jspdf"))
    const namaFail = `Jadual_Kuliah_${bulanAktif.label.replace(/\s/g, "_")}.pdf`
    const pdf = new jsPDF({ unit: "mm", format: "a2", orientation: "landscape" })
    for (let i = 0; i < halaman.length; i++) {
      await lukis(halaman[i], skala[i], i + 1, halaman.length)
      const el = container.querySelector("._jkcetak")
      const canvas = await html2canvas(el, { scale: 1.5, useCORS: true, logging: false, backgroundColor: "#ffffff", windowWidth: 2245, width: 2245, height: 1587 })
      if (i > 0) pdf.addPage("a2", "landscape")
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 594, 420)
    }
    const blobUrl = URL.createObjectURL(pdf.output("blob"))
    document.body.removeChild(container)
    container = null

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

import { formatTarikh, tarikhKeISO } from "../tarikh.js"
import { hitungAgihanInfo, pecahBaki } from "../agihan.js"
import { adaLejar, kiraLejar } from "../lejar.js"
import { tambahBahagianHelwaPdf } from "../helwa.js"
import { importSelamat } from "../../importSelamat.js"
import { renderPdfKeImej } from "./pdfImej.js"

export async function janaLaporanPDF(ctx) {
  const { autoAnjakan, baki, bakiLaluTotal, bulanAktif, data, laporanLoading, notis, semuaSlot, setLaporanLoading, setPraLaporanState, totalAgihan, totalDibayar, totalGanjak } = ctx
  if (!data || !bulanAktif || laporanLoading) return
  autoAnjakan()
  setLaporanLoading(true)
  try {
    const tarCetak = new Date().toLocaleDateString("ms-MY", { day: "2-digit", month: "long", year: "numeric" })
    const saguhatiTotal = semuaSlot.filter(s => s.sebenar).reduce((a, s) => a + (s.kadar || 0), 0)
    const sarapanTotal = semuaSlot.filter(s => s.sebenar).reduce((a, s) => a + (s.sarapan || 0), 0)

    const slotLaporan = semuaSlot.filter(s => !(s.penceramah || "").includes("Imam Bertugas"))

    // Compute anjakan links locally so PDF reflects tangguh status even without clicking "Kira Anjakan Auto"
    const anjakanMap = new Map()
    // slot Tangguh (id) -> slot gantian sebenar (objek) — untuk atribut kos gantian kepada
    // agihan ASAL tangguh tu (bukan agihan yang aktif pada tarikh gantian sebenar berlaku)
    const tangguhGantianSlot = new Map()
    {
      const _pbA = pecahBaki(data.bakiLalu)
      const flatAllA = []
      data.minggu.forEach(m => m.slots.forEach(s => {
        if ((!s.kadar && !s.programRasmi) || s.muslimat || s.ditangguhJadual) return
        flatAllA.push({ s, iso: tarikhKeISO(s.tarikh, bulanAktif?.bulan) || "z" })
      }))
      flatAllA.sort((a, b) => a.iso.localeCompare(b.iso))
      const _earA = new Set(flatAllA.filter(e => e.s.waktu === "Subuh" && !e.s.programRasmi).slice(0, _pbA.subuhSlot).map(e => e.s.id))
      const flatA = flatAllA.filter(e => !_earA.has(e.s.id))
      let cur = 0
      for (let p = 0; p < (data.agihan||[]).length; p++) {
        const bgt = ((data.agihan||[])[p].jumlah||0) + (p === 0 ? _pbA.selainTotal : 0)
        if (!bgt || cur >= flatA.length) continue
        let kum = 0, idxA = cur - 1
        for (let i = cur; i < flatA.length; i++) {
          if (flatA[i].s.programRasmi) break
          const kos = (flatA[i].s.kadar||0) + (flatA[i].s.sarapan||0)
          if (kum + kos <= bgt) { kum += kos; idxA = i } else break
        }
        if (idxA < cur) continue
        const tgSubuh = [], tgLain = []
        for (let i = cur; i <= idxA; i++) {
          const s = flatA[i].s
          if (s.status !== "Tangguh" || s.ganti !== "Tiada Pengganti") continue
          if (s.waktu === "Subuh") tgSubuh.push(s); else tgLain.push(s)
        }
        let extC = idxA + 1
        for (const ts of tgLain) {
          if (extC >= flatA.length) break
          const cs = flatA[extC].s
          anjakanMap.set(ts.id, { anjakanKe: `${formatTarikh(cs.tarikh)} ${cs.hari} ${cs.waktu}` })
          anjakanMap.set(cs.id, { anjakanDari: `${formatTarikh(ts.tarikh)} ${ts.hari} ${ts.waktu}` })
          tangguhGantianSlot.set(ts.id, cs)
          extC++
        }
        let sCari = idxA + 1
        for (const ts of tgSubuh) {
          for (let j = sCari; j < flatA.length; j++) {
            if (flatA[j].s.waktu === "Subuh") {
              const cs = flatA[j].s
              anjakanMap.set(ts.id, { anjakanKe: `${formatTarikh(cs.tarikh)} ${cs.hari} ${cs.waktu}` })
              anjakanMap.set(cs.id, { anjakanDari: `${formatTarikh(ts.tarikh)} ${ts.hari} ${ts.waktu}` })
              tangguhGantianSlot.set(ts.id, cs)
              sCari = j + 1; break
            }
          }
        }
        cur = extC
        while (cur < flatA.length && flatA[cur].s.programRasmi) cur++
      }
    }

    // Kira slot yang covered oleh agihan untuk kolum Peruntukan + label slot permulaan
    const eligibleSorted = slotLaporan
      .filter(s => s.kadar > 0 && !s.ditangguhJadual)
      .slice()
      .sort((a, b) => (tarikhKeISO(a.tarikh, bulanAktif?.bulan)||"").localeCompare(tarikhKeISO(b.tarikh, bulanAktif?.bulan)||""))
    // Pecahkan baki: Selain Subuh extend bajet agihan; Subuh earmark slot Subuh terawal
    const pb = pecahBaki(data.bakiLalu)
    // Baki Subuh (RM150): earmark untuk pb.subuhSlot slot Subuh terawal (kronologi), tanpa mengira agihan
    // "z" supaya slot tanpa tarikh susun SELEPAS tarikh sah, bukan sebelum
    const slotLaporanSorted = slotLaporan.slice().sort((a, b) =>
      (tarikhKeISO(a.tarikh, bulanAktif?.bulan)||"z").localeCompare(tarikhKeISO(b.tarikh, bulanAktif?.bulan)||"z"))
    const bakiSubuhIds = new Set(
      slotLaporanSorted.filter(s => s.waktu === "Subuh").slice(0, pb.subuhSlot).map(s => s.id)
    )

    // Kecualikan slot earmark Subuh dari jujukan agihan — elak pengiraan berganda
    // (jika tidak dikecualikan, agihan 2 akan "bayar" slot Subuh DAN baki juga bayar → agihan 2 lebih singkat)
    // Tangguh + Tiada Pengganti tak pernah dibayar — jangan biar ia makan bajet agihan. Tapi kos
    // gantian sebenar (anjakan) MESTI tetap dibayar — atribut kepada agihan yang aktif pada tarikh
    // tangguh ASAL (bukan tarikh gantian sebenar berlaku), dengan letak "proksi" kos gantian pada
    // kedudukan kronologi slot tangguh tu, dan buang slot gantian dari kedudukan sebenarnya supaya
    // tidak dikira dua kali.
    const gantianIds = new Set([...tangguhGantianSlot.values()].map(g => g.id))
    // proksi (id gantian) -> id tangguh asal — untuk kembalikan label "Agihan bermula"/pemisah
    // jadual ke kedudukan kronologi tangguh yang betul, bukan kedudukan gantian yang lewat
    const proksiIdKeTangguhId = new Map()
    const eligibleForSeq = eligibleSorted
      .filter(s => !bakiSubuhIds.has(s.id) && !gantianIds.has(s.id))
      .map(s => {
        if (s.status !== "Tangguh" || s.ganti !== "Tiada Pengganti") return s
        const gantian = tangguhGantianSlot.get(s.id)
        if (!gantian) return null
        proksiIdKeTangguhId.set(gantian.id, s.id)
        // kedudukan dalam array (untuk atribusi bajet) dah terkunci ikut tarikh tangguh asal —
        // tapi papar tarikh/hari GANTIAN sebenar supaya label "Bermula" bermakna (sesi sebenar)
        return { id: gantian.id, kadar: gantian.kadar, sarapan: gantian.sarapan, waktu: gantian.waktu, tarikh: gantian.tarikh, hari: gantian.hari }
      })
      .filter(Boolean)
    const { permulaan: slotPermulaanPdf, covered: coveredSeq, sisaSelepas: sisaSelepasPdf } = hitungAgihanInfo(data.agihan || [], eligibleForSeq, pb.selainTotal)
    // Baki yang tak habis dibelanjakan satu agihan bawa terus (cumulative) ke agihan seterusnya —
    // jadi hanya baki SELEPAS AGIHAN TERAKHIR yang jadi "Lebihan" sebenar (dibawa ke bulan depan)
    const surplusAgihan = (data.agihan || []).map((_, i) =>
      i === (data.agihan || []).length - 1 ? Math.max(0, sisaSelepasPdf[i] || 0) : 0)
    const getAgihanLabel = (a, idx) => {
      const sp = slotPermulaanPdf[idx]
      return sp ? `${formatTarikh(sp.tarikh)||sp.tarikh} ${sp.hari} ${sp.waktu}` : "—"
    }

    // Baki Selain Subuh (RM100): slot yang covered oleh baki — bandingkan agihan[0] sahaja
    // (bandingkan semua agihan menyebabkan agihan[1] turut shift, menandakan slot tambahan secara salah)
    const agihan0Slice = (data.agihan || []).slice(0, 1)
    const { covered: covA0Baki } = agihan0Slice.length ? hitungAgihanInfo(agihan0Slice, eligibleForSeq, pb.selainTotal) : { covered: new Set() }
    const { covered: covA0Base } = agihan0Slice.length ? hitungAgihanInfo(agihan0Slice, eligibleForSeq, 0) : { covered: new Set() }
    const bakiSaguhatiIds = new Set()
    if (pb.selainTotal > 0) {
      for (const s of eligibleForSeq) {
        if (covA0Baki.has(s.id) && !covA0Base.has(s.id)) bakiSaguhatiIds.add(s.id)
      }
      // Jika baki Selain Subuh belum diserap penuh oleh agihan (cth tiada agihan langsung),
      // earmark slot bukan-Subuh terawal supaya baki ditunjuk (+RM, "Dari Baki Bulan Lalu")
      let terpakai = 0
      for (const s of eligibleForSeq) if (bakiSaguhatiIds.has(s.id)) terpakai += (s.kadar||0)+(s.sarapan||0)
      let bakiSelainBaki = pb.selainTotal - terpakai
      for (const s of eligibleForSeq) {
        if (bakiSelainBaki <= 0) break
        if (s.waktu === "Subuh" || coveredSeq.has(s.id) || bakiSaguhatiIds.has(s.id)) continue
        const kos = (s.kadar||0)+(s.sarapan||0)
        if (kos > 0 && kos <= bakiSelainBaki) { bakiSaguhatiIds.add(s.id); bakiSelainBaki -= kos }
        else if (kos > bakiSelainBaki) break
      }
    }
    // Slot dianggap "covered" (Peruntukan) jika dalam jangkauan agihan+baki-selain ATAU earmark baki-subuh/baki-selain
    const coveredIds = new Set(coveredSeq)
    for (const id of bakiSubuhIds) coveredIds.add(id)
    for (const id of bakiSaguhatiIds) coveredIds.add(id)

    // Jana PDF sebenar dengan jsPDF + autoTable (baris tidak terpotong, header berulang)
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      importSelamat(() => import("jspdf")),
      importSelamat(() => import("jspdf-autotable"))
    ])
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
    const pageW = doc.internal.pageSize.getWidth()
    const mg = 10
    const cW = pageW - mg * 2
    let y = mg

    // Tajuk
    doc.setFont("helvetica", "bold")
    doc.setFontSize(13)
    doc.setTextColor(30, 58, 95)
    doc.text(data.masjid, mg, y); y += 4
    doc.setFontSize(8.5)
    doc.setFont("helvetica", "normal")
    doc.text("Biro Pendidikan — Laporan Sagu Hati Penceramah", mg, y); y += 3
    doc.setFontSize(7.5)
    doc.setTextColor(107, 114, 128)
    doc.text(`Tempoh: ${bulanAktif?.label}   |   Tarikh Cetak: ${tarCetak}`, mg, y); y += 2
    doc.setDrawColor(30, 58, 95); doc.setLineWidth(0.4)
    doc.line(mg, y, pageW - mg, y); y += 3

    // Badge
    doc.setFillColor(30, 58, 95)
    doc.roundedRect(pageW - mg - 32, mg - 1, 32, 6, 1, 1, "F")
    doc.setFontSize(7); doc.setTextColor(255, 255, 255)
    doc.text("LAPORAN KEWANGAN", pageW - mg - 16, mg + 3.5, { align: "center" })

    // Baki lalu
    doc.setFontSize(7.5); doc.setTextColor(124, 58, 237)
    doc.setFont("helvetica", "bold")
    const lj = adaLejar(data) ? kiraLejar(data, bulanAktif?.bulan) : null
    doc.text(lj ? "Baki Dibawa:" : "Baki Anjakan:", mg, y)
    doc.setTextColor(50, 50, 50); doc.setFont("helvetica", "normal")
    if (lj) doc.text(lj.bukaan < 0 ? `Tuntutan bulan lalu: RM ${-lj.bukaan}` : `Duit di tangan bulan lalu: RM ${lj.bukaan}`, mg + 22, y); else
    doc.text(`${data.bakiLalu.catatan||"—"}   Selain Subuh: ${data.bakiLalu.selainSubuhSet||0} slot (RM ${pecahBaki(data.bakiLalu).selainTotal})   Subuh: ${data.bakiLalu.subuhSet||0} slot (RM ${pecahBaki(data.bakiLalu).subuhTotal})   Jumlah: RM ${bakiLaluTotal}`, mg + 22, y); y += 3

    // Agihan
    const agihanTeks = lj ? ((data.terimaan||[]).length === 0 ? "Tiada rekod" : [...data.terimaan].sort((a, b) => (a.tarikh||"").localeCompare(b.tarikh||"")).map(t => `${formatTarikh(t.tarikh)}: RM ${t.jumlah}${lj.perTerima[t.id]?.ganti > 0 ? ` (ganti RM ${lj.perTerima[t.id].ganti})` : ""}`).join("   |   "))
      : (data.agihan||[]).length === 0 ? "Tiada rekod" : (data.agihan||[]).map((a, i) => `${getAgihanLabel(a, i)}: RM ${a.jumlah}`).join("   |   ")
    doc.setFontSize(7.5); doc.setTextColor(30, 58, 95); doc.setFont("helvetica", "bold")
    doc.text(lj ? "Terimaan:" : "Agihan Bendahari:", mg, y)
    doc.setTextColor(50, 50, 50); doc.setFont("helvetica", "normal")
    doc.text(agihanTeks, mg + 28, y); y += 3

    // Kad ringkasan
    const cards = [
      ["Baki Lalu", `RM ${bakiLaluTotal}`, [124, 58, 237]],
      [lj ? "Diterima" : "Diagihkan", `RM ${totalAgihan}`, [30, 58, 95]],
      ["Tersedia", `RM ${bakiLaluTotal+totalAgihan}`, [15, 118, 110]],
      ["Dibayar", `RM ${totalDibayar}`, [22, 163, 74]],
      lj ? ["Tuntutan", `RM ${lj.tuntutanAkhir}`, [217, 119, 6]] : ["Anjakan", `RM ${totalGanjak}`, [217, 119, 6]],
      ["Baki Akhir", `RM ${baki}`, baki >= 0 ? [15, 118, 110] : [220, 38, 38]],
    ]
    const cardW = cW / 6
    cards.forEach(([label, value, rgb], i) => {
      const x = mg + i * cardW
      doc.setDrawColor(226, 232, 240); doc.setFillColor(255, 255, 255)
      doc.roundedRect(x, y, cardW - 1.5, 8, 1, 1, "FD")
      doc.setFontSize(6.5); doc.setTextColor(107, 114, 128)
      doc.text(label, x + 2, y + 2.5)
      doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(...rgb)
      doc.text(value, x + 2, y + 6.5)
    })
    y += 11

    // Label seksyen jadual
    doc.setFillColor(30, 58, 95)
    doc.rect(mg, y, 2, 4.5, "F")
    doc.setFontSize(8); doc.setFont("helvetica", "bold"); doc.setTextColor(30, 58, 95)
    doc.text("Senarai Kuliah Bulanan", mg + 3.5, y + 3.5); y += 5

    // autoTable
    const namaPendek = (nama) => {
      if (!nama) return "—"
      const tanpaBin = nama.replace(/\s+bin(ti)?\s+.+$/i, "").trim()
      return tanpaBin.split(/\s+/).slice(0, 4).join(" ")
    }
    const tableRows = slotLaporan.map((s, i) => {
      const _sebenar = s.sebenar && (s.status === "Hadir" || s.status === "Ganti")
      const dibayar = _sebenar ? (s.kadar || 0) + (s.sarapan || 0) : 0
      const pengRingkas = s.pengisian ? s.pengisian.split(" – ")[0] : "—"
      const _perinciStatus = s.ganti && s.ganti !== "Tiada Pengganti" ? namaPendek(s.ganti)
        : s.status === "Tangguh" ? "Tiada Pengganti"
        : "—"
      const _notaBayaran = []
      const _am = anjakanMap.get(s.id) || {}
      if (s.anjakanKe || _am.anjakanKe) _notaBayaran.push(`Anjak: ${s.anjakanKe || _am.anjakanKe}`)
      if (s.anjakanDari || _am.anjakanDari) _notaBayaran.push(`Dari: ${s.anjakanDari || _am.anjakanDari}`)
      if (bakiSubuhIds.has(s.id)) _notaBayaran.push("Dari: Baki Subuh Bulan Lalu")
      if (bakiSaguhatiIds.has(s.id)) _notaBayaran.push("Dari: Baki Bulan Lalu")
      return [
        i + 1,
        formatTarikh(s.tarikh) || s.tarikh || "—",
        s.hari || "—",
        s.waktu,
        pengRingkas,
        namaPendek(s.penceramah),
        (s.anjakanDari || anjakanMap.get(s.id)?.anjakanDari) && s.kadar > 0 ? `+RM ${(s.kadar||0)+(s.sarapan||0)}`
          : (bakiSaguhatiIds.has(s.id) || bakiSubuhIds.has(s.id)) && s.kadar > 0 ? `+RM ${(s.kadar||0)+(s.sarapan||0)}`
          : coveredIds.has(s.id) && s.kadar > 0 ? `RM ${(s.kadar||0)+(s.sarapan||0)}` : "—",
        s.status || "—",
        _perinciStatus,
        _sebenar && s.kadar > 0 ? `RM ${s.kadar}` : "—",
        _sebenar && s.sarapan > 0 ? `RM ${s.sarapan}` : "—",
        _notaBayaran.join(" / ") || "—",
        dibayar > 0 ? `RM ${dibayar}` : "—",
      ]
    })
    // Mod lejar: lajur "Peruntukan" → "Bayar Dahulu" (wang sendiri) & baris terimaan mengikut kronologi
    if (lj) tableRows.forEach((row, i) => { const d = lj.perSlot[slotLaporan[i].id]?.dahulu || 0; row[6] = d > 0 ? `RM ${d}` : "—" })
    const totalPeruntukan = slotLaporan.reduce((a, s) => coveredIds.has(s.id) && s.kadar > 0 ? a + (s.kadar||0) + (s.sarapan||0) : a, 0)
    const bakiPeruntukan = totalPeruntukan - totalDibayar
    const statusColor = { "Hadir": [22, 163, 74], "Ganti": [37, 99, 235], "Tangguh": [217, 119, 6] }

    // Insert agihan separator rows
    const slotToPeriIdx = new Map()
    slotPermulaanPdf.forEach((s, idx) => { if (s?.id) slotToPeriIdx.set(proksiIdKeTangguhId.get(s.id) || s.id, idx) })
    const tableRowsWithSep = [], rowSlotMap = new Map()
    let tblR = 0, curGroup = -1
    const akhirGroupIdx = (data.agihan || []).length - 1
    const pushLebihan = (gi) => {
      if (gi < 0 || !(surplusAgihan[gi] > 0)) return
      const akhir = gi === akhirGroupIdx
      tableRowsWithSep.push([{
        content: `Lebihan Agihan ${gi + 1}: RM ${surplusAgihan[gi]}   —   slot bulan ini telah mencukupi${akhir ? ", baki dibawa ke bulan depan" : ""}`,
        colSpan: 13,
        styles: { fillColor: [254,243,199], textColor: [146,64,14], fontStyle: "italic", fontSize: 7, halign: "left", cellPadding: { top: 1, right: 4, bottom: 1, left: 6 } }
      }])
      tblR++
    }
    slotLaporan.forEach((s, sIdx) => {
      const periIdx = slotToPeriIdx.get(s.id)
      if (periIdx !== undefined) {
        pushLebihan(curGroup)   // tutup agihan sebelum dengan baris lebihan (jika ada)
        const ag = (data.agihan || [])[periIdx]
        const sp = slotPermulaanPdf[periIdx]
        const mulaLabel = sp ? `${formatTarikh(sp.tarikh)||sp.tarikh} ${sp.hari} ${sp.waktu}` : ""
        tableRowsWithSep.push([{
          content: `Agihan ${periIdx + 1}   RM ${ag?.jumlah || 0}${mulaLabel ? `   |   bermula: ${mulaLabel}` : ""}`,
          colSpan: 13,
          styles: { fillColor: [226,232,240], textColor: [30,58,95], fontStyle: "bold", fontSize: 7, halign: "left", cellPadding: { top: 1, right: 4, bottom: 1, left: 6 } }
        }])
        tblR++
        curGroup = periIdx
      }
      rowSlotMap.set(tblR, sIdx)
      tableRowsWithSep.push(tableRows[sIdx])
      tblR++
    })
    pushLebihan(curGroup)   // tutup agihan terakhir

    if (lj) {
      // Gantikan pemisah agihan: sisip baris "Terimaan" ikut tarikh (terimaan dahulu pada tarikh sama)
      tableRowsWithSep.length = 0; rowSlotMap.clear(); tblR = 0
      const terimaan = [...(data.terimaan || [])].sort((a, b) => (a.tarikh || "").localeCompare(b.tarikh || ""))
      let ti = 0
      const barisTerima = t => {
        const pt = lj.perTerima[t.id] || {}
        const teks = `Terimaan RM ${t.jumlah || 0}   |   ${formatTarikh(t.tarikh) || t.tarikh || "—"}${pt.ganti > 0 ? `   |   termasuk RM ${pt.ganti} ganti (wang sendiri)` : ""}${t.nota ? `   |   ${t.nota}` : ""}`
        return [{ content: teks, colSpan: 13, styles: { fillColor: [220,252,231], textColor: [22,101,52], fontStyle: "bold", fontSize: 7, halign: "left", cellPadding: { top: 1, right: 4, bottom: 1, left: 6 } } }]
      }
      slotLaporan.forEach((s, sIdx) => {
        const iso = tarikhKeISO(s.tarikh, bulanAktif?.bulan) || "9999"
        while (ti < terimaan.length && (terimaan[ti].tarikh || "0000") <= iso) { tableRowsWithSep.push(barisTerima(terimaan[ti++])); tblR++ }
        rowSlotMap.set(tblR, sIdx); tableRowsWithSep.push(tableRows[sIdx]); tblR++
      })
      while (ti < terimaan.length) { tableRowsWithSep.push(barisTerima(terimaan[ti++])); tblR++ }
    }

    autoTable(doc, {
      startY: y,
      margin: { left: mg, right: mg },
      head: [["Bil.", "Tarikh", "Hari", "Waktu", "Pengisian", "Penceramah", lj ? "Bayar Dahulu" : "Peruntukan", "Status", "Perincian Status", "Sagu Hati", "Sarapan", "Nota", "Jumlah"]],
      body: tableRowsWithSep,
      foot: lj ? [
        ["", "", "", "", "", "JUMLAH KESELURUHAN", `RM ${lj.totalDahulu}`, "", "", `RM ${saguhatiTotal}`, `RM ${sarapanTotal}`, "", `RM ${totalDibayar}`],
        ["", "", "", "", "", lj.tuntutanAkhir > 0 ? "TUNTUTAN KEPADA BENDAHARI" : "DUIT DI TANGAN", lj.tuntutanAkhir > 0 ? `RM ${lj.tuntutanAkhir}` : `RM ${lj.bakiAkhir}`, "", "", "", "", "", ""],
      ] : [
        ["", "", "", "", "", "JUMLAH KESELURUHAN", `RM ${totalPeruntukan}`, "", "", `RM ${saguhatiTotal}`, `RM ${sarapanTotal}`, "", `RM ${totalDibayar}`],
        ["", "", "", "", "", "BAKI (Peruntukan - Sebenar)", `RM ${bakiPeruntukan}`, "", "", "", "", "", ""],
      ],
      showFoot: "lastPage",
      styles: { fontSize: 8, cellPadding: 1.5, font: "helvetica" },
      headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
      footStyles: { fillColor: [239, 246, 255], textColor: [30, 58, 95], fontStyle: "bold", fontSize: 8 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { halign: "center", cellWidth: 8 },
        1: { cellWidth: 14 },
        2: { cellWidth: 12 },
        3: { cellWidth: 16 },
        4: { cellWidth: 26 },
        5: { cellWidth: 43 },
        6: { halign: "right", cellWidth: 20 },
        7: { cellWidth: 16 },
        8: { cellWidth: 32 },
        9: { halign: "right", cellWidth: 18 },
        10: { halign: "right", cellWidth: 15 },
        11: { cellWidth: 39 },
        12: { halign: "right", cellWidth: 18 },
      },
      didParseCell: (d) => {
        if (d.column.index === 3 && d.section === "body") {
          const waktuBg = { "Subuh": [238,242,255], "Duha": [255,251,235], "Asar": [255,247,237], "Jumaat": [240,253,244], "Maghrib": [255,241,242], "Isyak": [250,245,255] }
          const waktuTxt = { "Subuh": [55,48,163], "Duha": [146,64,14], "Asar": [154,52,18], "Jumaat": [20,83,45], "Maghrib": [159,18,57], "Isyak": [91,33,182] }
          const bg = waktuBg[d.cell.raw]; const txt = waktuTxt[d.cell.raw]
          if (bg) { d.cell.styles.fillColor = bg; d.cell.styles.textColor = txt; d.cell.styles.fontStyle = "bold" }
        }
        if (d.column.index === 7 && d.section === "body") {
          const c = statusColor[d.cell.raw]
          if (c) { d.cell.styles.textColor = c; d.cell.styles.fontStyle = "bold" }
        }
        if (d.column.index === 12 && d.section === "body" && d.cell.raw !== "—") {
          d.cell.styles.textColor = [22, 163, 74]; d.cell.styles.fontStyle = "bold"
        }
        if (d.column.index === 6 && d.section === "body" && d.cell.raw !== "—") {
          const slotIdx = rowSlotMap.get(d.row.index)
          if (slotIdx === undefined) return
          const slot = slotLaporan[slotIdx]
          const _amP = anjakanMap.get(slot?.id) || {}
          if (slot?.anjakanKe || _amP.anjakanKe) { d.cell.styles.textColor = [160,160,160]; d.cell.styles.fontStyle = "italic" }
          else if (slot?.anjakanDari || _amP.anjakanDari) { d.cell.styles.textColor = [146,64,14]; d.cell.styles.fontStyle = "normal" }
          else if (bakiSaguhatiIds.has(slot?.id) || bakiSubuhIds.has(slot?.id)) { d.cell.styles.textColor = [109,40,217]; d.cell.styles.fontStyle = "normal" }
          else if (coveredIds.has(slot?.id)) { d.cell.styles.textColor = [30,58,95]; d.cell.styles.fontStyle = "normal" }
        }
        if (d.section === "foot" && [6, 9, 10, 12].includes(d.column.index)) {
          d.cell.styles.halign = "right"
        }
      },
      didDrawCell: (d) => {
        if (d.column.index === 6 && d.section === "body" && d.cell.raw !== "—") {
          const slotIdx = rowSlotMap.get(d.row.index)
          if (slotIdx === undefined) return
          const slot = slotLaporan[slotIdx]
          const _amD = anjakanMap.get(slot?.id) || {}
          if (slot?.anjakanKe || _amD.anjakanKe) {
            const fsPt = d.cell.styles.fontSize || 8
            const padR = d.cell.padding?.right ?? 1.5
            doc.setFont("helvetica", "normal"); doc.setFontSize(fsPt)
            const tw = doc.getTextWidth(String(d.cell.raw))
            const xR = d.cell.x + d.cell.width - padR
            const xL = xR - tw
            const lineY = d.cell.textPos
              ? d.cell.textPos.y - fsPt * 0.352 * 0.35
              : d.cell.y + (d.cell.padding?.top ?? 1.5) + fsPt * 0.352 * 0.5
            doc.setDrawColor(160, 160, 160); doc.setLineWidth(0.3)
            doc.line(xL, lineY, xR, lineY)
          }
        }
      },
    })

    tambahBahagianHelwaPdf(doc, autoTable, data, { mg, formatTarikh, namaPendek })

    const namaFail = `Laporan_Sagu_Hati_${bulanAktif.label.replace(/\s/g, "_")}.pdf`
    const blobUrl = doc.output("bloburl")

    // Render setiap halaman PDF jadi imej (pdf.js) supaya pratonton sama persis & berfungsi pada semua peranti
    const pageImgs = await renderPdfKeImej(doc.output("arraybuffer"))
    setPraLaporanState({ url: blobUrl, namaFail, pages: pageImgs })
  } catch (err) {
    console.error("Ralat jana laporan PDF:", err)
    notis("Ralat semasa menjana laporan PDF. Sila cuba lagi.")
  } finally {
    setLaporanLoading(false)
  }
}

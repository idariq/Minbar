// Kuliah Muslimat: saguhati diuruskan HELWA (bukan oleh Biro Pendidikan). Slot bertanda `muslimat`.
// Hanya MAKLUMAT kepada Bendahari — TIDAK termasuk dalam Dibayar/Baki/Agihan laporan kewangan biro.
export const KADAR_HELWA = 100

/** Hadir atau diganti = kuliah berlangsung → saguhati HELWA RM100. */
export const helwaBerlangsung = s => s.status === "Hadir" || s.status === "Ganti"

/** Senarai slot HELWA bulan ini (tanpa slot yang ditangguhkan dari jadual) + ringkasan. */
export function ringkasHelwa(data) {
  const senarai = []
  ;(data?.minggu || []).forEach((m, mIdx) => (m.slots || []).forEach(slot => { if (slot.muslimat && !slot.ditangguhJadual) senarai.push({ mIdx, slot }) }))
  const hadir = senarai.filter(x => helwaBerlangsung(x.slot)).length
  return { senarai, hadir, dilapor: senarai.filter(x => x.slot.status).length, total: hadir * KADAR_HELWA }
}

/** Jadual kedua dalam PDF laporan: Kuliah Muslimat (maklumat sahaja). Panggil selepas autoTable utama. */
export function tambahBahagianHelwaPdf(doc, autoTable, data, { mg, formatTarikh, namaPendek }) {
  const { senarai, total, hadir } = ringkasHelwa(data)
  if (!senarai.length) return
  const mula = (doc.lastAutoTable?.finalY ?? 20) + 6
  autoTable(doc, {
    startY: mula,
    margin: { left: mg, right: mg },
    head: [[{ content: "KULIAH MUSLIMAT — Saguhati diuruskan HELWA (maklumat untuk Bendahari; tidak termasuk dalam laporan kewangan Biro Pendidikan)", colSpan: 7, styles: { halign: "left" } }],
      ["Bil.", "Tarikh", "Hari", "Waktu", "Penceramah", "Status", "Saguhati HELWA"]],
    body: senarai.map(({ slot: s }, i) => [i + 1, formatTarikh(s.tarikh) || s.tarikh || "—", s.hari || "—", s.waktu || "—", namaPendek(s.penceramah), s.status || "—", helwaBerlangsung(s) ? `RM ${KADAR_HELWA}` : "—"]),
    foot: [["", "", "", "", `Jumlah (${hadir} kuliah berlangsung × RM ${KADAR_HELWA})`, "", `RM ${total}`]],
    showFoot: "lastPage",
    styles: { fontSize: 8, cellPadding: 1.5, font: "helvetica" },
    headStyles: { fillColor: [109, 40, 217], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
    footStyles: { fillColor: [245, 243, 255], textColor: [76, 29, 149], fontStyle: "bold", fontSize: 8 },
    alternateRowStyles: { fillColor: [250, 248, 255] },
    columnStyles: { 0: { halign: "center", cellWidth: 10 }, 1: { cellWidth: 20 }, 2: { cellWidth: 20 }, 3: { cellWidth: 22 }, 5: { cellWidth: 24 }, 6: { halign: "right", cellWidth: 32 } },
    didParseCell: d => { if (d.section === "foot" && d.column.index === 6) d.cell.styles.halign = "right" },
  })
}

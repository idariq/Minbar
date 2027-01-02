import { useState } from "react"
import { ChevronRight } from "lucide-react"
import { Baris } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { WAKTU_OPTS, WAKTU_SORT } from "../konstanta.js"
import { slotKosong } from "../kosong.js"
import { slotLayak } from "../lejar.js"
import { getNamaProgram } from "../program.js"
import { cadanganNama, denganTetamu, jadiBesar, saguhatiPengerusi } from "../programBesar.js"
import { rm } from "../ringkasan.js"
import { hariTarikh } from "../serahan.js"
import { cariPenceramahDalam } from "../slot.js"
import { hariDari, tarikhKeISO } from "../tarikh.js"

const angka = v => v.replace(/\D/g, "").slice(0, 6)
const namaKuliah = s => (s.programRasmi ? getNamaProgram(s) : s.penceramah || getNamaProgram(s))

/** Ruang kerja "Tambahan wang": pilih sebab, isi jumlah, sahkan. Jadual dan wang dikemas kini serentak oleh `onSimpan`.
 *  `pengerusi` = programPengerusi(); `jenis` dan `onJenis` = sebab yang dibuka ("" = senarai sebab). */
export default function TambahanWang({ data, bulan, hariIni, pengerusi, penceramahList, jenis, onJenis, onSimpan }) {
  const { C } = useTheme()
  const [slotId, setSlotId] = useState("")
  const [b, setB] = useState({ nama: "", tarikh: hariIni.startsWith(bulan) ? hariIni : "", waktu: "Maghrib", penceramah: "", jumlah: "", sarapan: "", nota: "" })
  const isi = patch => setB(s => ({ ...s, ...patch }))

  const kuliah = (data.minggu || []).flatMap(m => m.slots || []).filter(s => slotLayak(s) && s.status !== "Tangguh" && !saguhatiPengerusi(s))
    .map(slot => ({ slot, iso: tarikhKeISO(slot.tarikh, bulan) })).filter(x => x.iso)
    .sort((x, y) => x.iso.localeCompare(y.iso) || (WAKTU_SORT[x.slot.waktu] ?? 9) - (WAKTU_SORT[y.slot.waktu] ?? 9))
  const dipilih = (jenis === "pengerusi" ? pengerusi : kuliah).find(x => x.slot.id === slotId)

  const sebab = [
    pengerusi.length > 0 && ["pengerusi", "Saguhati Pengerusi melalui biro", pengerusi.slice(0, 2).map(x => `${getNamaProgram(x.slot)}, ${hariTarikh(x.iso)}`).join("; ")],
    ["naik", "Saguhati atau sarapan ditambah", "Untuk kuliah atau program yang sudah ada dalam jadual"],
    ["program", "Program yang belum ada dalam jadual", "Program ditambah ke jadual bersama wangnya"],
    ["lain", "Sebab lain", "Wang masuk tanpa mengubah jadual"],
  ].filter(Boolean)

  function buka(k) {
    onJenis(k)
    setSlotId(k === "pengerusi" && pengerusi.length === 1 ? pengerusi[0].slot.id : "")
    isi({ jumlah: "", sarapan: "" })
  }
  function pilihKuliah(id) {
    const s = kuliah.find(x => x.slot.id === id)?.slot
    setSlotId(id)
    isi({ jumlah: String(Number(s?.kadar) || 0), sarapan: String(Number(s?.sarapan) || 0) })
  }

  const kini = Number(b.jumlah) || 0, sarapan = Number(b.sarapan) || 0
  const lama = dipilih && jenis === "naik" ? [Number(dipilih.slot.kadar) || 0, Number(dipilih.slot.sarapan) || 0] : [0, 0]
  const terima = jenis === "naik" ? (dipilih ? kini + sarapan - lama[0] - lama[1] : 0) : kini
  const lengkap = terima > 0 && (jenis === "lain" ? b.nota.trim() : jenis === "program" ? b.nama.trim() && b.tarikh.startsWith(bulan) : dipilih)

  function simpan(sah) {
    const nota = jenis === "lain" ? b.nota.trim() : jenis === "program" ? b.nama.trim() : `${jenis === "naik" ? "Tambahan untuk " : ""}${namaKuliah(dipilih.slot)}`
    const rekod = { jumlah: terima, tambahan: jenis, nota: jenis === "lain" ? nota : `${nota}, ${hariTarikh(jenis === "program" ? b.tarikh : dipilih.iso)}` }
    if (jenis === "lain") return onSimpan({ rekod }, sah)
    if (jenis === "pengerusi") return onSimpan({ rekod, slotId, patch: { saguhatiPengerusi: false, kadar: kini } }, sah)
    if (jenis === "naik") return onSimpan({ rekod, slotId, patch: { kadar: kini, sarapan } }, sah)
    const asas = { ...slotKosong(), tarikh: b.tarikh, hari: hariDari(b.tarikh), waktu: b.waktu }
    const orang = b.penceramah.trim()
    onSimpan({ rekod, baharu: { ...asas, ...jadiBesar(asas), jenisProgram: b.nama.trim(), kadar: kini, sarapan: 0,
      ...(orang ? denganTetamu([{ id: crypto.randomUUID(), gambar: "", nama: orang, idPenceramah: cariPenceramahDalam(penceramahList, orang)?.id || "" }]) : {}) } }, sah)
  }

  const nota = { margin: 0, fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  const besar = { minHeight: 64, fontSize: 28, fontWeight: 800, borderRadius: 18 }
  const medan = { minHeight: 52, borderRadius: 14, fontSize: 16 }
  const wang = (label, kunci, gaya = besar) => <Medan label={label} inputMode="numeric" value={b[kunci]} onChange={e => isi({ [kunci]: angka(e.target.value) })} jarak={0} style={gaya} />

  if (!jenis) return (<>
    <h2 style={{ fontSize: 20, fontWeight: "800", lineHeight: 1.3, margin: "8px 0 12px" }}>Tambahan untuk apa?</h2>
    <Kumpulan>
      {sebab.map(([k, nama, huraian], i) => (
        <button key={k} type="button" onClick={() => buka(k)} style={{ width: "100%", minHeight: 68, padding: "12px 0", border: "none", borderTop: i ? `1px solid ${C.border}` : "none", background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 17, fontWeight: "700", lineHeight: 1.3 }}>{nama}</span>
            <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted }}>{huraian}</span>
          </span>
          <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
        </button>
      ))}
    </Kumpulan>
  </>)

  return (
    <div style={{ display: "grid", gap: 16, paddingTop: 8 }}>
      <h2 style={{ fontSize: 20, fontWeight: "800", lineHeight: 1.3 }}>{sebab.find(x => x[0] === jenis)?.[1]}</h2>
      {jenis === "pengerusi" && <>
        {pengerusi.length > 1
          ? <Baris label="Program"><Lungsur penuh label="Program" tajuk="Pilih program" kosong="Pilih program" nilai={slotId} onUbah={setSlotId} pilihan={pengerusi.map(x => ({ nilai: x.slot.id, label: `${getNamaProgram(x.slot)}, ${hariTarikh(x.iso)}` }))} style={medan} /></Baris>
          : dipilih && <p style={{ margin: 0, fontSize: 17, fontWeight: "700", lineHeight: 1.4 }}>{getNamaProgram(dipilih.slot)}<span style={{ display: "block", fontSize: 15, fontWeight: "500", color: C.txtMuted }}>{hariTarikh(dipilih.iso)}</span></p>}
        {wang("Saguhati yang diterima (RM)", "jumlah")}
        <p style={nota}>Selepas disahkan, program ini direkodkan sebagai saguhati daripada Biro, bukan Pengerusi.</p>
      </>}
      {jenis === "naik" && <>
        <Baris label="Kuliah atau program"><Lungsur cari penuh label="Kuliah atau program" tajuk="Pilih kuliah" kosong="Pilih kuliah" nilai={slotId} onUbah={pilihKuliah} pilihan={kuliah.map(x => ({ nilai: x.slot.id, label: `${hariTarikh(x.iso)}, ${x.slot.waktu}: ${namaKuliah(x.slot)}` }))} style={medan} /></Baris>
        {dipilih && <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            {wang("Saguhati baharu (RM)", "jumlah", { ...medan, fontSize: 20, fontWeight: 800 })}
            {wang("Sarapan baharu (RM)", "sarapan", { ...medan, fontSize: 20, fontWeight: 800 })}
          </div>
          <p aria-live="polite" style={nota}>Sebelum ini {rm(lama[0])}{lama[1] > 0 && ` dan sarapan ${rm(lama[1])}`}. {terima > 0 ? `Terima tambahan ${rm(terima)} sahaja.` : "Isi jumlah yang lebih tinggi."}</p>
        </>}
      </>}
      {jenis === "program" && <>
        <Baris label="Nama program"><Lungsur bebas penuh label="Nama program" tajuk="Pilih atau taip nama" kosong="Pilih atau taip nama" nilai={b.nama} onUbah={v => isi({ nama: v })} pilihan={cadanganNama(b.tarikh || `${bulan}-01`)} style={medan} /></Baris>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12, alignItems: "end" }}>
          <Medan label="Tarikh program" type="date" value={b.tarikh} min={`${bulan}-01`} max={`${bulan}-${new Date(+bulan.slice(0, 4), +bulan.slice(5), 0).getDate()}`} onChange={e => isi({ tarikh: e.target.value })} jarak={0} style={medan} />
          <Baris label="Waktu"><Lungsur label="Waktu" nilai={b.waktu} onUbah={v => isi({ waktu: v })} pilihan={WAKTU_OPTS} style={medan} /></Baris>
        </div>
        <Baris label="Penceramah (jika sudah tahu)"><Lungsur bebas penuh label="Penceramah" tajuk="Pilih atau taip nama" kosong="Pilih atau taip nama" nilai={b.penceramah} onUbah={v => isi({ penceramah: v })} pilihan={penceramahList.map(p => p.nama)} style={medan} /></Baris>
        {wang("Saguhati yang diterima (RM)", "jumlah")}
        <p style={nota}>Butiran lain dan poster boleh diisi kemudian dalam Kuliah.</p>
      </>}
      {jenis === "lain" && <>
        {wang("Berapa bendahari beri? (RM)", "jumlah")}
        <Medan label="Sebab" value={b.nota} onChange={e => isi({ nota: e.target.value })} jarak={0} style={medan} />
        <p style={nota}>Wang ini masuk ke duit di tangan. Minbar hanya merekod perbelanjaan kuliah dan program, jadi gunakannya untuk itu sahaja.</p>
      </>}
      <Butang disabled={!lengkap} onClick={() => simpan(true)} style={{ minHeight: 70, borderRadius: 20, fontSize: 22, fontWeight: "800", background: C.hijauPadat }}>Sahkan {rm(Math.max(0, terima))}</Butang>
      <Butang varian="hantu" disabled={!lengkap} onClick={() => simpan(false)} style={{ minHeight: 54, borderRadius: 18, fontSize: 16, color: C.navyTxt }}>Bendahari tiada, rekod dahulu</Butang>
    </div>
  )
}

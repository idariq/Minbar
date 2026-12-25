import { RotateCcw, X } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { PROGRAM_MASA_DEFAULT, WAKTU_MASA_DEFAULT, WAKTU_OPTS } from "../konstanta.js"
import { pilihanRujukan } from "../program.js"

/** Tetapan masa kuliah: teks masa bagi setiap waktu, dan masa khas bagi pengisian tertentu. */
export default function MasaView({ onKembali, buangMasaProgram, kemasMasaProgram, kemasMasaWaktu, kemasSemulaMasaProgram, kemasSemulaMasaWaktu, masaProgram, masaWaktu, programBaruNama, sahkan, senaraiPengisian, setProgramBaruNama, tambahMasaProgram }) {
  const { C } = useTheme()
  const medan = { minHeight: 50, fontSize: 16, borderRadius: 14, background: C.card }
  const h2 = { fontSize: 19, fontWeight: "800", color: C.txt, lineHeight: 1.35 }
  const nota = { margin: "4px 0 14px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  const semula = async (apa, fn) => { if (await sahkan({ tajuk: "Guna masa asal?", mesej: `Semua ${apa} yang anda ubah akan diganti dengan masa asal.`, labelYa: "Guna masa asal" })) fn() }
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Masa kuliah" sub="Disimpan secara automatik" onKembali={onKembali} />
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 20px 32px" }}>
        <p style={{ margin: "0 0 20px", padding: 14, borderRadius: 16, background: C.warningLt, color: C.warningTxt, fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>Hanya untuk bulan sebelum Januari 2027. Mulai Januari, tulis masa dalam Templat mingguan.</p>
        <h2 style={h2}>Masa setiap waktu</h2>
        <p style={nota}>Dipaparkan pada poster dan kad penceramah.</p>
        {WAKTU_OPTS.map(w => <Medan key={w} label={w} value={masaWaktu[w] ?? ""} onChange={e => kemasMasaWaktu(w, e.target.value)} placeholder={WAKTU_MASA_DEFAULT[w]} style={medan} />)}
        <Butang varian="hantu" ikon={RotateCcw} onClick={() => semula("masa waktu", kemasSemulaMasaWaktu)} style={{ fontSize: 15, color: C.navyTxt }}>Guna masa asal</Butang>

        <h2 style={{ ...h2, marginTop: 26 }}>Masa khas pengisian</h2>
        <p style={nota}>Untuk pengisian yang masanya berbeza, contohnya Khujakan atau Tahsin. Masa pagi tidak digunakan untuk kuliah malam, dan sebaliknya.</p>
        {Object.keys(masaProgram).map(nama => (
          <div key={nama} style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
            <div style={{ flex: 1, minWidth: 0 }}><Medan label={nama} value={masaProgram[nama] ?? ""} onChange={e => kemasMasaProgram(nama, e.target.value)} placeholder={PROGRAM_MASA_DEFAULT[nama] || ""} style={medan} /></div>
            {!(nama in PROGRAM_MASA_DEFAULT) && <button type="button" aria-label={`Buang ${nama}`} onClick={() => buangMasaProgram(nama)} style={{ width: 46, height: 50, marginBottom: 12, border: "none", background: "none", color: C.danger, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}><X size={22} aria-hidden="true" /></button>}
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, margin: "4px 0 10px" }}>
          <div style={{ flex: 1, minWidth: 0 }}><Lungsur cari label="Pengisian" tajuk="Pilih pengisian" nilai={programBaruNama} onUbah={setProgramBaruNama} kosong="Pilih pengisian" pilihan={pilihanRujukan(senaraiPengisian, programBaruNama)} style={medan} /></div>
          <Butang penuh={false} disabled={!programBaruNama} onClick={tambahMasaProgram} style={{ borderRadius: 14, fontSize: 15 }}>Tambah</Butang>
        </div>
        <Butang varian="hantu" ikon={RotateCcw} onClick={() => semula("masa khas", kemasSemulaMasaProgram)} style={{ fontSize: 15, color: C.navyTxt }}>Guna masa asal</Butang>
      </div>
    </div>
  )
}

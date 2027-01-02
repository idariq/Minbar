import { useState } from "react"
import { BookOpen, ChevronRight, Download, KeyRound, Users2, LogOut } from "lucide-react"
import { TETAPAN_KULIAH } from "../constants/tetapanKuliah.js"
import { useKembaliSistem } from "../hooks/useKembaliSistem.js"
import { Kumpulan, PetakIkon } from "../components/ui/Kumpulan.jsx"
import { useUi } from "../context/UiContext.jsx"
import { sediaPanduan } from "../biro/jana/panduanPdf.js"
import PratontonPdf from "../components/PratontonPdf.jsx"
import { useTheme } from "../context/ThemeContext.jsx"
import BarTajuk from "../components/layout/BarTajuk.jsx"
import Helaian from "../components/ui/Helaian.jsx"
import BorangKataLaluan from "../components/BorangKataLaluan.jsx"
import AksesPortal from "../components/AksesPortal.jsx"
import TukarKataLaluan from "../components/TukarKataLaluan.jsx"
import SalinanData from "../components/SalinanData.jsx"
import { labelSalinan, salinanTerakhir } from "../biro/salinanData.js"

// Setiap skrin bermula di atas (bekas tatal dikongsi dalam App)
const keAtas = el => el?.scrollIntoView({ block: "start" })

/** Pegawai dan ahli jawatankuasa: nama, pautan tanpa log masuk dan pertukaran orang; juga pautan penerima lain. */
export function PautanSkrin({ onPulang }) {
  const { C } = useTheme()
  useKembaliSistem(true, onPulang)
  return (
    <div ref={keAtas}>
      <BarTajuk tajuk="Pegawai dan AJK" onKembali={onPulang} />
      <div style={{ padding: "4px 20px 32px" }}>
        <p style={{ margin: "0 0 16px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Tekan satu nama untuk mengubah nama, menghantar pautan atau menukar orangnya. Pautan dibuka tanpa log masuk, jadi hantar kepada orangnya sahaja.</p>
        <AksesPortal />
      </div>
    </div>
  )
}

/** Tetapan: kuliah (templat, musim, penceramah), pegawai dan AJK, panduan, salinan data, tukar kata laluan, log keluar (sahkan kata laluan) dan mod paparan. */
export default function Tetapan({ onPulang, onBuka, onLogKeluar }) {
  const { C } = useTheme()
  const [dialog, setDialog] = useState(false), [salin, setSalin] = useState(false), [tukarKata, setTukarKata] = useState(false)
  const { notis } = useUi()
  const [panduan, setPanduan] = useState(null), [menjana, setMenjana] = useState(false)
  async function bukaPanduan() {
    if (menjana) return
    setMenjana(true)
    try { setPanduan(await sediaPanduan()) } catch (e) { console.error("Panduan gagal:", e); notis("Panduan tidak dapat dibuka. Semak sambungan internet, kemudian cuba lagi.") } finally { setMenjana(false) }
  }
  const h2 = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "26px 0 8px" }
  const baris = (Ikon, nama, huraian, klik, rona) => (
    <button key={nama} type="button" onClick={klik} style={{ width: "100%", minHeight: 68, display: "flex", alignItems: "center", gap: 14, padding: "10px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
      <PetakIkon ikon={Ikon} rona={rona} />
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 16, fontWeight: "700" }}>{nama}</span><span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted }}>{huraian}</span></span>
      <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
    </button>
  )

  return (
    <div key="utama" ref={keAtas}>
      <BarTajuk tajuk="Tetapan" onKembali={onPulang} />
      <div style={{ padding: "4px 20px 32px" }}>
      <h2 style={{ ...h2, marginTop: 0 }}>Kuliah</h2>
      <Kumpulan>
      {TETAPAN_KULIAH.map(([k, ikon, nama, huraian]) => baris(ikon, nama, huraian, () => onBuka(k)))}
      </Kumpulan>

      <h2 style={h2}>Pegawai</h2>
      <Kumpulan>
      {baris(Users2, "Pegawai dan AJK", "Nama, pautan dan pertukaran orang", () => onBuka("pautan"), "ungu")}
      </Kumpulan>

      <h2 style={h2}>Panduan dan data</h2>
      <Kumpulan>
      {baris(BookOpen, "Panduan biro", menjana ? "Sedang disediakan…" : "Kerja harian, bulanan dan pertukaran orang", bukaPanduan)}
      {baris(Download, "Muat turun semua data", labelSalinan(salinanTerakhir()), () => setSalin(true), "hijau")}
      </Kumpulan>

      <h2 style={h2}>Akaun</h2>
      <Kumpulan>
      {baris(KeyRound, "Tukar kata laluan", "Peranti lain akan dilog keluar", () => setTukarKata(true), "kuning")}
      {baris(LogOut, "Log keluar", "Perlu kata laluan", () => setDialog(true), "merah")}
      </Kumpulan>

      {panduan && <PratontonPdf dok={panduan} tajuk="Panduan biro" onTutup={() => setPanduan(null)} />}
      {tukarKata && <TukarKataLaluan onTutup={() => setTukarKata(false)} />}
      {salin && <SalinanData onTutup={() => setSalin(false)} />}
      {dialog && (
        <Helaian tajuk="Log keluar?" sub="Masukkan kata laluan untuk sahkan." onTutup={() => setDialog(false)}>
          <BorangKataLaluan label="Log keluar" onSah={onLogKeluar} />
        </Helaian>
      )}
      </div>
    </div>
  )
}

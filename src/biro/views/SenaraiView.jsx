import { Calendar, Check, Plus, Settings, X } from "lucide-react"
import { useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { isiBulanKuliah } from "../../ringkasBulan.js"
import SenaraiBulan from "../../components/SenaraiBulan.jsx"
import Butang from "../../components/ui/Butang.jsx"
import { TETAPAN_KULIAH } from "../../constants/tetapanKuliah.js"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import { PetakIkon } from "../../components/ui/Kumpulan.jsx"
import DuaButang from "../../components/ui/DuaButang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { labelDariBulan } from "../kosong.js"

const KAEDAH = [
  ["template", "Jana daripada templat", "Semua kuliah diisi mengikut templat mingguan"],
  ["salin", "Salin bulan sebelumnya", "Penceramah, pengisian dan kadar disalin. Status dan kewangan tidak disalin"],
  ["kosong", "Mula kosong", "Tiada kuliah. Isi sendiri satu persatu"],
]

/** Semua bulan: pilih bulan, buat bulan baharu, atau padam. */
export default function SenaraiView({ onKembali, onTetapan, buatBulanBaru, bukaBulan, bulanList, formBulan, modalBulanBaru, notisAutoJana, padamBulan, setFormBulan, setModalBulanBaru, setNotisAutoJana, simpanLoading }) {
  const { C } = useTheme()
  const [tetapan, setTetapan] = useState(false)
  const tutup = () => { setModalBulanBaru(false); setFormBulan({ bulan: "", kaedah: "template" }) }
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Semua bulan" sub="Jadual kuliah" onKembali={onKembali} />
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 20px 32px" }}>
        {notisAutoJana && (
          <div role="status" style={{ background: C.greenLt, color: C.greenTxt, borderRadius: 16, padding: "10px 6px 10px 16px", marginBottom: 14, display: "flex", alignItems: "center", gap: 10, fontSize: 15, fontWeight: "600", lineHeight: 1.4 }}>
            <Check size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span style={{ flex: 1 }}>{notisAutoJana} sudah dijana daripada templat</span>
            <button type="button" aria-label="Tutup" onClick={() => setNotisAutoJana(null)} style={{ width: 44, height: 44, background: "none", border: "none", color: "inherit", cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}><X size={20} aria-hidden="true" /></button>
          </div>
        )}
        <DuaButang style={{ marginBottom: 16 }} senarai={[{ label: "Bulan baharu", ikon: Plus, klik: () => setModalBulanBaru(true) }, { label: "Tetapan kuliah", ikon: Settings, klik: () => setTetapan(true) }]} />
        {bulanList.length === 0
          ? <KeadaanKosong ikon={Calendar} mesej="Belum ada jadual" petunjuk={"Tekan \"Bulan baharu\" untuk mula."} />
          : <SenaraiBulan bulanList={bulanList} onBuka={bukaBulan} onPadam={padamBulan} jadual="biro_bulan" isi={isiBulanKuliah} amaranPadam="Jika dipadam, semua kuliah dan kewangan bulan ini hilang dan tidak boleh dikembalikan." />}
      </div>

      {tetapan && (
        <Helaian tajuk="Tetapan kuliah" onTutup={() => setTetapan(false)}>
          <div className="kumpulan">
            {TETAPAN_KULIAH.map(([k, ikon, nama, huraian]) => <BarisPilih key={k} kiri={<PetakIkon ikon={ikon} />} tajuk={nama} sub={huraian} onClick={() => { setTetapan(false); onTetapan(k) }} />)}
          </div>
        </Helaian>
      )}
      {modalBulanBaru && (
        <Helaian tajuk="Bulan baharu" sub={formBulan.bulan ? labelDariBulan(formBulan.bulan) : null} onTutup={tutup}>
          <Medan label="Bulan" type="month" jarak={0} value={formBulan.bulan} onChange={e => setFormBulan(f => ({ ...f, bulan: e.target.value }))} />
          <div role="radiogroup" aria-label="Cara mengisi" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {KAEDAH.map(([k, nama, huraian]) => {
              const aktif = formBulan.kaedah === k
              return (
                <button key={k} type="button" role="radio" aria-checked={aktif} onClick={() => setFormBulan(f => ({ ...f, kaedah: k }))} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 16, border: `2px solid ${aktif ? C.navyTxt : C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
                  <span style={{ flex: 1 }}><span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3 }}>{nama}</span><span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{huraian}</span></span>
                  {aktif && <Check size={22} color={C.navyTxt} aria-hidden="true" style={{ flexShrink: 0 }} />}
                </button>
              )
            })}
          </div>
          <Butang disabled={!formBulan.bulan || simpanLoading} onClick={buatBulanBaru}>{simpanLoading ? "Sedang dibuat…" : "Buat jadual"}</Butang>
        </Helaian>
      )}
    </div>
  )
}

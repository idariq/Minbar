import { useState } from "react"
import { Repeat } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import { tarikhKeISO } from "../tarikh.js"
import { isoHariIni } from "../ringkasan.js"

/** Tukar penceramah merentas banyak slot dalam bulan aktif sekali gus (cth. ustaz bercuti sebulan).
 *  Pengisian/kitab, kadar & status slot TIDAK diubah — hanya nama penceramah. */
export default function TukarPenceramahPukal({ data, bulan, penceramahList, kemas, notis, sahkan }) {
  const { C } = useTheme()
  const [buka, setBuka] = useState(false)
  const [lama, setLama] = useState("")
  const [baru, setBaru] = useState("")
  const [hanyaAkanDatang, setHanyaAkanDatang] = useState(true)

  const hari = isoHariIni()
  const padan = s => {
    if (!lama || s.penceramah !== lama || s.kewanganSahaja) return false
    if (!hanyaAkanDatang) return true
    const iso = tarikhKeISO(s.tarikh, bulan)
    return !!iso && iso >= hari && !s.sebenar
  }
  const semua = data.minggu.flatMap(m => m.slots)
  const dalamBulan = [...new Set(semua.map(s => s.penceramah).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const bil = semua.filter(padan).length

  function tutup() { setBuka(false); setLama(""); setBaru(""); setHanyaAkanDatang(true) }

  async function laksana() {
    if (!(await sahkan({ tajuk: "Tukar penceramah?", mesej: `Tukar "${lama}" kepada "${baru}" pada ${bil} slot${hanyaAkanDatang ? " akan datang" : ""}? Pengisian & kadar kekal.`, labelYa: "Tukar" }))) return
    kemas(d => d.minggu.forEach(m => m.slots.forEach(s => { if (padan(s)) s.penceramah = baru })))
    notis(`${bil} slot ditukar kepada ${baru}.`)
    tutup()
  }

  return (
    <>
      <button type="button" onClick={() => setBuka(true)}
        style={{ minHeight: 44, width: "100%", marginBottom: 12, borderRadius: 10, border: `1px dashed ${C.border}`, background: "none", color: C.navyTxt, cursor: "pointer", fontSize: 13, fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, fontFamily: "inherit" }}>
        <Repeat size={14} aria-hidden="true" /> Tukar penceramah (pukal)
      </button>
      {buka && (
        <div role="dialog" aria-modal="true" aria-label="Tukar penceramah pukal" onClick={tutup}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9500, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px" }}>
          <div onClick={e => e.stopPropagation()} style={{ background: C.card, borderRadius: 20, width: "100%", maxWidth: 380, padding: 18, boxShadow: "0 8px 32px rgba(0,0,0,0.25)" }}>
            <div style={{ fontSize: 16, fontWeight: "800", color: C.txt, marginBottom: 4 }}>Tukar penceramah (pukal)</div>
            <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 14, lineHeight: 1.5 }}>Gantikan satu penceramah dengan orang lain pada semua slotnya dalam bulan ini. Pengisian, kadar dan status tidak berubah.</div>
            <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 4 }}>Penceramah semasa</div>
            <div style={{ marginBottom: 10 }}>
              <Lungsur label="Penceramah semasa" tajuk="Penceramah dalam bulan ini" nilai={lama} onUbah={setLama} kosong="— Pilih —" pilihan={dalamBulan} />
            </div>
            <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 4 }}>Diganti dengan</div>
            <div style={{ marginBottom: 10 }}>
              <Lungsur label="Diganti dengan" tajuk="Penceramah baharu" nilai={baru} onUbah={setBaru} kosong="— Pilih —" pilihan={penceramahList.filter(p => p.nama !== lama).map(p => p.nama)} />
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: C.txt, cursor: "pointer", marginBottom: 10 }}>
              <input type="checkbox" checked={hanyaAkanDatang} onChange={e => setHanyaAkanDatang(e.target.checked)} style={{ width: 20, height: 20 }} />
              Hanya slot yang belum berlalu
            </label>
            <div style={{ fontSize: 12, color: bil ? C.navyTxt : C.txtMuted, marginBottom: 14, fontWeight: "600" }}>
              {lama ? `${bil} slot akan ditukar` : "Pilih penceramah semasa dahulu"}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={tutup} style={{ minHeight: 44, flex: 1, borderRadius: 10, border: `1px solid ${C.border}`, background: "none", color: C.txt, cursor: "pointer", fontSize: 13, fontFamily: "inherit" }}>Batal</button>
              <button type="button" disabled={!lama || !baru || !bil} onClick={laksana}
                style={{ minHeight: 44, flex: 2, borderRadius: 10, border: "none", background: C.navy, color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: "700", opacity: (!lama || !baru || !bil) ? 0.5 : 1, fontFamily: "inherit" }}>Tukar</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

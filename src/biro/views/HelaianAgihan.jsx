import { Plus, Trash2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Butang from "../../components/ui/Butang.jsx"
import { pecahBaki } from "../agihan.js"
import { agihKosong } from "../kosong.js"
import { janaAgihanDariJadual } from "../templat.js"
import { formatTarikh } from "../tarikh.js"

/** Bulan kiraan lama sahaja: agihan bendahari dan baki yang dibawa dari bulan lalu. */
export default function HelaianAgihan({ data, kemas, sahkan, slotPermulaan, totalAgihan, onTutup }) {
  const { C } = useTheme()
  const pb = pecahBaki(data.bakiLalu)
  const medan = { width: "100%", minWidth: 0, minHeight: 50, padding: "8px 12px", borderRadius: 14, border: `1px solid ${C.medanTepi}`, background: C.medan, color: C.txt, fontSize: 17, fontWeight: 700, fontFamily: "inherit" }
  const h = { fontSize: 17, fontWeight: "700" }
  const kecil = { fontSize: 14, color: C.txtMuted, lineHeight: 1.4 }
  const nombor = (label, nilai, simpan) => (
    <label style={{ ...kecil, flex: 1, minWidth: 0 }}>{label}
      <input type="number" inputMode="numeric" min={0} value={nilai} onFocus={e => e.target.select()} onChange={e => simpan(Math.max(0, Number(e.target.value) || 0))} style={{ ...medan, marginTop: 4 }} />
    </label>
  )
  async function kiraSemula() {
    if (await sahkan({ tajuk: "Kira semula agihan?", mesej: "Agihan akan diganti dengan jumlah saguhati dan sarapan setiap minggu mengikut jadual semasa. Jumlah yang anda ubah akan hilang.", labelYa: "Kira semula" })) kemas(d => { d.agihan = janaAgihanDariJadual(d) })
  }
  async function buang(a, i) {
    if (await sahkan({ tajuk: "Buang agihan ini?", mesej: `Agihan ${i + 1}, RM ${a.jumlah || 0}, akan dibuang dan baki dikira semula.`, labelYa: "Buang", bahaya: true })) kemas(d => { d.agihan = d.agihan.filter((_, k) => k !== i) })
  }
  return (
    <Helaian tajuk="Agihan bendahari" sub="Perubahan disimpan secara automatik" onTutup={onTutup}>
      {(data.agihan || []).map((a, i) => {
        const sp = slotPermulaan[i]
        return (
          <div key={a.id} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            {nombor(`Agihan ${i + 1} (RM), dari ${sp ? `${[sp.hari, formatTarikh(sp.tarikh) || sp.tarikh].filter(Boolean).join(" ")}, ${sp.waktu}` : i === 0 ? "kuliah pertama" : "belum digunakan"}`, a.jumlah, v => kemas(d => { d.agihan[i].jumlah = v }))}
            <button type="button" aria-label={`Buang agihan ${i + 1}`} onClick={() => buang(a, i)} style={{ width: 48, height: 50, border: "none", background: "none", color: C.danger, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}><Trash2 size={20} aria-hidden="true" /></button>
          </div>
        )
      })}
      <Butang varian="sekunder" ikon={Plus} onClick={() => kemas(d => { d.agihan = [...(d.agihan || []), agihKosong()] })} style={{ minHeight: 50, borderRadius: 16, fontSize: 16 }}>Tambah agihan</Butang>
      <div style={{ ...h, display: "flex", justifyContent: "space-between" }}><span>Jumlah agihan</span><span>RM {totalAgihan}</span></div>
      <Butang varian="hantu" onClick={kiraSemula} style={{ fontSize: 15, color: C.navyTxt }}>Kira semula daripada jadual</Butang>

      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16, ...h }}>Baki dari bulan lalu</div>
      {[["Subuh", "subuhSet", "kadarSubuh", pb.kadarSubuh, pb.subuhTotal, 150], ["Selain Subuh", "selainSubuhSet", "kadarSelain", pb.kadarSelain, pb.selainTotal, 100]].map(([nama, kSet, kKadar, kadar, jumlah, lalai]) => (
        <div key={nama}>
          <div style={{ fontSize: 16, fontWeight: "700", display: "flex", justifyContent: "space-between", marginBottom: 6 }}><span>{nama}</span><span>RM {jumlah}</span></div>
          <div style={{ display: "flex", gap: 10 }}>
            {nombor("Bilangan kuliah", data.bakiLalu?.[kSet] || 0, v => kemas(d => { d.bakiLalu = { ...d.bakiLalu, [kSet]: v } }))}
            {nombor("RM setiap kuliah", kadar, v => kemas(d => { d.bakiLalu = { ...d.bakiLalu, [kKadar]: v || lalai } }))}
          </div>
        </div>
      ))}
      <label style={kecil}>Catatan
        <input value={data.bakiLalu?.catatan || ""} onChange={e => kemas(d => { d.bakiLalu = { ...d.bakiLalu, catatan: e.target.value } })} style={{ ...medan, marginTop: 4, fontWeight: 400, fontSize: 16 }} />
      </label>
      <Butang onClick={onTutup} style={{ minHeight: 52, borderRadius: 16, fontSize: 16 }}>Siap</Butang>
    </Helaian>
  )
}

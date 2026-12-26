import { useState } from "react"
import { ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { GILIRAN, NAMA_WAKTU, PERANAN, kuota } from "../../biro/pegawai.js"
import { formatTarikh } from "../../biro/tarikh.js"
import { Baris } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { PilihNama } from "./NamaPegawai.jsx"

/** Merancang satu hari: satu tekan mengisi lima waktu, atau pilih satu waktu sahaja. `onIsi(waktu | null, peranan, nama)`. */
export default function RancangHari({ data, hari, seterusnya, onIsi, onSeterusnya, onTutup }) {
  const { C } = useTheme()
  const [waktu, setWaktu] = useState(null)
  const dilihat = waktu ? hari.slots.filter(s => s.waktu === waktu) : hari.slots
  const bertembung = hari.slots.filter(s => s.imam && s.imam === s.bilal)
  return (
    <Helaian atas={formatTarikh(hari.tarikh)} tajuk={hari.hari} onTutup={onTutup}>
      <div role="radiogroup" aria-label="Waktu" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
        {[null, ...NAMA_WAKTU].map(w => (
          <button key={w || "semua"} type="button" role="radio" aria-checked={waktu === w} onClick={() => setWaktu(w)} style={{ minHeight: 46, padding: 0, borderRadius: 14, border: `1px solid ${waktu === w ? C.navy : C.border}`, background: waktu === w ? C.navy : "transparent", color: waktu === w ? "white" : C.txt, fontSize: 15, fontWeight: "700", fontFamily: "inherit", cursor: "pointer" }}>{w || "Sehari"}</button>
        ))}
      </div>
      {PERANAN.map(([p, l]) => {
        const nama = [...new Set(dilihat.map(s => s[p]))], k = Object.fromEntries(kuota(data, p).map(x => [x.nama, x.waktu]))
        return (
          <Baris key={p} label={nama.length > 1 ? `${l}: ${nama.map(n => n || "belum diisi").join(", ")}` : l}>
            <PilihNama label={l} senarai={GILIRAN[p]} nilai={nama.length === 1 ? nama[0] : ""} nota={n => `${k[n] || 0} waktu`} onPilih={n => onIsi(waktu, p, n)} />
          </Baris>
        )
      })}
      {bertembung.length > 0 && <p role="status" style={{ margin: 0, padding: "10px 14px", borderRadius: 14, background: C.warningLt, color: C.warningTxt, fontSize: 15, lineHeight: 1.45 }}>{bertembung[0].imam} dipilih sebagai imam dan bilal pada waktu yang sama ({bertembung.length === 5 ? "sehari" : bertembung.map(s => s.waktu).join(", ")}).</p>}
      <div style={{ display: "flex", gap: 10 }}>
        <Butang varian={seterusnya ? "sekunder" : "utama"} onClick={onTutup}>Siap</Butang>
        {seterusnya && <Butang onClick={() => { setWaktu(null); onSeterusnya() }}>{seterusnya.hari}, {+seterusnya.tarikh.slice(8)}<ChevronRight size={20} aria-hidden="true" /></Butang>}
      </div>
    </Helaian>
  )
}

import { useState } from "react"
import { ArrowLeftRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { batalTukar, terapTukar } from "../../biro/tukarTugas.js"
import Butang from "../../components/ui/Butang.jsx"
import SenaraiTukar from "./SenaraiTukar.jsx"
import TukarTugas from "./TukarTugas.jsx"

/** Tab Tukar (biro): merekod pertukaran yang dibuat pada papan fizikal, dan semua tukaran bulan ini termasuk yang dibuat oleh pegawai sendiri.
 *  `onTerap(fn)` mengubah salinan jadual, menyimpannya, dan memulangkan "ok" atau "gagal". */
export default function TabTukar({ data, onTerap }) {
  const { C } = useTheme()
  const { sahkan } = useUi()
  const [buka, setBuka] = useState(false), [sibuk, setSibuk] = useState("")
  const kecil = { fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  async function batal(t) {
    if (!(await sahkan({ tajuk: "Batalkan tukaran?", mesej: `Tugas ${t.a} dan ${t.b} akan kembali seperti sebelum ditukar.`, labelYa: "Ya, batalkan", labelBatal: "Kekalkan" }))) return
    setSibuk(t.id)
    await onTerap(d => batalTukar(d, t.id))
    setSibuk("")
  }
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px 32px" }}>
      <p style={{ ...kecil, margin: "0 2px 12px" }}>Untuk dua pegawai yang bertukar tugas secara sukarela. Jika pegawai tidak hadir, guna tab Ganti.</p>
      <Butang ikon={ArrowLeftRight} onClick={() => setBuka(true)}>Tukar tugas</Butang>
      <h2 style={{ fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "24px 0 0" }}>Tukaran bulan ini</h2>
      {data.tukaran?.length ? <SenaraiTukar data={data} sibuk={sibuk} onBatal={batal} /> : <p style={{ ...kecil, margin: "8px 2px 0" }}>Belum ada tukaran. Tukaran yang dibuat oleh pegawai dalam pautan mereka juga dipaparkan di sini.</p>}
      {buka && <TukarTugas data={data} onSimpan={t => onTerap(d => terapTukar(d, { ...t, id: crypto.randomUUID(), oleh: "", pada: new Date().toISOString() }))} onTutup={() => setBuka(false)} />}
    </div>
  )
}

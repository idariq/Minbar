import { useState } from "react"
import { Download, Share } from "lucide-react"
import { iphone } from "../pasang.js"
import { muatTurun } from "../muatTurun.js"
import { buatSalinan, tandaSalinan } from "../biro/salinanData.js"
import { useTheme } from "../context/ThemeContext.jsx"
import { useUi } from "../context/UiContext.jsx"
import BorangKataLaluan from "./BorangKataLaluan.jsx"
import Butang from "./ui/Butang.jsx"
import Helaian from "./ui/Helaian.jsx"

/** Muat turun semua data: sahkan kata laluan, sediakan fail, kemudian simpan (ketukan kedua, kerana telefon hanya membuka menu simpan serta-merta selepas ditekan).
 *  `onSiap` dipanggil selepas fail disimpan. */
export default function SalinanData({ onTutup, onSiap }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [maju, setMaju] = useState(""), [siap, setSiap] = useState(null), [ralat, setRalat] = useState("")
  const teks = { margin: "0 0 14px", fontSize: 15, lineHeight: 1.5, color: C.txtMuted }

  async function sedia() {
    setRalat("")
    try { setSiap(await buatSalinan(setMaju)) }
    catch { setRalat("Data tidak dapat dibaca sepenuhnya, jadi tiada fail dibuat. Semak sambungan internet, kemudian cuba lagi.") }
    finally { setMaju("") }
  }
  async function simpan() {
    const { fail } = siap
    if (iphone && navigator.canShare?.({ files: [fail] })) {
      try { await navigator.share({ files: [fail] }) } catch (e) {
        if (e?.name !== "AbortError") notis("Fail tidak dapat disimpan. Cuba lagi.")
        return
      }
    } else {
      const url = URL.createObjectURL(fail)
      muatTurun(url, fail.name)
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    }
    tandaSalinan(); notis("Salinan data dimuat turun", "ok"); onSiap?.(); onTutup()
  }
  const saiz = siap && Math.max(0.1, siap.fail.size / 1048576).toFixed(1)

  return (
    <Helaian tajuk={siap ? "Salinan data sedia" : "Muat turun semua data"} onTutup={() => !maju && onTutup()}>
      {!siap ? <>
        <p style={teks}>Semua rekod dan gambar disimpan dalam satu fail, sebagai simpanan jika data dalam sistem hilang. Masukkan kata laluan untuk teruskan.</p>
        {ralat && <p role="alert" style={{ margin: "0 0 14px", padding: 12, borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 15, lineHeight: 1.45 }}>{ralat}</p>}
        <BorangKataLaluan label="Sediakan fail" sibuk={maju || "Menyediakan…"} ikon={Download} onSah={sedia} />
      </> : <>
        <ul style={{ margin: "0 0 14px", paddingLeft: 20, fontSize: 16, lineHeight: 1.6, color: C.txt }}>
          <li>{siap.bil.bulan} bulan jadual kuliah</li>
          <li>{siap.bil.pegawai} bulan jadual imam dan bilal</li>
          <li>{siap.bil.penceramah} penceramah</li>
          <li>{siap.bil.gambar} gambar</li>
        </ul>
        {siap.gagal > 0 && <p role="alert" style={{ margin: "0 0 14px", padding: 12, borderRadius: 14, background: C.warningLt, color: C.warningTxt, fontSize: 15, lineHeight: 1.45 }}>{siap.gagal} gambar tidak dapat diambil. Rekod yang lain lengkap.</p>}
        <p style={teks}>Fail ini ({saiz} MB) mengandungi nombor telefon dan akaun bank penceramah. Simpan di tempat peribadi dan jangan hantar ke kumpulan WhatsApp. Pautan pegawai dan PIN tidak disertakan.</p>
        <Butang ikon={iphone ? Share : Download} onClick={simpan}>Simpan fail</Butang>
      </>}
    </Helaian>
  )
}

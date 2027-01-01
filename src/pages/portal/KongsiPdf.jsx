import { useEffect, useState } from "react"
import { Download, FileText } from "lucide-react"
import { muatTurun } from "../../muatTurun.js"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { janaPdfPapan } from "../../biro/jana/papanPegawai.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { jam12, sekarangMalaysia } from "../../biro/waktuSolat.js"
import Butang from "../../components/ui/Butang.jsx"

/** Butang dalam papan yang dibesarkan: kongsi papan sebulan sebagai PDF melalui menu kongsi telefon; dimuat turun jika peranti tidak menyokongnya.
 *  PDF disediakan lebih awal kerana telefon hanya membuka menu kongsi serta-merta selepas ditekan. */
export default function KongsiPdf({ bulan, hanya }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [siap, setSiap] = useState(null) // { bulan, hanya, fail } atau { bulan, hanya, gagal }
  const [cuba, setCuba] = useState(0)
  useEffect(() => {
    let batal = false
    const { iso, minit } = sekarangMalaysia()
    janaPdfPapan({ bulan: bulan.bulan, data: bulan.data, hanya }, `Dijana pada ${tarikhPenuh(iso)} ${iso.slice(0, 4)}, ${jam12(minit)}`)
      .then(fail => { if (!batal) setSiap({ bulan, hanya, fail }) }, () => { if (!batal) setSiap({ bulan, hanya, gagal: true }) })
    return () => { batal = true }
  }, [bulan, hanya, cuba])
  const kini = siap?.bulan === bulan && siap.hanya === hanya ? siap : null, fail = kini?.fail
  const boleh = !!fail && !!navigator.canShare?.({ files: [fail] })

  function simpan() {
    const url = URL.createObjectURL(fail)
    muatTurun(url, fail.name)
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
  async function tekan() {
    if (kini.gagal) { setSiap(null); setCuba(n => n + 1); return }
    if (!boleh) { simpan(); return }
    try { await navigator.share({ files: [fail] }) } catch (e) {
      if (e?.name === "AbortError") return // menu ditutup oleh pengguna
      simpan(); notis("Menu kongsi tidak dapat dibuka. PDF dimuat turun, dan boleh dilampirkan dalam WhatsApp.")
    }
  }
  const teks = !kini ? "Menyediakan PDF…" : kini.gagal ? "PDF gagal. Cuba lagi" : boleh ? "Kongsi PDF" : "Muat turun PDF"
  return <Butang ikon={fail && !boleh ? Download : FileText} disabled={!kini} onClick={tekan} style={{ flex: 1.5, minHeight: 52, background: C.hijauPadat, color: "white" }}>{teks}</Butang>
}

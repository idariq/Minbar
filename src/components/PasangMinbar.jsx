import { useEffect, useState } from "react"
import { Download, Smartphone } from "lucide-react"
import { useTheme } from "../context/ThemeContext.jsx"
import { useUi } from "../context/UiContext.jsx"
import { iphone, mintaPasang, tandaPasang, tangguhPasang, useStatusPasang } from "../pasang.js"
import Butang from "./ui/Butang.jsx"
import Helaian from "./ui/Helaian.jsx"

const LANGKAH = iphone
  ? [<>Tekan butang <strong>Kongsi</strong> (kotak dengan anak panah ke atas).</>, <>Pilih <strong>Tambah ke Skrin Utama</strong> (Add to Home Screen).</>, <>Tekan <strong>Tambah</strong> (Add).</>]
  : [<>Tekan <strong>⋮</strong> di penjuru atas skrin.</>, <>Jika ada <strong>Buka dalam Chrome</strong> (Open in Chrome), tekan. Kemudian tekan <strong>⋮</strong> sekali lagi.</>, <>Pilih <strong>Tambah ke skrin utama</strong> atau <strong>Pasang aplikasi</strong> (Add to Home screen).</>]

function Tetingkap({ onTutup }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [langkah, setLangkah] = useState(false)
  async function pasang() {
    const hasil = iphone ? "langkah" : await mintaPasang()
    if (hasil === "langkah") return setLangkah(true)
    if (hasil === "ya") { tandaPasang(); notis("Ikon Minbar akan muncul di skrin utama.", "ok") }
    onTutup()
  }
  return (
    <Helaian tajuk="Pasang Minbar" sub="Buka terus dari skrin utama, tanpa mencari mesej WhatsApp." onTutup={onTutup}>
      {langkah ? <>
        <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 14 }}>
          {LANGKAH.map((l, i) => (
            <li key={i} style={{ display: "flex", gap: 12, fontSize: 17, lineHeight: 1.45 }}>
              <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 16, flexShrink: 0, display: "grid", placeItems: "center", background: C.navy, color: "white", fontSize: 16, fontWeight: "700" }}>{i + 1}</span>
              <span style={{ flex: 1, minWidth: 0, paddingTop: 3 }}>{l}</span>
            </li>
          ))}
        </ol>
        <Butang onClick={onTutup}>Faham</Butang>
      </> : <>
        <Butang ikon={Download} onClick={pasang} style={{ minHeight: 58, fontSize: 18 }}>Pasang</Butang>
        <Butang varian="sekunder" onClick={onTutup}>Nanti</Butang>
      </>}
    </Helaian>
  )
}

/** Tawaran memasang pautan sebagai ikon: tetingkap sekali sahaja, kemudian satu baris kecil sehingga dipasang. */
export default function PasangMinbar({ style }) {
  const { C } = useTheme()
  const status = useStatusPasang()
  const [buka, setBuka] = useState(status === "")
  // Ditanya sekali sahaja: sebaik dipaparkan, lain kali hanya baris kecil
  useEffect(() => { if (status === "") tangguhPasang() }, [status])
  if (status === "siap" && !buka) return null
  return <>
    <button type="button" onClick={() => setBuka(true)} style={{ width: "100%", minHeight: 52, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, border: "none", background: "none", color: C.navyTxt, fontFamily: "inherit", fontSize: 16, fontWeight: "700", cursor: "pointer", ...style }}>
      <Smartphone size={20} aria-hidden="true" /> Pasang Minbar
    </button>
    {buka && <Tetingkap onTutup={() => setBuka(false)} />}
  </>
}

import { useEffect, useRef, useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { UKURAN, janaPapanPegawai, letakHari } from "../../biro/jana/papanPegawai.js"

const TINGGI = 770, SKALA = TINGGI / UKURAN.T // nama dalam papan kekal boleh dibaca; selebihnya ditatal

/** Papan sebulan untuk dilihat, dibuka pada hari ini. Lajur waktu dan nama hari kekal kelihatan semasa papan digerakkan. `onPenuh` = lihat dan muat turun. */
export default function PapanLihat({ data, bulan, hariIni, onPenuh }) {
  const { C } = useTheme()
  const [hasil, setHasil] = useState(null) // null = sedang disediakan | { url } | { gagal }
  const bekas = useRef(null), url = hasil?.url

  useEffect(() => {
    let batal = false
    janaPapanPegawai({ bulan, data, hariIni }).then(p => !batal && setHasil({ url: p.dataUrl }), () => !batal && setHasil({ gagal: true }))
    return () => { batal = true }
  }, [bulan, data, hariIni])
  useEffect(() => {
    const hari = letakHari(bulan, hariIni), el = bekas.current
    if (!url || !hari || !el) return
    el.scrollLeft = (hari.x + UKURAN.kiri / 2) * SKALA - el.clientWidth / 2
    el.scrollTop = (hari.y - (UKURAN.kepala + UKURAN.atas) / 2) * SKALA - el.clientHeight / 2
  }, [url, bulan, hariIni])

  if (!url) return <p role="status" style={{ flex: 1, margin: 0, padding: "40px 28px", textAlign: "center", fontSize: 16, lineHeight: 1.5, color: C.txtMuted }}>{hasil?.gagal ? "Papan tidak dapat dipaparkan. Tekan Ganti untuk melihat jadual." : "Menyediakan papan…"}</p>
  const keping = (x, y, l, t) => ({ position: "absolute", left: x * SKALA, top: (y - UKURAN.kepala) * SKALA, width: l * SKALA, height: t * SKALA, overflow: "hidden", background: "white" })
  const gambar = (x, y) => ({ position: "absolute", left: -x * SKALA, top: -y * SKALA, height: TINGGI, maxWidth: "none", display: "block" })
  const { L, T, kiri, kepala, atas, bawah } = UKURAN
  return (
    <div ref={bekas} data-leret-hujung className="papan-lihat" role="region" aria-label="Papan sebulan" tabIndex={0} style={{ flex: 1, minHeight: 0, overflow: "auto", overscrollBehavior: "contain", background: "white", borderTop: `1px solid ${C.border}` }}>
      <div style={{ position: "relative", width: L * SKALA, height: (T - kepala) * SKALA, margin: "0 auto" }}>
        {/* Salinan lajur waktu dan baris hari yang melekat pada tepi */}
        <div aria-hidden="true" style={{ position: "sticky", top: 0, height: 0, zIndex: 2, pointerEvents: "none" }}>
          <div style={keping(0, kepala, L, atas - kepala)}><img src={url} alt="" style={gambar(0, kepala)} /></div>
          <div style={{ position: "sticky", left: 0, width: 0, height: 0 }}><div style={keping(0, kepala, kiri, atas - kepala)} /></div>
        </div>
        <div aria-hidden="true" style={{ position: "sticky", left: 0, width: 0, height: 0, zIndex: 1, pointerEvents: "none" }}>
          <div style={keping(0, atas, kiri, bawah - atas)}><img src={url} alt="" style={gambar(0, atas)} /></div>
        </div>
        <button type="button" onClick={onPenuh} aria-label="Besarkan papan" style={{ ...keping(0, kepala, L, T - kepala), padding: 0, border: "none", cursor: "zoom-in" }}>
          <img src={url} alt="Papan imam dan bilal sebulan" style={gambar(0, kepala)} />
        </button>
      </div>
    </div>
  )
}

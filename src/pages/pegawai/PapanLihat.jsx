import { useEffect, useRef, useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { UKURAN, janaPapanPegawai, letakHari } from "../../biro/jana/papanPegawai.js"
import { PERANAN, WARNA_PAPAN, diganti, kuota, semuaSlot, warnaMagnet } from "../../biro/pegawai.js"
import { timData } from "../../biro/timPegawai.js"

const TINGGI = 770, SKALA = TINGGI / UKURAN.T // nama dalam papan kekal boleh dibaca; selebihnya ditatal

/** Warna dan bilangan waktu setiap pegawai, seringkas mungkin supaya papan mendapat ruang. Kekal di bawah papan, tidak ikut tatal. */
function PetunjukWarna({ data }) {
  const { C } = useTheme()
  const tim = timData(data), ganti = semuaSlot(data).some(s => PERANAN.some(([p]) => diganti(s, p)))
  const tanda = { flexShrink: 0, boxSizing: "border-box", width: 14, height: 14, borderRadius: "50%", border: `1px solid ${WARNA_PAPAN.garis}` }
  const butir = { display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }
  return (
    <div role="group" aria-label="Petunjuk warna" style={{ flexShrink: 0, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 28px", padding: "4px 8px", background: C.card, borderTop: `1px solid ${C.border}`, color: C.txt, fontSize: 14, fontWeight: "600", lineHeight: "20px" }}>
      {PERANAN.map(([p, l]) => (
        <div key={p} style={{ display: "flex", gap: 8 }}>
          <strong style={{ flex: "0 0 38px" }}>{l}</strong>
          <div style={{ display: "flex", flexWrap: "wrap", columnGap: 12, minWidth: 0 }}>
            {kuota(data, p).map(k => <span key={k.nama} style={butir}><span aria-hidden="true" style={{ ...tanda, background: warnaMagnet(k.nama, p, tim) }} />{k.nama} {k.waktu}</span>)}
          </div>
        </div>
      ))}
      {ganti && <span style={butir}><span aria-hidden="true" style={{ ...tanda, width: 20, borderRadius: 4, borderWidth: 3 }} />Pengganti</span>}
    </div>
  )
}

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
  const { L, kiri, kepala, atas, bawah } = UKURAN, tamat = bawah + 12 // kaki gambar digantikan oleh PetunjukWarna
  return (<>
    <div ref={bekas} data-leret-hujung className="papan-lihat" role="region" aria-label="Papan sebulan" tabIndex={0} style={{ flex: 1, minHeight: 0, overflow: "auto", overscrollBehavior: "contain", background: "white", borderTop: `1px solid ${C.border}` }}>
      <div style={{ position: "relative", width: L * SKALA, height: (tamat - kepala) * SKALA, margin: "0 auto" }}>
        {/* Salinan lajur waktu dan baris hari yang melekat pada tepi */}
        <div aria-hidden="true" style={{ position: "sticky", top: 0, height: 0, zIndex: 2, pointerEvents: "none" }}>
          <div style={{ ...keping(0, kepala, L, atas - kepala), boxShadow: "0 -2px 0 white" }}><img src={url} alt="" style={gambar(0, kepala)} /></div>
          <div style={{ position: "sticky", left: 0, width: 0, height: 0 }}><div style={{ ...keping(0, kepala, kiri, atas - kepala), boxShadow: "0 -2px 0 white" }} /></div>
        </div>
        <div aria-hidden="true" style={{ position: "sticky", left: 0, width: 0, height: 0, zIndex: 1, pointerEvents: "none" }}>
          <div style={keping(0, atas, kiri, bawah - atas)}><img src={url} alt="" style={gambar(0, atas)} /></div>
        </div>
        <button type="button" onClick={onPenuh} aria-label="Besarkan papan" style={{ ...keping(0, kepala, L, tamat - kepala), padding: 0, border: "none", cursor: "zoom-in" }}>
          <img src={url} alt="Papan imam dan bilal sebulan" style={gambar(0, kepala)} />
        </button>
      </div>
    </div>
    <PetunjukWarna data={data} />
  </>)
}

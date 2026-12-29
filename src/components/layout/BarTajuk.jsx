import { ArrowLeft, ChevronDown } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { LANGIT, lapisKertas } from "../../constants/langit.js"
import { Awan, FotoMasjid, LangitBertukar, Suria, TepiKertas } from "../ui/Langit.jsx"

/** Kepala skrin seragam: jalur langit nipis ikut waktu, tajuk besar, butang kembali bulat (pilihan) dan `sub` (satu baris kecil, cth. status simpan).
 *  `kanan` = satu butang di hujung kanan (lihat ButangTajuk). Skrin tanpa kedua-dua butang itu memaparkan masjid kecil. `amaran` = `sub` ialah masalah yang perlu dilihat. */
export default function BarTajuk({ tajuk, sub, amaran = false, onKembali, kanan }) {
  const { C, langit } = useTheme()
  const berbutang = !!(onKembali || kanan)
  return (
    <header data-langit={langit} style={{ background: `${LANGIT[langit].bar} 0 0 / 100% calc(100% - 8px) no-repeat`, color: "white", padding: "14px 20px 34px", display: "flex", alignItems: "center", gap: 14, flexShrink: 0, position: "sticky", top: 0, zIndex: 40, overflow: "hidden" }}>
      <div aria-hidden="true" style={{ position: "absolute", inset: "0 0 8px", overflow: "hidden" }}><LangitBertukar>{l => { const { bar, awan, malam } = LANGIT[l]; return <div style={{ position: "absolute", inset: 0, background: bar }}>
        <svg width="190" height="60" viewBox="0 0 190 60" style={{ position: "absolute", right: 0, bottom: -8 }}>
          {berbutang ? <><Suria waktu={l} x={152} y={38} z={0.54} /><Awan x={172} y={44} z={0.42} warna={awan[1]} /><Awan x={118} y={46} z={0.3} warna={awan[0]} /></>
            : <Awan x={66} y={44} z={0.32} warna={awan[0]} />}
        </svg>
        {!berbutang && <FotoMasjid malam={malam} lebar={112} style={{ right: -8, bottom: -8 }} />}
      </div> }}</LangitBertukar></div>
      <TepiKertas tinggi={16} jejari={20} lapis={lapisKertas(langit)} warna={C.bg} />
      {onKembali && (
        <button type="button" onClick={onKembali} aria-label="Kembali" style={{
          position: "relative", width: 48, height: 48, borderRadius: 24, border: "none", background: C.card, color: C.txt, cursor: "pointer",
          display: "grid", placeItems: "center", flexShrink: 0, boxShadow: "0 3px 8px rgba(0,0,0,0.28)",
        }}><ArrowLeft size={22} aria-hidden="true" /></button>
      )}
      <div style={{ position: "relative", flex: 1, minWidth: 0, paddingRight: berbutang ? 0 : 88 }}>
        <h1 style={{ fontWeight: "800", fontSize: kanan ? "clamp(18px, 5.4vw, 25px)" : 25, lineHeight: 1.2, letterSpacing: kanan ? "-0.035em" : "-0.02em", overflowWrap: "break-word" }}>{tajuk}</h1>
        {sub && <div role="status" style={{ fontSize: 14, lineHeight: 1.4, fontWeight: amaran ? "700" : "500", color: amaran ? "#ffe08a" : "white", marginTop: 2 }}>{sub}</div>}
      </div>
      {kanan && <div style={{ position: "relative", flexShrink: 0 }}>{kanan}</div>}
    </header>
  )
}

/** Nama bulan sebagai `tajuk` BarTajuk: tekan untuk memilih bulan lain. Sama dalam Kuliah dan Pegawai. */
export function TajukBulan({ label, onTekan }) {
  return (
    <button type="button" onClick={onTekan} style={{ minHeight: 44, margin: "-7px 0", maxWidth: "100%", border: "none", background: "none", padding: 0, color: "inherit", font: "inherit", letterSpacing: "inherit", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
      {label}<ChevronDown size={24} aria-label="Pilih bulan" style={{ flexShrink: 0 }} />
    </button>
  )
}

/** Butang dalam kepala skrin, sepadan dengan butang kembali. */
export function ButangTajuk({ children, style, ...rest }) {
  const { C } = useTheme()
  return <button type="button" {...rest} style={{ height: 48, padding: "0 18px", borderRadius: 24, border: "none", background: C.card, color: C.navyTxt, fontSize: 16, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", boxShadow: "0 3px 8px rgba(0,0,0,0.28)", ...style }}>{children}</button>
}

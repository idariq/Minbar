import { useTheme } from "../../context/ThemeContext.jsx"
import { LANGIT } from "../../constants/langit.js"

// Kepingan hiasan langit yang dikongsi kepala tinggi (Pemandangan) dan kepala nipis (BarTajuk). Semuanya aria-hidden oleh induknya.
const bayang = { filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.28))" }
const bucuBintang = (bucu, luar, dalam) => Array.from({ length: bucu * 2 }, (_, i) => {
  const t = i / bucu * Math.PI, r = i % 2 ? dalam : luar
  return `${(Math.cos(t) * r).toFixed(1)},${(Math.sin(t) * r).toFixed(1)}`
}).join(" ")

export function Awan({ x, y, z, warna }) {
  return (
    <g className="awan"><g transform={`translate(${x} ${y}) scale(${z})`} fill={warna} style={bayang}>
      <rect x="-60" y="-17" width="120" height="22" rx="11" /><circle cx="-31" cy="-18" r="19" /><circle cx="-4" cy="-29" r="26" /><circle cx="28" cy="-19" r="20" />
    </g></g>
  )
}

export const Bintang = ({ x, y, r }) => <polygon points={bucuBintang(4, r, r * 0.42)} transform={`translate(${x} ${y})`} fill="#ffe9a8" />

const jasad = l => (l === "fajar" ? "" : l === "siang" || l === "petang" ? "matahari" : "bulan")

/** Matahari (siang, petang) atau bulan (senja, malam). Fajar: tiada. */
export function Suria({ waktu, x, y, z = 1 }) {
  if (!jasad(waktu)) return null
  return (
    <g className="suria"><g transform={`translate(${x} ${y}) scale(${z})`} style={bayang}>
      {jasad(waktu) === "matahari" ? <><polygon points={bucuBintang(16, 25, 19)} fill="#ffd76a" /><circle r="14.5" fill="#ffe9a8" /></>
        : <path d="M8 -18A20 20 0 1 0 19 8A16 16 0 0 1 8 -18Z" fill="#ffe9a8" />}
    </g></g>
  )
}

export const FotoMasjid = ({ malam, lebar, style }) => (
  <img src={malam ? "/masjid-malam.webp" : "/masjid-siang.webp"} alt="" width={lebar} height={Math.round(lebar * 626 / 922)} onError={e => { e.target.style.visibility = "hidden" }}
    style={{ position: "absolute", filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.4))", ...style }} />
)

/** Latar langit skrin penuh untuk pratonton gambar dan dokumen. `nipis` = rona gelap sahaja tanpa hiasan (di belakang tulisan putih). */
export function LatarLangit({ nipis = false }) {
  const { langit } = useTheme()
  const { latar, bar, awan } = LANGIT[langit]
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", background: nipis ? bar : latar }}>
      {!nipis && <>
        <svg width="390" height="190" viewBox="0 0 390 190" style={{ position: "absolute", left: 0, top: 0 }}><Suria waktu={langit} x={52} y={50} /><Awan x={176} y={76} z={0.6} warna={awan[0]} /><Awan x={8} y={150} z={0.8} warna={awan[1]} /></svg>
        <svg width="390" height="190" viewBox="0 0 390 190" style={{ position: "absolute", right: 0, bottom: 60 }}><Awan x={372} y={70} z={0.9} warna={awan[0]} /><Awan x={300} y={140} z={0.7} warna={awan[1]} /></svg>
      </>}
    </div>
  )
}

/** Langit yang boleh bertukar: `children(langit)` melukis satu langit penuh. Semasa pertukaran, langit lama kekal di bawah
 *  (matahari atau bulannya terbenam) sementara langit baharu muncul di atasnya. Animasi: index.css. */
export function LangitBertukar({ children }) {
  const { langit, langitLalu } = useTheme()
  const tetap = langitLalu && jasad(langit) === jasad(langitLalu) ? " jasad-tetap" : ""
  return (langitLalu ? [langitLalu, langit] : [langit]).map(l => (
    <div key={l} className={langitLalu ? (l === langit ? "langit-masuk" : "langit-keluar") + tetap : undefined} style={{ position: "absolute", inset: 0 }}>{children(l)}</div>
  ))
}

/** Tepi kertas tempat kandungan bermula (dua lapis). */
export const TepiKertas = ({ tinggi, jejari, lapis, warna }) => [[tinggi + 7, jejari + 2, lapis], [tinggi, jejari, warna]].map(([t, j, w], i) => (
  <div key={i} aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: i ? -1 : 4, height: i ? t + 1 : t - 4, borderRadius: `${j}px ${j}px 0 0`, background: w, transition: "background 3s", boxShadow: "0 -3px 10px rgba(0,0,0,0.22)" }} />
))

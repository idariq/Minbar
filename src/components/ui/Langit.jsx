// Kepingan hiasan langit yang dikongsi kepala tinggi (Pemandangan) dan kepala nipis (BarTajuk). Semuanya aria-hidden oleh induknya.
const bayang = { filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.28))" }
const bucuBintang = (bucu, luar, dalam) => Array.from({ length: bucu * 2 }, (_, i) => {
  const t = i / bucu * Math.PI, r = i % 2 ? dalam : luar
  return `${(Math.cos(t) * r).toFixed(1)},${(Math.sin(t) * r).toFixed(1)}`
}).join(" ")

export function Awan({ x, y, z, warna }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${z})`} fill={warna} style={bayang}>
      <rect x="-60" y="-17" width="120" height="22" rx="11" /><circle cx="-31" cy="-18" r="19" /><circle cx="-4" cy="-29" r="26" /><circle cx="28" cy="-19" r="20" />
    </g>
  )
}

export const Bintang = ({ x, y, r }) => <polygon points={bucuBintang(4, r, r * 0.42)} transform={`translate(${x} ${y})`} fill="#ffe9a8" />

/** Matahari (siang) atau bulan (senja, malam). Fajar: tiada. */
export function Suria({ waktu, x, y, z = 1 }) {
  if (waktu === "fajar") return null
  return (
    <g transform={`translate(${x} ${y}) scale(${z})`} style={bayang}>
      {waktu === "siang" ? <><polygon points={bucuBintang(16, 25, 19)} fill="#ffd76a" /><circle r="14.5" fill="#ffe9a8" /></>
        : <path d="M8 -18A20 20 0 1 0 19 8A16 16 0 0 1 8 -18Z" fill="#ffe9a8" />}
    </g>
  )
}

export const FotoMasjid = ({ malam, lebar, style }) => (
  <img src={malam ? "/masjid-malam.webp" : "/masjid-siang.webp"} alt="" width={lebar} height={Math.round(lebar * 626 / 922)} onError={e => { e.target.style.visibility = "hidden" }}
    style={{ position: "absolute", filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.4))", ...style }} />
)

/** Tepi kertas tempat kandungan bermula (dua lapis). */
export const TepiKertas = ({ tinggi, jejari, lapis, warna }) => [[tinggi + 7, jejari + 2, lapis], [tinggi, jejari, warna]].map(([t, j, w], i) => (
  <div key={i} aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: i ? -1 : 4, height: i ? t + 1 : t - 4, borderRadius: `${j}px ${j}px 0 0`, background: w, boxShadow: "0 -3px 10px rgba(0,0,0,0.22)" }} />
))

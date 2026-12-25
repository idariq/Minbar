import { useEffect, useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { langitSemasa, sekarangMalaysia } from "../../biro/waktuSolat.js"

const TINGGI = 240
// Rona langit sepadan dengan poster (biro/jana/ronaPoster.js). lapis = tepi kertas di atas kandungan.
const LANGIT = {
  fajar: { latar: "linear-gradient(#14215a 0%, #2f4590 40%, #8d74a0 72%, #eba386 100%)", awan: ["#b9aace", "#d9b9c4"], lapis: "#ffd9c2", malam: true },
  siang: { latar: "linear-gradient(#07609a 0%, #0c76b4 45%, #4db5e6 80%, #a3dcf7 100%)", awan: ["#cfeaf8", "#ffffff"], lapis: "#d6f0ff" },
  senja: { latar: "linear-gradient(#2b1145 0%, #7d2352 48%, #d4563c 82%, #f08a3c 100%)", awan: ["#c46a78", "#f0a07a"], lapis: "#ffcf9e", malam: true, bulan: true },
  malam: { latar: "linear-gradient(#0b1437 0%, #1a2c6c 60%, #35489a 100%)", awan: ["#5968ab", "#7f8cc4"], lapis: "#c3cdf5", malam: true, bulan: true },
}
const bayang = { filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.28))" }
const bintang = (bucu, luar, dalam) => Array.from({ length: bucu * 2 }, (_, i) => {
  const t = i / bucu * Math.PI, r = i % 2 ? dalam : luar
  return `${(Math.cos(t) * r).toFixed(1)},${(Math.sin(t) * r).toFixed(1)}`
}).join(" ")

function Awan({ x, y, z, warna }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${z})`} fill={warna} style={bayang}>
      <rect x="-60" y="-17" width="120" height="22" rx="11" /><circle cx="-31" cy="-18" r="19" /><circle cx="-4" cy="-29" r="26" /><circle cx="28" cy="-19" r="20" />
    </g>
  )
}

/** Lapisan lukisan selebar 390px yang melekat pada satu sisi, supaya susunannya kekal pada semua lebar skrin. */
const Lapisan = ({ sisi, children }) => <svg width="390" height={TINGGI} viewBox={`0 0 390 ${TINGGI}`} aria-hidden="true" style={{ position: "absolute", top: 0, [sisi]: 0 }}>{children}</svg>

/** Kepala bergaya kertas: langit ikut waktu semasa, masjid, dan tepi kertas tempat kandungan bermula. `children` di atas langit (teks putih). */
export default function Pemandangan({ children }) {
  const { C, resolvedTheme } = useTheme()
  const [waktu, setWaktu] = useState(() => langitSemasa(sekarangMalaysia()))
  useEffect(() => {
    const id = setInterval(() => setWaktu(langitSemasa(sekarangMalaysia())), 60_000)
    return () => clearInterval(id)
  }, [])
  const gelap = resolvedTheme === "dark", { latar, awan, lapis, malam, bulan } = LANGIT[waktu]
  const redup = gelap && !malam   // mod gelap pada waktu siang: langit diredupkan supaya tidak menyilau
  const tepi = (tinggi, jejari, warna) => <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: tinggi, borderRadius: `${jejari}px ${jejari}px 0 0`, background: warna, boxShadow: "0 -3px 10px rgba(0,0,0,0.22)" }} />
  return (
    <header data-langit={waktu} style={{ position: "relative", height: TINGGI, flexShrink: 0, overflow: "hidden", color: "white", background: latar }}>
      <div aria-hidden="true" style={{ filter: redup ? "brightness(0.7)" : undefined, position: "absolute", inset: 0, background: latar }}>
        <Lapisan sisi="left"><Awan x={14} y={158} z={0.62} warna={awan[0]} /><Awan x={104} y={204} z={0.7} warna={awan[1]} /></Lapisan>
        <Lapisan sisi="right">
          <Awan x={378} y={128} z={0.6} warna={awan[0]} />
          {waktu === "siang" && <g transform="translate(262 92)" style={bayang}><polygon points={bintang(16, 25, 19)} fill="#ffd76a" /><circle r="14.5" fill="#ffe9a8" /></g>}
          {bulan && <path transform="translate(262 94)" d="M8 -18A20 20 0 1 0 19 8A16 16 0 0 1 8 -18Z" fill="#ffe9a8" style={bayang} />}
          {bulan && [[222, 74, 4], [366, 84, 3.4]].map(([x, y, r]) => <polygon key={x} points={bintang(4, r, r * 0.42)} transform={`translate(${x} ${y})`} fill="#ffe9a8" />)}
        </Lapisan>
        <img src={malam ? "/masjid-malam.webp" : "/masjid-siang.webp"} alt="" width="242" height="164" onError={e => { e.target.style.visibility = "hidden" }} style={{ position: "absolute", right: -14, top: 90, filter: "drop-shadow(0 5px 8px rgba(0,0,0,0.4))" }} />
      </div>
      {tepi(34, 30, gelap ? "#33456a" : lapis)}
      {tepi(26, 28, C.bg)}
      {children}
    </header>
  )
}

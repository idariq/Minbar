import { useEffect, useRef, useState } from "react"
import { Smartphone, Tv } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { LATAR, failLatar } from "../gambarPoster.js"
import { lukisPosterProgram } from "../jana/posterProgram.js"
import PratontonPoster from "./PratontonPoster.jsx"

/** Pratonton poster. Bagi program besar yang posternya dijana (`poster.program`), gambar latar dan bentuk telefon atau TV boleh dipilih;
 *  poster lain dipaparkan seperti biasa. */
export default function PosterProgram({ poster, onTutup }) {
  return poster?.program ? <Pemilih poster={poster} onTutup={onTutup} /> : <PratontonPoster poster={poster} onTutup={onTutup} />
}

function Pemilih({ poster: { program, pilihan, latar, simpanLatar }, onTutup }) {
  const { C } = useTheme()
  const [pilih, setPilih] = useState(latar)
  const [tv, setTv] = useState(false)
  const [hasil, setHasil] = useState({}) // poster terakhir yang siap: { kunci, dataUrl } atau { kunci, mesej }
  const kunci = pilih + (tv ? "-tv" : ""), siap = hasil.kunci === kunci
  const refBaris = useRef(null)

  useEffect(() => {
    let batal = false
    lukisPosterProgram(program, pilih, tv).then(dataUrl => ({ dataUrl }), e => ({ mesej: e.message })).then(h => { if (!batal) setHasil({ kunci, ...h }) })
    return () => { batal = true }
  }, [program, pilih, tv, kunci])

  // Pilihan disimpan dalam program itu sekali sahaja, semasa skrin ditutup
  const akhir = useRef({ pilih, simpanLatar })
  useEffect(() => { akhir.current = { pilih, simpanLatar } })
  useEffect(() => () => { const { pilih, simpanLatar } = akhir.current; if (pilih !== latar) simpanLatar?.(pilih) }, [latar])

  useEffect(() => {
    const b = refBaris.current, e = b?.querySelector("[aria-pressed=true]")
    if (e) b.scrollTo({ left: e.offsetLeft - (b.clientWidth - e.offsetWidth) / 2, behavior: "smooth" })
  }, [pilih])

  const segmen = (label, Ikon, nilai) => (
    <button key={label} type="button" aria-pressed={tv === nilai} onClick={() => setTv(nilai)}
      style={{ minHeight: 44, padding: "0 16px", borderRadius: 22, border: "none", fontFamily: "inherit", fontSize: 16, fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, background: tv === nilai ? "white" : "transparent", color: tv === nilai ? C.navy : "white" }}>
      <Ikon size={20} aria-hidden="true" /> {label}
    </button>
  )
  return (
    <PratontonPoster onTutup={onTutup} sibuk={!siap} onLeret={d => setPilih(pilihan[(pilihan.indexOf(pilih) + d + pilihan.length) % pilihan.length])}
      poster={{ dataUrl: hasil.dataUrl, mesej: siap ? hasil.mesej : "", kekal: true, filename: `${program.nama}${tv ? " (TV)" : ""}.jpg` }}
      atas={<div role="group" aria-label="Bentuk poster" style={{ display: "flex", padding: 3, borderRadius: 25, background: "rgba(8,18,32,0.55)" }}>{segmen("Telefon", Smartphone, false)}{segmen("TV", Tv, true)}</div>}
      bawah={
        <div style={{ position: "relative", flexShrink: 0, paddingTop: 12 }}>
          <div aria-live="polite" style={{ textAlign: "center", fontSize: 16, fontWeight: "700", marginBottom: 6, textShadow: "0 1px 4px rgba(0,0,0,0.6)" }}>{LATAR[pilih].nama}</div>
          <div ref={refBaris} role="group" aria-label="Gambar latar" style={{ position: "relative", display: "flex", gap: 8, overflowX: "auto", padding: "4px 20px", scrollbarWidth: "none" }}>
            {pilihan.map((id, i) => (
              <button key={id} type="button" aria-label={LATAR[id].nama} aria-pressed={id === pilih} onClick={() => setPilih(id)}
                style={{ width: 62, height: 62, flexShrink: 0, padding: 0, borderRadius: 14, overflow: "hidden", cursor: "pointer", border: `3px solid ${id === pilih ? "white" : C.navy}`, background: C.navy, marginLeft: i ? 0 : "auto", marginRight: i === pilihan.length - 1 ? "auto" : 0 }}>
                <img src={failLatar(id, true)} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              </button>
            ))}
          </div>
        </div>
      } />
  )
}

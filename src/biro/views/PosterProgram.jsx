import { useEffect, useRef, useState } from "react"
import { RotateCcw, Undo2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { GAYA, HIASAN, SAIZ, TULISAN, terapUbahan, tukarTulisan, tulisanPoster, ubahanPoster } from "../drafPoster.js"
import { LATAR, failLatar } from "../gambarPoster.js"
import { contohHiasan } from "../jana/hiasan.js"
import { lukisPosterProgram, semakGambar } from "../jana/posterProgram.js"
import PratontonPoster from "./PratontonPoster.jsx"

/** Pratonton poster. Bagi program besar yang posternya dijana (`poster.program`), poster ialah draf: latar, gambar penceramah dan tulisannya
 *  boleh diubah, dan disimpan dalam program itu. Poster lain dipaparkan seperti biasa. `lihat` = tanpa alat ubah (pautan Pengerusi). */
export default function PosterProgram({ poster, onTutup, lihat }) {
  return poster?.program ? <Draf poster={poster} onTutup={onTutup} lihat={lihat} /> : <PratontonPoster poster={poster} onTutup={onTutup} />
}

const BAHAGIAN = [["latar", "Latar"], ["hiasan", "Hiasan"], ["gambar", "Gambar"], ["tulisan", "Tulisan"]]

const lukisContoh = kanvas => { if (kanvas) contohHiasan(kanvas, kanvas.dataset.id) }

function Draf({ poster: { program, pilihan, latar, ubah: ubahAsal, simpanPoster }, onTutup, lihat }) {
  const { C } = useTheme()
  const [draf, setDraf] = useState({ latar, ubah: ubahAsal })
  const [dahulu, setDahulu] = useState(null) // draf sebelum "Asal" ditekan, supaya boleh dibatalkan
  const [bahagian, setBahagian] = useState("latar")
  const [tulis, setTulis] = useState(false)
  const [tv, setTv] = useState(false)
  const [foto, setFoto] = useState(null)
  const [hasil, setHasil] = useState({}) // poster terakhir yang siap: { kunci, dataUrl } atau { kunci, mesej }
  const { latar: pilih, ubah } = draf, intiUbah = JSON.stringify(ubahanPoster(ubah) || {})
  const kunci = `${pilih}|${tv}|${intiUbah}`, siap = hasil.kunci === kunci
  const refBaris = useRef(null)
  const diubah = pilih !== pilihan[0] || intiUbah !== "{}"

  useEffect(() => {
    let batal = false
    const t = setTimeout(() => {
      lukisPosterProgram(terapUbahan(program, JSON.parse(intiUbah)), pilih, tv).then(dataUrl => ({ dataUrl }), e => ({ mesej: e.message })).then(h => { if (!batal) setHasil({ kunci, ...h }) })
    }, 60)
    return () => { batal = true; clearTimeout(t) }
  }, [program, pilih, tv, intiUbah, kunci])
  useEffect(() => { let batal = false; semakGambar(program).then(f => { if (!batal) setFoto(f) }); return () => { batal = true } }, [program])

  // Draf disimpan semasa skrin ditutup, semasa tulisan siap diubah, dan semasa aplikasi ditinggalkan
  const simpan = useRef(null), tersimpan = useRef(null)
  useEffect(() => {
    const cap = pilih + intiUbah
    tersimpan.current ??= cap
    simpan.current = () => { if (cap !== tersimpan.current) { tersimpan.current = cap; simpanPoster?.({ latar: pilih, ubah: JSON.parse(intiUbah) }) } }
  })
  useEffect(() => {
    const tinggal = () => { if (document.visibilityState === "hidden") simpan.current() }
    document.addEventListener("visibilitychange", tinggal)
    return () => { document.removeEventListener("visibilitychange", tinggal); simpan.current() }
  }, [])

  useEffect(() => {
    const b = refBaris.current, e = b?.querySelector("[aria-pressed=true]")
    if (e) b.scrollTo({ left: e.offsetLeft - (b.clientWidth - e.offsetWidth) / 2, behavior: "smooth" })
  }, [pilih, bahagian])

  const tukar = baharu => { setDahulu(null); setDraf(d => ({ ...d, ...baharu(d) })) }
  const setPilih = id => tukar(() => ({ latar: id }))
  const setUbah = patch => tukar(d => ({ ubah: { ...d.ubah, ...patch } }))
  function asal() {
    if (dahulu) { setDraf(dahulu); setDahulu(null) } else { setDahulu(draf); setDraf({ latar: pilihan[0], ubah: {} }) }
  }
  const tutupTulis = () => { setTulis(false); setBahagian("latar"); simpan.current() }

  const gelap = "rgba(8,18,32,0.72)"
  const pil = aktif => ({ minHeight: 44, border: "none", fontFamily: "inherit", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", flexShrink: 0, background: aktif ? "white" : "transparent", color: aktif ? C.navy : "white" })
  const kumpulan = { display: "flex", padding: 3, borderRadius: 25, background: gelap }
  const segmen = (label, nilai) => (
    <button key={label} type="button" aria-pressed={tv === nilai} onClick={() => setTv(nilai)} style={{ ...pil(tv === nilai), padding: "0 16px", borderRadius: 22, fontSize: 16 }}>{label}</button>
  )

  // Gambar penceramah
  const seorang = program.tetamu.length === 1, bebasBoleh = !LATAR[pilih].suci
  const gayaMinta = ubah.gaya || (seorang ? "timbul" : "bulat")
  const gaya = gayaMinta === "tiada" ? "tiada" : !foto?.tanpaLatar ? "bulat" : gayaMinta === "bebas" && !bebasBoleh ? "timbul" : gayaMinta
  const gayaBoleh = GAYA.filter(([g]) => g === "bulat" || g === "tiada" || (foto?.tanpaLatar && (g !== "bebas" || bebasBoleh)))
  const nota = !foto ? "" : !foto.ada ? (program.tetamu.length > 4 ? "Gambar dipaparkan jika penceramah empat orang atau kurang." : "Tiada gambar penceramah. Muat naik gambar dalam Ubah butiran.")
    : !foto.tanpaLatar ? "Gambar ini ada latar atau dipotong rapat, jadi bulatan digunakan." : ""
  const cip = (label, aktif, onClick, penuh) => (
    <button key={label} type="button" aria-label={penuh} aria-pressed={aktif} onClick={onClick} style={{ ...pil(aktif), flex: "1 0 auto", padding: "0 8px", borderRadius: 14, fontSize: 15, background: aktif ? "white" : gelap }}>{label}</button>
  )

  return (
    <PratontonPoster onTutup={onTutup} sibuk={!siap} onLeret={lihat ? undefined : d => setPilih(pilihan[(pilihan.indexOf(pilih) + d + pilihan.length) % pilihan.length])}
      poster={{ dataUrl: hasil.dataUrl, mesej: siap ? hasil.mesej : "", kekal: true, filename: `${program.nama}${tv ? " (TV)" : ""}.jpg` }}
      atas={<div style={{ display: "flex", gap: 8 }}>
        <div role="group" aria-label="Bentuk poster" style={kumpulan}>{segmen("Telefon", false)}{segmen("TV", true)}</div>
        {!lihat && (diubah || dahulu) && <button type="button" onClick={asal} aria-label={dahulu ? "Batal, guna semula ubahan saya" : "Kembali kepada poster asal"} style={{ ...pil(false), minHeight: 50, padding: "0 12px", borderRadius: 25, background: gelap, fontSize: 15, gap: 5 }}>
              {dahulu ? <Undo2 size={18} aria-hidden="true" /> : <RotateCcw size={18} aria-hidden="true" />} {dahulu ? "Batal" : "Asal"}
            </button>}
      </div>}
      bawah={!lihat &&
        <div style={{ position: "relative", flexShrink: 0, paddingTop: 10, width: "100%", maxWidth: 760, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 8, padding: "0 12px", marginBottom: 8 }}>
            <div role="group" aria-label="Ubah poster" style={kumpulan}>
              {BAHAGIAN.map(([k, label]) => (
                <button key={k} type="button" aria-pressed={bahagian === k} aria-haspopup={k === "tulisan" ? "dialog" : undefined} onClick={() => { setBahagian(k); if (k === "tulisan") setTulis(true) }}
                  style={{ ...pil(bahagian === k), padding: "0 13px", borderRadius: 22, fontSize: 16 }}>{label}</button>
              ))}
            </div>
          </div>
          {bahagian === "hiasan" ? (
            <div role="group" aria-label="Hiasan poster" style={{ minHeight: 96, display: "flex", justifyContent: "center", gap: 8, padding: "4px 12px 0" }}>
              {HIASAN.map(([h, label, penuh]) => {
                const aktif = (ubah.hiasan || program.hiasan) === h
                return (
                  <button key={h} type="button" aria-label={penuh} aria-pressed={aktif} onClick={() => setUbah({ hiasan: h === program.hiasan ? undefined : h })}
                    style={{ padding: 0, border: "none", background: "none", fontFamily: "inherit", fontSize: 14, fontWeight: "700", color: "white", cursor: "pointer", textAlign: "center" }}>
                    <canvas ref={lukisContoh} data-id={h} width={168} height={168} style={{ display: "block", boxSizing: "border-box", width: 60, height: 60, borderRadius: 14, border: `3px solid ${aktif ? "white" : C.navy}`, marginBottom: 4 }} />
                    <span style={{ display: "inline-block", padding: "1px 6px", borderRadius: 10, background: gelap }}>{label}</span>
                  </button>
                )
              })}
            </div>
          ) : bahagian === "gambar" ? (
            <div style={{ minHeight: 96, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8 }}>
              {foto?.ada && <div role="group" aria-label="Gaya gambar penceramah" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "0 12px", scrollbarWidth: "none" }}>{gayaBoleh.map(([g, label, penuh]) => cip(label, gaya === g, () => setUbah({ gaya: g }), penuh))}</div>}
              {foto?.ada && gaya !== "tiada" && <div role="group" aria-label="Saiz gambar penceramah" style={{ display: "flex", gap: 6, padding: "0 12px" }}>{SAIZ.map(([s, label]) => cip(label, (ubah.saiz || "sedang") === s, () => setUbah({ saiz: s })))}</div>}
              {nota && <p style={{ margin: "0 20px", fontSize: 15, lineHeight: 1.4, textAlign: "center" }}>{nota}</p>}
            </div>
          ) : <>
            <div aria-live="polite" className="sr-only">{LATAR[pilih].nama}</div>
            <div ref={refBaris} role="group" aria-label="Gambar latar" style={{ position: "relative", display: "flex", gap: 8, overflowX: "auto", padding: "4px 20px", scrollbarWidth: "none" }}>
              {pilihan.map((id, i) => (
                <button key={id} type="button" aria-label={LATAR[id].nama} aria-pressed={id === pilih} onClick={() => setPilih(id)}
                  style={{ width: 62, height: 62, flexShrink: 0, padding: 0, borderRadius: 14, overflow: "hidden", cursor: "pointer", border: `3px solid ${id === pilih ? "white" : C.navy}`, background: C.navy, marginLeft: i ? 0 : "auto", marginRight: i === pilihan.length - 1 ? "auto" : 0 }}>
                  <img src={failLatar(id, true)} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                </button>
              ))}
            </div>
          </>}
          {tulis && (
            <Helaian tajuk="Tulisan poster" sub="Tarikh dan nama penceramah diubah dalam program." onTutup={tutupTulis}>
              <div>
                {TULISAN.map(({ kunci: k, label, had, wajib, contoh, petunjuk }) => {
                  const nilai = tulisanPoster(program, ubah, k), berbeza = nilai !== (program[k] || "")
                  return (
                    <div key={k} style={{ position: "relative" }}>
                      <Medan label={label} value={nilai} maxLength={had} placeholder={contoh || (wajib ? program[k] : "Tidak dipaparkan")} petunjuk={petunjuk} textarea={k === "topik"} rows={2} style={k === "topik" ? { minHeight: 70, lineHeight: 1.4 } : undefined}
                        onChange={e => { const v = e.target.value.replace(/\n/g, " "); tukar(d => ({ ubah: tukarTulisan(program, d.ubah, k, v) })) }} />
                      {berbeza && !!program[k] && <button type="button" onClick={() => tukar(d => ({ ubah: tukarTulisan(program, d.ubah, k, program[k]) }))}
                        style={{ minHeight: 44, margin: "-10px 0 4px", padding: 0, border: "none", background: "none", fontFamily: "inherit", fontSize: 15, fontWeight: "700", color: C.navyTxt, cursor: "pointer", textAlign: "left" }}>Guna asal: {program[k]}</button>}
                    </div>
                  )
                })}
              </div>
              <Butang onClick={tutupTulis} style={{ minHeight: 52, borderRadius: 16, fontSize: 16 }}>Lihat poster</Butang>
            </Helaian>
          )}
        </div>
      } />
  )
}

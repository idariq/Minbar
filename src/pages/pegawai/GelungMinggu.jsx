import { useEffect, useLayoutEffect, useRef, useState } from "react"

const CUKUP = 60 // jarak leret (px) yang memadai untuk menukar minggu, walaupun perlahan
const MIN = 268, MAKS = 440 // tinggi satu minggu: lima waktu dengan sasaran sentuh 44px

/** Minggu disusun menegak seperti papan; satu leret = satu minggu dan skrin melekat pada minggu itu.
 *  `kepala` (tab, butang) dan `kaki` (status) kekal di tempatnya. Pada telefon yang terlalu pendek, seluruh kawasan
 *  ditatal bersama supaya satu minggu masih muat penuh. `ke`/`onKe` = minggu semasa, selaras dengan tab. */
export default function GelungMinggu({ ke, onKe, jumlah, kepala, kaki, children }) {
  const luar = useRef(null), dalam = useRef(null), refKepala = useRef(null), refKaki = useRef(null)
  const sasaran = useRef(null) // minggu yang dituju oleh tab: kedudukan di antaranya diabaikan
  const semasa = useRef(ke)
  const sentuh = useRef(null) // { i, atas } semasa jari mula menyentuh
  const [ukur, setUkur] = useState(null)
  const ringkas = !!ukur?.ringkas
  const penatal = () => (ringkas ? luar.current : dalam.current)

  // Kedudukan setiap minggu dalam penatal; minggu pertama mod ringkas = paling atas (kepala kelihatan)
  const atas = i => {
    if (i === 0) return 0
    const p = penatal()
    return dalam.current.children[i].getBoundingClientRect().top - p.getBoundingClientRect().top + p.scrollTop
  }

  useLayoutEffect(() => {
    const kira = () => {
      const penuh = luar.current.clientHeight, baki = penuh - refKepala.current.offsetHeight - refKaki.current.offsetHeight
      const r = baki < MIN, tinggi = r ? Math.max(MIN, penuh) : Math.min(MAKS, baki)
      setUkur(u => (u?.ringkas === r && u.tinggi === tinggi ? u : { ringkas: r, tinggi }))
    }
    const pemerhati = new ResizeObserver(kira)
    for (const r of [luar, refKepala, refKaki]) pemerhati.observe(r.current)
    kira()
    return () => pemerhati.disconnect()
  }, [])

  // Saiz berubah (telefon dipusing, bar bertambah tinggi): kekal pada minggu yang sama
  useLayoutEffect(() => {
    if (ukur) penatal().scrollTop = atas(semasa.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ukur])

  useEffect(() => {
    if (semasa.current === ke) return
    semasa.current = ke
    keMinggu(ke)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ke])

  function keMinggu(i) {
    sasaran.current = i
    penatal().scrollTo({ top: atas(i), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }

  // Pelayar hanya bertukar selepas separuh minggu; di sini leret pendek dan perlahan pun memadai
  function lepas() {
    const s = sentuh.current
    sentuh.current = null
    if (!s || ringkas) return
    const d = dalam.current.scrollTop - s.atas, i = s.i + Math.sign(d)
    if (Math.abs(d) < CUKUP || i < 0 || i >= jumlah) return
    keMinggu(i)
    if (i !== semasa.current) { semasa.current = i; onKe(i) }
  }

  function tatal(e) {
    const p = penatal()
    if (e.target !== p) return
    if (sasaran.current !== null) {
      if (Math.abs(p.scrollTop - Math.min(atas(sasaran.current), p.scrollHeight - p.clientHeight)) < 2) sasaran.current = null
      return
    }
    let i = 0
    while (i + 1 < jumlah && atas(i + 1) - p.scrollTop <= p.clientHeight / 2) i++
    if (i !== semasa.current) { semasa.current = i; onKe(i) }
  }

  const lekat = { overflowY: "auto", overflowX: "clip", scrollSnapType: "y mandatory", overscrollBehaviorY: "contain" }
  return (
    <div ref={luar} data-tiada-leret onScroll={tatal} onPointerDown={() => { sasaran.current = null }}
      style={{ flex: 1, minHeight: 0, ...(ringkas ? lekat : { overflow: "clip" }) }}>
      <div ref={refKepala} style={{ scrollSnapAlign: "start" }}>{kepala}</div>
      <div ref={dalam} onScroll={tatal} onTouchStart={() => { sentuh.current = { i: semasa.current, atas: dalam.current.scrollTop } }} onTouchEnd={lepas} className="gelung-minggu" style={{ "--tinggi-minggu": `${ukur?.tinggi ?? MIN}px`, ...(!ringkas && { ...lekat, height: ukur?.tinggi ?? MIN, scrollbarWidth: "none" }) }}>{children}</div>
      <div ref={refKaki} style={{ scrollSnapAlign: "end" }}>{kaki}</div>
    </div>
  )
}

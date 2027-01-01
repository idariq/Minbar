import { useEffect, useLayoutEffect, useRef, useState } from "react"

const CUKUP = 60 // jarak leret (px) yang memadai untuk menukar minggu, walaupun perlahan
const MIN = 268, MAKS = 440 // tinggi lalai satu minggu: lima waktu dengan sasaran sentuh 44px

/** Minggu disusun menegak seperti papan; satu leret = satu minggu dan skrin melekat pada minggu itu.
 *  `kepala` (tab, butang) dan `kaki` (status) kekal di tempatnya. Pada telefon yang terlalu pendek, seluruh kawasan
 *  ditatal bersama supaya satu minggu masih muat penuh. `ke`/`onKe` = minggu semasa, selaras dengan tab;
 *  semasa dileret, ia hanya bertukar selepas papan berhenti pada minggu baharu. */
export default function GelungMinggu({ ke, onKe, jumlah, kepala, kaki, min = MIN, maks = MAKS, children }) {
  const luar = useRef(null), dalam = useRef(null), refKepala = useRef(null), refKaki = useRef(null)
  const sasaran = useRef(null) // minggu yang sedang dituju oleh tab atau leret
  const semasa = useRef(ke)
  const sentuh = useRef(null) // { i, bergerak, y, atas } semasa jari mula menyentuh
  const tuju = useRef(null) // sasaran leret sebelumnya jika jari menyentuh lagi sebelum papan berhenti
  const jeda = useRef(0)
  const [ukur, setUkur] = useState(null)
  const ringkas = !!ukur?.ringkas
  const penatal = () => (ringkas ? luar.current : dalam.current)

  // Kedudukan setiap minggu dalam penatal; minggu pertama mod ringkas = paling atas (kepala kelihatan)
  const atas = i => {
    if (i === 0) return 0
    const p = penatal()
    return dalam.current.children[i].getBoundingClientRect().top - p.getBoundingClientRect().top + p.scrollTop
  }

  useEffect(() => () => clearTimeout(jeda.current), [])

  useLayoutEffect(() => {
    const kira = () => {
      const penuh = luar.current.clientHeight, baki = penuh - refKepala.current.offsetHeight - refKaki.current.offsetHeight
      const r = baki < min, tinggi = r ? Math.max(min, penuh) : Math.min(maks, baki)
      setUkur(u => (u?.ringkas === r && u.tinggi === tinggi ? u : { ringkas: r, tinggi }))
    }
    const pemerhati = new ResizeObserver(kira)
    for (const r of [luar, refKepala, refKaki]) pemerhati.observe(r.current)
    kira()
    return () => pemerhati.disconnect()
  }, [min, maks])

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
  function lepas(e) {
    const s = sentuh.current
    sentuh.current = null
    if (!s || ringkas) return
    // Papan yang masih bergerak semasa disentuh tidak boleh dijadikan ukuran, jadi ikut jarak jari
    const d = s.bergerak ? s.y - (e.changedTouches[0]?.clientY ?? s.y) : dalam.current.scrollTop - s.atas, i = s.i + Math.sign(d)
    if (Math.abs(d) < CUKUP || i < 0 || i >= jumlah) return
    keMinggu(i)
  }

  const kedudukan = i => Math.min(atas(i), penatal().scrollHeight - penatal().clientHeight)
  const terdekat = () => {
    const p = penatal()
    let i = 0
    while (i + 1 < jumlah && atas(i + 1) - p.scrollTop <= p.clientHeight / 2) i++
    return i
  }

  // Tab bertukar apabila papan sudah berhenti dan jari diangkat; di antara dua minggu, tunggu pelayar melekatkannya dahulu
  function tungguHenti(masa = 80) {
    clearTimeout(jeda.current)
    jeda.current = setTimeout(() => {
      if (sentuh.current || !dalam.current) return
      const i = terdekat()
      if (masa === 80 && Math.abs(penatal().scrollTop - kedudukan(i)) >= 2) return tungguHenti(200)
      sasaran.current = null
      if (i !== semasa.current) { semasa.current = i; onKe(i) }
    }, masa)
  }

  const tatal = e => { if (e.target === penatal()) tungguHenti() }
  const mula = e => { sentuh.current = { i: tuju.current ?? terdekat(), bergerak: tuju.current !== null, y: e.touches[0].clientY, atas: dalam.current.scrollTop } }
  const angkat = e => { lepas(e); tungguHenti() }

  const lekat = { overflowY: "auto", overflowX: "clip", scrollSnapType: "y mandatory", overscrollBehaviorY: "contain" }
  return (
    <div ref={luar} onScroll={tatal} onPointerDown={() => { tuju.current = sasaran.current; sasaran.current = null }}
      onTouchStart={mula} onTouchEnd={angkat} onTouchCancel={angkat}
      style={{ flex: 1, minHeight: 0, ...(ringkas ? lekat : { overflow: "clip" }) }}>
      <div ref={refKepala} style={{ scrollSnapAlign: "start" }}>{kepala}</div>
      <div ref={dalam} onScroll={tatal} className="gelung-minggu" style={{ "--tinggi-minggu": `${ukur?.tinggi ?? min}px`, ...(!ringkas && { ...lekat, height: ukur?.tinggi ?? min, scrollbarWidth: "none" }) }}>{children}</div>
      <div ref={refKaki} style={{ scrollSnapAlign: "end" }}>{kaki}</div>
    </div>
  )
}

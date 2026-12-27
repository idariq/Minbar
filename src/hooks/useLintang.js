import { useCallback, useEffect, useState, useSyncExternalStore } from "react"

const media = teks => {
  const m = window.matchMedia(teks)
  const langgan = fn => { m.addEventListener("change", fn); return () => m.removeEventListener("change", fn) }
  return { m, langgan }
}
const TEGAK = media("(orientation: portrait)")
// Telefon yang dipusing. `min-width` supaya papan kekunci yang memendekkan skrin menegak tidak dikira.
const RENDAH = media("(orientation: landscape) and (max-height: 520px) and (min-width: 560px)")
const guna = ({ m, langgan }) => [langgan, () => m.matches]

function lepaskan() {
  try { window.screen.orientation?.unlock?.() } catch { /* tidak disokong */ }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}

/** Mod melintang di telefon: dibuka dengan `masuk()` atau dengan memusingkan telefon.
 *  Android dipusing secara automatik (skrin penuh); jika tidak disokong (iPhone), `perluPusing` = minta pengguna memusingkan telefon. */
export function useLintang(boleh) {
  const tegak = useSyncExternalStore(...guna(TEGAK)), rendah = useSyncExternalStore(...guna(RENDAH))
  const [dibuka, setDibuka] = useState(false)
  const [ditutup, setDitutup] = useState(false) // "Siap" ditekan semasa telefon masih melintang: kekal ditutup sehingga ditegakkan semula
  const aktif = boleh && (dibuka || (rendah && !ditutup))

  const masuk = useCallback(async () => {
    setDibuka(true); setDitutup(false)
    try { await document.documentElement.requestFullscreen?.({ navigationUI: "hide" }) } catch { /* teruskan tanpa skrin penuh */ }
    try { await window.screen.orientation?.lock?.("landscape") } catch { /* pengguna memusingkan sendiri */ }
  }, [])
  const keluar = useCallback(() => { setDibuka(false); setDitutup(RENDAH.m.matches); lepaskan() }, [])

  useEffect(() => TEGAK.langgan(() => { if (TEGAK.m.matches) setDitutup(false) }), [])
  useEffect(() => {
    if (!dibuka) return
    // Gerak isyarat kembali Android keluar daripada skrin penuh dahulu: tutup mod ini sekali
    const f = () => { if (!document.fullscreenElement) keluar() }
    document.addEventListener("fullscreenchange", f)
    return () => { document.removeEventListener("fullscreenchange", f); lepaskan() }
  }, [dibuka, keluar])

  return { aktif, perluPusing: aktif && tegak, masuk, keluar }
}

import { useEffect, useState } from "react"
import { sekarangMalaysia } from "../biro/waktuSolat.js"

/** Milisaat hingga minit seterusnya. */
const keMinitDepan = () => 60_000 - (Date.now() % 60_000) + 15

/** Tarikh dan minit semasa di Malaysia; dikemas kini tepat apabila minit bertukar dan sebaik aplikasi dibuka semula. */
export function useKini() {
  const [kini, setKini] = useState(() => sekarangMalaysia())
  useEffect(() => {
    const semak = () => setKini(lama => { const k = sekarangMalaysia(); return k.iso === lama.iso && k.minit === lama.minit ? lama : k })
    const t = setInterval(semak, 2000) // sandaran jika pemasa tepat di bawah terlepas (cth. telefon tidur)
    let tepat
    const jadual = () => { tepat = setTimeout(() => { semak(); jadual() }, keMinitDepan()) }
    jadual()
    document.addEventListener("visibilitychange", semak)
    return () => { clearInterval(t); clearTimeout(tepat); document.removeEventListener("visibilitychange", semak) }
  }, [])
  return kini
}

import { useEffect, useState } from "react"
import { sekarangMalaysia } from "../biro/waktuSolat.js"

/** Tarikh dan minit semasa di Malaysia; dikemas kini apabila minit bertukar dan sebaik aplikasi dibuka semula. */
export function useKini() {
  const [kini, setKini] = useState(() => sekarangMalaysia())
  useEffect(() => {
    const semak = () => setKini(lama => { const k = sekarangMalaysia(); return k.iso === lama.iso && k.minit === lama.minit ? lama : k })
    const t = setInterval(semak, 2000)
    document.addEventListener("visibilitychange", semak)
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", semak) }
  }, [])
  return kini
}

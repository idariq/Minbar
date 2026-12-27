import { createContext, useContext, useState, useEffect } from "react"
import { lightTheme } from "../constants/theme.js"
import { LANGIT } from "../constants/langit.js"
import { langitSemasa, sekarangMalaysia } from "../biro/waktuSolat.js"

const ThemeContext = createContext(null)
const C = lightTheme
const KUNCI_LANGIT = "minbar_langit", TEMPOH = 3200 // sedikit lebih lama daripada animasi dalam index.css

function langitTerakhir() {
  try { const l = localStorage.getItem(KUNCI_LANGIT); return LANGIT[l] ? l : null } catch { return null }
}

/** Warna Minbar (sentiasa cerah) dan keadaan langit semasa. `color-scheme: only light` dalam index.html menghalang
 *  mod gelap automatik pelayar daripada menukar warnanya. */
export function ThemeProvider({ children }) {
  // Keadaan langit untuk kepala skrin (fajar | siang | petang | senja | malam). `lalu` = langit sebelumnya semasa animasi pertukaran,
  // termasuk langit yang terakhir dilihat apabila Minbar dibuka pada waktu lain.
  const [{ langit, lalu }, setLangit] = useState(() => {
    const kini = langitSemasa(sekarangMalaysia()), dulu = langitTerakhir()
    return { langit: kini, lalu: dulu === kini ? null : dulu }
  })
  useEffect(() => {
    const semak = () => {
      if (document.visibilityState !== "visible") return
      const kini = langitSemasa(sekarangMalaysia())
      setLangit(x => (x.langit === kini ? x : { langit: kini, lalu: x.langit }))
    }
    const id = setInterval(semak, 5000)
    document.addEventListener("visibilitychange", semak)
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", semak) }
  }, [])
  useEffect(() => {
    try { localStorage.setItem(KUNCI_LANGIT, langit) } catch { /* abaikan */ }
    if (!lalu) return undefined
    const t = setTimeout(() => setLangit(x => ({ ...x, lalu: null })), TEMPOH)
    return () => clearTimeout(t)
  }, [langit, lalu])

  useEffect(() => {
    document.body.style.background = C.bg
    document.body.style.color = C.txt
  }, [])

  // Bar status telefon bersambung dengan langit di kepala skrin
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", LANGIT[langit].atas)
  }, [langit])

  return (
    <ThemeContext.Provider value={{ langit, langitLalu: lalu, C }}>
      {children}
    </ThemeContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components -- hook & provider sengaja sefail (corak sama Idariq)
export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme mesti digunakan dalam ThemeProvider")
  return ctx
}

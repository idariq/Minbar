import { createContext, useContext, useState, useEffect } from "react"
import { lightTheme } from "../constants/theme.js"
import { LANGIT } from "../constants/langit.js"
import { langitSemasa, sekarangMalaysia } from "../biro/waktuSolat.js"

const ThemeContext = createContext(null)
const C = lightTheme

/** Warna Minbar (sentiasa cerah) dan keadaan langit semasa. `color-scheme: only light` dalam index.html menghalang
 *  mod gelap automatik pelayar daripada menukar warnanya. */
export function ThemeProvider({ children }) {
  // Keadaan langit untuk kepala skrin (fajar | siang | senja | malam), disemak setiap minit
  const [langit, setLangit] = useState(() => langitSemasa(sekarangMalaysia()))
  useEffect(() => {
    const id = setInterval(() => setLangit(langitSemasa(sekarangMalaysia())), 60_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    document.body.style.background = C.bg
    document.body.style.color = C.txt
  }, [])

  // Bar status telefon bersambung dengan langit di kepala skrin
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", LANGIT[langit].atas)
  }, [langit])

  return (
    <ThemeContext.Provider value={{ langit, C }}>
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

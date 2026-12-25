import { createContext, useContext, useState, useEffect } from "react"
import { lightTheme, darkTheme } from "../constants/theme.js"
import { LANGIT } from "../constants/langit.js"
import { langitSemasa, sekarangMalaysia } from "../biro/waktuSolat.js"

const STORAGE_KEY = "minbar_theme"
const ThemeContext = createContext(null)

function bacaModDisimpan() {
  try {
    const simpan = localStorage.getItem(STORAGE_KEY)
    if (simpan === "light" || simpan === "dark" || simpan === "system") return simpan
  } catch { /* abaikan */ }
  return "light"
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(bacaModDisimpan)
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false
  )

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const handler = (e) => setSystemDark(e.matches)
    mq.addEventListener("change", handler)
    return () => mq.removeEventListener("change", handler)
  }, [])

  // Keadaan langit untuk kepala skrin (fajar | siang | senja | malam), disemak setiap minit
  const [langit, setLangit] = useState(() => langitSemasa(sekarangMalaysia()))
  useEffect(() => {
    const id = setInterval(() => setLangit(langitSemasa(sekarangMalaysia())), 60_000)
    return () => clearInterval(id)
  }, [])

  const resolvedTheme = mode === "system" ? (systemDark ? "dark" : "light") : mode
  const C = resolvedTheme === "dark" ? darkTheme : lightTheme

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolvedTheme)
    document.documentElement.style.colorScheme = resolvedTheme
    document.body.style.background = C.bg
    document.body.style.color = C.txt
  }, [resolvedTheme, C.bg, C.txt])

  // Bar status telefon bersambung dengan langit di kepala skrin
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolvedTheme === "dark" && langit === "siang" ? "#05436c" : LANGIT[langit].atas)
  }, [resolvedTheme, langit])

  function setMode(baruan) {
    setModeState(baruan)
    try { localStorage.setItem(STORAGE_KEY, baruan) } catch { /* abaikan */ }
  }

  return (
    <ThemeContext.Provider value={{ mode, setMode, resolvedTheme, langit, C }}>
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

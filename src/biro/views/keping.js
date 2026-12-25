import { useTheme } from "../../context/ThemeContext.jsx"
import { campur } from "../jana/kertas.js"
import { ronaPoster } from "../jana/ronaPoster.js"

/** Gaya kepingan kertas berwarna ikut program: { rona, kad (gaya bekas), jalur (jalur kiri), label (warna teks waktu) }. */
export function useKeping(slot) {
  const { C, resolvedTheme } = useTheme()
  const gelap = resolvedTheme === "dark", rona = ronaPoster(slot)
  return {
    rona,
    kad: {
      position: "relative", overflow: "hidden", borderRadius: 18, color: C.txt,
      background: gelap ? campur(C.card, rona.utama, 0.28) : campur("#ffffff", rona.utama, 0.1), boxShadow: gelap ? "0 2px 6px rgba(0,0,0,0.4)" : "0 2px 6px rgba(15,35,64,0.16)",
    },
    jalur: { position: "absolute", left: 0, top: 0, bottom: 0, width: 7, background: rona.utama },
    label: { display: "block", fontSize: 14, fontWeight: "700", lineHeight: 1.4, color: gelap ? rona.cerah : campur(rona.utama, rona.gelap, 0.4) },
  }
}

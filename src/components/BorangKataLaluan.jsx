import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { supabase } from "../supabase.js"
import { useTheme } from "../context/ThemeContext.jsx"
import Butang from "./ui/Butang.jsx"
import Medan from "./ui/Medan.jsx"

/** Pengesahan kata laluan sebelum tindakan besar (log keluar, padam sebulan rekod).
 *  `onSah` dipanggil hanya selepas kata laluan betul; `sibuk` = teks butang semasa `onSah` berjalan. */
export default function BorangKataLaluan({ label, sibuk = "Menyemak…", varian, ikon, onSah }) {
  const { C } = useTheme()
  const [kata, setKata] = useState("")
  const [tunjuk, setTunjuk] = useState(false)
  const [ralat, setRalat] = useState("")
  const [tahap, setTahap] = useState("") // "semak" | "buat"

  async function hantar(e) {
    e.preventDefault()
    if (tahap) return
    if (!kata) return setRalat("Sila masuk kata laluan.")
    setTahap("semak"); setRalat("")
    // Emel diambil daripada sesi semasa (bukan pemalar dalam kod)
    const { data: { session } } = await supabase.auth.getSession()
    const { error } = await supabase.auth.signInWithPassword({ email: session?.user?.email || "", password: kata })
    if (error) { setTahap(""); return setRalat(error.status >= 400 && error.status < 429 ? "Kata laluan salah." : "Kata laluan tidak dapat disemak. Semak sambungan internet, kemudian cuba lagi.") }
    setTahap("buat")
    try { await onSah() } finally { setTahap("") }
  }
  return (
    <form onSubmit={hantar}>
      <div style={{ position: "relative" }}>
        <Medan label="Kata laluan" type={tunjuk ? "text" : "password"} autoComplete="current-password" value={kata} ralat={ralat} jarak={16}
          onChange={e => { setKata(e.target.value); setRalat("") }} style={{ paddingRight: 54, minHeight: 52, fontSize: 16, borderRadius: 14 }} />
        <button type="button" onClick={() => setTunjuk(v => !v)} aria-label={tunjuk ? "Sembunyikan kata laluan" : "Tunjukkan kata laluan"}
          style={{ position: "absolute", right: 4, top: 25, width: 48, height: 52, background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "grid", placeItems: "center" }}>
          {tunjuk ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      </div>
      <Butang type="submit" varian={varian} ikon={ikon} disabled={!!tahap} style={{ minHeight: 52, borderRadius: 16, fontSize: 16 }}>{tahap === "semak" ? "Menyemak…" : tahap ? sibuk : label}</Butang>
    </form>
  )
}

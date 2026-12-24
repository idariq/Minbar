import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { supabase } from "../supabase.js"
import { useTheme } from "../context/ThemeContext.jsx"
import Medan from "../components/ui/Medan.jsx"
import Butang from "../components/ui/Butang.jsx"

function Login() {
  const { C } = useTheme()
  const [emel, setEmel] = useState("")
  const [password, setPassword] = useState("")
  const [tunjukPassword, setTunjukPassword] = useState(false)
  const [ralat, setRalat] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    if (!emel.trim() || !password) return setRalat("Sila masukkan emel dan kata laluan.")
    setLoading(true)
    setRalat("")
    const { error } = await supabase.auth.signInWithPassword({ email: emel.trim(), password })
    setLoading(false)
    if (error) {
      if (error.message === "Invalid login credentials") setRalat("Emel atau kata laluan salah.")
      else if (error.status === 429 || /rate limit/i.test(error.message)) setRalat("Terlalu banyak percubaan — sila tunggu sebentar dan cuba lagi.")
      else setRalat(error.message || "Gagal log masuk.")
    }
  }

  return (
    <div style={{
      minHeight: "100svh", display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20, background: `linear-gradient(145deg, ${C.navy} 0%, ${C.navyDk} 100%)`,
    }}>
      <form onSubmit={handleLogin} style={{
        background: C.card, padding: "36px 28px", borderRadius: 26,
        width: "100%", maxWidth: 340, boxShadow: C.shadowMd,
      }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <img src="/logo-masjid.jpg" alt="" style={{ width: 56, height: 56, borderRadius: "50%", border: `2px solid ${C.gold}`, objectFit: "cover", marginBottom: 10 }} onError={e => { e.target.style.display = "none" }} />
          <h1 style={{ color: C.txt, fontSize: 26, fontWeight: "800" }}>Minbar</h1>
          <p style={{ color: C.txtMuted, fontSize: 15, marginTop: 4 }}>Pentadbiran Biro Pendidikan</p>
        </div>

        <Medan
          label="Emel"
          name="username"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={emel}
          autoFocus
          jarak={14}
          onChange={e => { setEmel(e.target.value); setRalat("") }}
        />
        <div style={{ position: "relative" }}>
          <Medan
            label="Kata laluan"
            name="password"
            type={tunjukPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            ralat={ralat}
            jarak={14}
            onChange={e => { setPassword(e.target.value); setRalat("") }}
            style={{ paddingRight: 48 }}
          />
          <button type="button" onClick={() => setTunjukPassword(v => !v)}
            aria-label={tunjukPassword ? "Sembunyikan kata laluan" : "Tunjukkan kata laluan"}
            style={{ position: "absolute", right: 4, top: 25, width: 48, height: 50, background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {tunjukPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        <Butang type="submit" disabled={loading}>{loading ? "Mengesahkan…" : "Log masuk"}</Butang>
      </form>
    </div>
  )
}

export default Login

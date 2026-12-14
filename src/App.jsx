import { useState, useEffect } from "react"
import { supabase } from "./supabase.js"
import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx"
import { UiProvider } from "./context/UiContext.jsx"
import Login from "./pages/Login.jsx"
import Utama from "./pages/Utama.jsx"
import Lagi from "./pages/Lagi.jsx"
import BiroPendidikan from "./pages/BiroPendidikan.jsx"
import JadualPegawai from "./pages/JadualPegawai.jsx"
import Portal from "./pages/Portal.jsx"
import LaporanBendahari from "./pages/LaporanBendahari.jsx"
import { useKembaliSistem } from "./hooks/useKembaliSistem.js"
import BottomNav from "./components/layout/BottomNav.jsx"

function Termuat() {
  const { C } = useTheme()
  return (
    <div style={{ minHeight: "100svh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg }}>
      <div role="status" aria-label="Memuatkan" style={{ width: 36, height: 36, border: `3px solid ${C.border}`, borderTopColor: C.navyTxt, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
    </div>
  )
}

// Ketinggian bar navigasi bawah (58px + kawasan selamat) — ruang bawah kandungan supaya tak tertutup
const RUANG_NAV = "calc(58px + env(safe-area-inset-bottom))"

function AppDalaman() {
  const [session, setSession] = useState(undefined) // undefined = belum semak, null = tiada sesi
  const [bendahariToken] = useState(() => new URLSearchParams(window.location.search).get("bendahari"))
  const [portalToken] = useState(() => new URLSearchParams(window.location.search).get("portal"))
  const [tab, setTab] = useState("utama") // utama | kuliah | pegawai | lagi
  const [dalam, setDalam] = useState(false) // sedang dalam paparan dalam (suntingan bulan dll.) → sembunyi bar bawah
  const [bukaBulanId, setBukaBulanId] = useState(null) // bulan yang diminta dibuka oleh halaman Utama

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  // Butang kembali sistem pada tab selain Utama → pulang ke Utama (bukan keluar apl)
  useKembaliSistem(!!session && !bendahariToken && !portalToken && tab !== "utama", () => setTab("utama"))

  if (portalToken) return (
    <Portal token={portalToken} onKeLogMasuk={() => {
      window.history.replaceState({}, "", window.location.pathname)
      window.location.reload()
    }} />
  )
  if (bendahariToken) return (
    <LaporanBendahari token={bendahariToken} onAdminLogin={() => {
      window.history.replaceState({}, "", window.location.pathname)
      window.location.reload()
    }} />
  )
  if (session === undefined) return <Termuat />
  if (!session) return <Login />

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column", paddingBottom: dalam ? 0 : RUANG_NAV }}>
      {tab === "utama" && (
        <Utama
          onBukaBulan={(id) => { setBukaBulanId(id); setTab("kuliah") }}
          onKeKuliah={() => setTab("kuliah")}
          onKePegawai={() => setTab("pegawai")}
        />
      )}
      {tab === "kuliah" && <BiroPendidikan onDalam={setDalam} bukaBulanId={bukaBulanId} onBukaDiguna={() => setBukaBulanId(null)} />}
      {tab === "pegawai" && <JadualPegawai onDalam={setDalam} />}
      {tab === "lagi" && <Lagi onLogKeluar={() => supabase.auth.signOut()} />}
      {!dalam && <BottomNav aktif={tab} onTukar={setTab} />}
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
      <UiProvider>
        <AppDalaman />
      </UiProvider>
    </ThemeProvider>
  )
}

export default App

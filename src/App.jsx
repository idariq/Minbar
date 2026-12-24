import { useState, useEffect, useRef, useCallback } from "react"
import { supabase } from "./supabase.js"
import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx"
import { UiProvider } from "./context/UiContext.jsx"
import Login from "./pages/Login.jsx"
import HariIni from "./pages/HariIni.jsx"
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
import { RUANG_NAV } from "./constants/layout.js"

function AppDalaman() {
  const [session, setSession] = useState(undefined) // undefined = belum semak, null = tiada sesi
  const [bendahariToken] = useState(() => new URLSearchParams(window.location.search).get("bendahari"))
  const [portalToken] = useState(() => new URLSearchParams(window.location.search).get("portal"))
  const [tab, setTab] = useState("utama") // utama | kuliah | wang | pegawai | lagi
  const penjagaRef = useRef(null) // fungsi daftar halaman aktif: pulang ke aras atas / sahkan perubahan belum simpan; false = batal
  const daftarPenjaga = useCallback(fn => { penjagaRef.current = fn }, [])
  const [buka, setBuka] = useState(null) // { id?, tab?, slotId?, view?, masa? } — apa yang diminta dibuka dalam tab Jadual/Wang

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  // Butang kembali sistem pada tab selain Utama → pulang ke Utama (bukan keluar apl)
  useKembaliSistem(!!session && !bendahariToken && !portalToken && tab !== "utama", () => setTab("utama"))

  // Tukar tab melalui bar bawah: minta halaman semasa sahkan perubahan belum simpan dahulu.
  // Tekan tab yang sudah aktif = pulang ke skrin utamanya (kembali dari dalam bulan/templat dll.).
  async function tukarTab(t) {
    const ok = await penjagaRef.current?.(t === tab)
    if (ok === false) return
    if (t === tab) return
    penjagaRef.current = null
    setTab(t)
  }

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
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", boxSizing: "border-box", paddingBottom: RUANG_NAV }}>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column" }}>
      {tab === "utama" && (
        <HariIni
          daftarPenjaga={daftarPenjaga}
          onBukaBulan={(id, sasaran) => { setBuka({ id, ...sasaran }); setTab(sasaran?.tab === "kewangan" ? "wang" : "kuliah") }}
          onKeKuliah={() => setTab("kuliah")}
          onKePegawai={() => setTab("pegawai")}
        />
      )}
      {(tab === "kuliah" || tab === "wang") && <BiroPendidikan mod={tab} daftarPenjaga={daftarPenjaga} buka={buka} onBukaDiguna={() => setBuka(null)} />}
      {tab === "pegawai" && <JadualPegawai daftarPenjaga={daftarPenjaga} />}
      {tab === "lagi" && <Lagi onBuka={sasaran => { setBuka(sasaran); setTab("kuliah") }} onLogKeluar={() => supabase.auth.signOut()} />}
      </div>
      <BottomNav aktif={tab} onTukar={tukarTab} />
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

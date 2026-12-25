import { useState, useEffect, useRef, useCallback } from "react"
import { supabase } from "./supabase.js"
import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx"
import { UiProvider } from "./context/UiContext.jsx"
import Login from "./pages/Login.jsx"
import HariIni from "./pages/HariIni.jsx"
import Tetapan from "./pages/Tetapan.jsx"
import BiroPendidikan from "./pages/BiroPendidikan.jsx"
import JadualPegawai from "./pages/JadualPegawai.jsx"
import Portal from "./pages/Portal.jsx"
import LaporanBendahari from "./pages/LaporanBendahari.jsx"
import { useLeretGelongsor } from "./hooks/useLeret.js"
import { useKembaliSistem } from "./hooks/useKembaliSistem.js"
import VersiBaharu from "./components/layout/VersiBaharu.jsx"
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

const URUTAN_TAB = ["utama", "kuliah", "wang"] // sama dengan bar bawah

function AppDalaman() {
  const [session, setSession] = useState(undefined) // undefined = belum semak, null = tiada sesi
  const [bendahariToken] = useState(() => new URLSearchParams(window.location.search).get("bendahari"))
  const [portalToken] = useState(() => new URLSearchParams(window.location.search).get("portal"))
  const [tab, setTab] = useState("utama") // utama | kuliah | wang | tetapan | pegawai | templat | rujukan | masa
  const penjagaRef = useRef(null) // fungsi daftar halaman aktif: pulang ke aras atas / sahkan perubahan belum simpan; false = batal
  const daftarPenjaga = useCallback(fn => { penjagaRef.current = fn }, [])
  const [buka, setBuka] = useState(null) // { id?, tab?, slotId? } — apa yang diminta dibuka dalam tab Jadual/Wang

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  // Butang kembali sistem pada tab selain Utama → pulang ke Utama (bukan keluar apl)
  useKembaliSistem(!!session && !bendahariToken && !portalToken && tab !== "utama", () => setTab("utama"))

  // Jadual pegawai dibuka dari Tetapan atau Hari ini; kembali ke tempat asalnya.
  // (Templat, rujukan dan masa mendaftarkan butang kembalinya sendiri dalam BiroPendidikan.)
  const [asalPegawai, setAsalPegawai] = useState("utama")
  const bukaPegawai = dari => { setAsalPegawai(dari); setTab("pegawai") }
  useKembaliSistem(!!session && tab === "pegawai" && asalPegawai === "tetapan", () => setTab("tetapan"))
  const dalamBulan = tab === "kuliah" || tab === "wang"
  const tabBar = dalamBulan ? tab : "utama" // Tetapan dan skrin di bawahnya berada di bawah "Hari ini"

  // Tukar tab melalui bar bawah: minta halaman semasa sahkan perubahan belum simpan dahulu.
  // Tekan tab yang sudah aktif = pulang ke skrin utamanya (kembali dari dalam bulan/templat dll.).
  async function tukarTab(t) {
    const ok = await penjagaRef.current?.(t === tab)
    if (ok === false) return false
    if (t === tab) return
    penjagaRef.current = null
    setTab(t)
  }

  // Leret kiri/kanan antara tiga tab utama (tidak dalam Tetapan dan skrin di bawahnya)
  const leret = useLeretGelongsor(tab, arah => {
    const kini = URUTAN_TAB.indexOf(tab), t = URUTAN_TAB[kini + arah]
    return kini >= 0 && t ? tukarTab(t) : false
  })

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
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", boxSizing: "border-box", paddingBottom: RUANG_NAV, overflowX: "clip" }}>
      <div {...leret} style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column" }}>
      {tab === "utama" && (
        <HariIni
          daftarPenjaga={daftarPenjaga}
          onBukaBulan={(id, sasaran) => { setBuka({ id, ...sasaran }); setTab(sasaran?.tab === "kewangan" ? "wang" : "kuliah") }}
          onKeKuliah={() => setTab("kuliah")}
          onKePegawai={() => bukaPegawai("utama")}
          onKeTetapan={() => setTab("tetapan")}
        />
      )}
      {(dalamBulan || ["templat", "rujukan", "masa"].includes(tab)) && <BiroPendidikan key={dalamBulan ? "bulan" : tab} mod={tab} onPulang={() => setTab("tetapan")} daftarPenjaga={daftarPenjaga} buka={buka} onBukaDiguna={() => setBuka(null)} />}
      {tab === "pegawai" && <JadualPegawai daftarPenjaga={daftarPenjaga} onPulang={() => setTab(asalPegawai)} />}
      {tab === "tetapan" && <Tetapan onPulang={() => setTab("utama")} onBuka={t => (t === "pegawai" ? bukaPegawai("tetapan") : setTab(t))} onLogKeluar={() => supabase.auth.signOut()} />}
      </div>
      <BottomNav aktif={tabBar} onTukar={tukarTab} />
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
      <UiProvider>
        <AppDalaman />
        <VersiBaharu />
      </UiProvider>
    </ThemeProvider>
  )
}

export default App

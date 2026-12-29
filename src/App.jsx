import { useState, useEffect, useRef, useCallback } from "react"
import { supabase } from "./supabase.js"
import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx"
import { UiProvider } from "./context/UiContext.jsx"
import Login from "./pages/Login.jsx"
import HariIni from "./pages/HariIni.jsx"
import Tetapan, { PautanSkrin } from "./pages/Tetapan.jsx"
import BiroPendidikan from "./pages/BiroPendidikan.jsx"
import JadualPegawai from "./pages/JadualPegawai.jsx"
import Portal, { PautanHilang, PautanLama } from "./pages/Portal.jsx"
import { useLeretGelongsor } from "./hooks/useLeret.js"
import TimPegawai from "./pages/pegawai/TimPegawai.jsx"
import PratontonTab from "./components/layout/PratontonTab.jsx"
import { useKembaliSistem } from "./hooks/useKembaliSistem.js"
import VersiBaharu from "./components/layout/VersiBaharu.jsx"
import { pautanHilang, tokenPautan as portalToken } from "./pasang.js"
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

const URUTAN_TAB = ["utama", "kuliah", "pegawai", "wang"] // sama dengan bar bawah
const TAJUK_TAB = { kuliah: { tajuk: "Kuliah", sub: "Masjid Parit Setongkat" }, pegawai: { tajuk: "Imam dan bilal", sub: "Jadual setiap bulan" }, wang: { tajuk: "Bendahari", sub: "Masjid Parit Setongkat" } }

function AppDalaman() {
  const [session, setSession] = useState(undefined) // undefined = belum semak, null = tiada sesi
  const [pautanLama] = useState(() => new URLSearchParams(window.location.search).has("bendahari")) // ditamatkan; diganti pautan portal
  const [tab, setTab] = useState("utama") // utama | kuliah | wang | tetapan | pegawai | templat | musim | rujukan | tim | pautan
  const [asal, setAsal] = useState(null) // { tab, buka } — skrin yang membuka jalan pintas ke skrin Tetapan; null = dibuka dari Tetapan
  const [sorokNav, setSorokNav] = useState(false) // skrin kerja penuh (mengisi jadual pegawai di telefon)
  const penjagaRef = useRef(null) // fungsi daftar halaman aktif: pulang ke aras atas / sahkan perubahan belum simpan; false = batal
  const daftarPenjaga = useCallback(fn => { penjagaRef.current = fn }, [])
  const [buka, setBuka] = useState(null) // { id?, tab?, slotId?, senarai?, ubah? } — apa yang diminta dibuka dalam tab Kuliah/Pegawai/Bendahari

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  // Butang kembali sistem pada tab selain Utama → pulang ke Utama (bukan keluar apl)
  // Jadual pegawai disimpan dengan butang Simpan, jadi perubahan yang belum disimpan ditanya dahulu
  useKembaliSistem(!!session && !pautanLama && !portalToken && tab !== "utama", () => (tab === "pegawai" ? tukarTab("utama") : setTab("utama")))

  // (Templat dan rujukan mendaftarkan butang kembalinya sendiri dalam BiroPendidikan.)
  const dalamBulan = tab === "kuliah" || tab === "wang"
  const tabBar = URUTAN_TAB.includes(tab) ? tab : asal?.tab || "utama" // Tetapan dan skrin di bawahnya berada di bawah "Hari ini"

  // Tukar tab melalui bar bawah: minta halaman semasa sahkan perubahan belum simpan dahulu.
  // Tekan tab yang sudah aktif = pulang ke skrin utamanya (kembali dari dalam bulan/templat dll.).
  async function tukarTab(t) {
    const ok = await penjagaRef.current?.(t === tab)
    if (ok === false) return false
    if (t === tab) return
    penjagaRef.current = null
    setAsal(null)
    setTab(t)
  }

  // Jalan pintas dari Kuliah, Pegawai dan Bendahari terus ke satu skrin Tetapan; `buka` = apa yang dibuka semula selepas kembali
  async function pintas(t, buka) {
    const dari = tab
    if ((await tukarTab(t)) !== false) setAsal({ tab: dari, buka })
  }
  function pulang() {
    if (asal) setBuka(asal.buka)
    setAsal(null)
    setTab(asal?.tab || "tetapan")
  }

  // Leret kiri/kanan antara empat tab utama (tidak dalam Tetapan dan skrin di bawahnya)
  const tabSebelah = arah => (URUTAN_TAB.includes(tab) ? URUTAN_TAB[URUTAN_TAB.indexOf(tab) + arah] : undefined)
  const { bekas, landasan, jiran } = useLeretGelongsor({ kunci: tab, ada: arah => !!tabSebelah(arah), pindah: arah => tukarTab(tabSebelah(arah)) })

  if (portalToken) return (
    <Portal token={portalToken} onKeLogMasuk={() => {
      window.history.replaceState({}, "", window.location.pathname)
      window.location.reload()
    }} />
  )
  if (pautanHilang) return <PautanHilang />
  if (pautanLama) return (
    <PautanLama onKeLogMasuk={() => {
      window.history.replaceState({}, "", window.location.pathname)
      window.location.reload()
    }} />
  )
  if (session === undefined) return <Termuat />
  if (!session) return <Login />

  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", boxSizing: "border-box", paddingBottom: sorokNav ? 0 : RUANG_NAV, overflowX: "clip" }}>
      <div ref={bekas} style={{ flex: 1, minHeight: 0, overflow: "clip", display: "flex", flexDirection: "column" }}>
      <div ref={landasan} style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column" }}>
      {tab === "utama" && (
        <HariIni
          daftarPenjaga={daftarPenjaga}
          onBukaBulan={(id, sasaran) => { setBuka({ id, ...sasaran }); setTab(sasaran?.tab === "kewangan" ? "wang" : "kuliah") }}
          onKeKuliah={() => setTab("kuliah")}
          onKePegawai={() => { setBuka({ ubah: true }); setTab("pegawai") }}
          onKeTetapan={() => setTab("tetapan")}
        />
      )}
      {(dalamBulan || ["templat", "musim", "rujukan"].includes(tab)) && <BiroPendidikan key={dalamBulan ? "bulan" : tab} mod={tab} onPulang={pulang} onPintas={pintas} daftarPenjaga={daftarPenjaga} buka={buka} onBukaDiguna={() => setBuka(null)} />}
      {tab === "pegawai" && <JadualPegawai daftarPenjaga={daftarPenjaga} onSorokNav={setSorokNav} onPintas={pintas} buka={buka} onBukaDiguna={() => setBuka(null)} />}
      {tab === "tim" && <TimPegawai onPulang={pulang} />}
      {tab === "pautan" && <PautanSkrin onPulang={pulang} />}
      {tab === "tetapan" && <Tetapan onPulang={() => setTab("utama")} onBuka={setTab} onLogKeluar={() => supabase.auth.signOut()} />}
      </div>
      {jiran && <PratontonTab gaya={jiran.gaya} utama={tabSebelah(jiran.arah) === "utama"} {...TAJUK_TAB[tabSebelah(jiran.arah)]} />}
      </div>
      </div>
      {!sorokNav && <BottomNav aktif={tabBar} onTukar={tukarTab} />}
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

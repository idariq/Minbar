import { useState, useEffect } from "react"
import { ArrowLeft, ChevronRight, Clock, Mic, Repeat, Smartphone, Users, Sun, Moon, LogOut, Eye, EyeOff, Link2, Copy } from "lucide-react"
import { supabase } from "../supabase.js"
import { useKembaliSistem } from "../hooks/useKembaliSistem.js"
import { Kumpulan, PetakIkon } from "../components/ui/Kumpulan.jsx"
import { useTheme } from "../context/ThemeContext.jsx"
import { useUi } from "../context/UiContext.jsx"
import Helaian from "../components/ui/Helaian.jsx"
import Butang from "../components/ui/Butang.jsx"
import Medan from "../components/ui/Medan.jsx"
import AksesPortal from "../components/AksesPortal.jsx"

// Setiap skrin bermula di atas (bekas tatal dikongsi dalam App)
const keAtas = el => el?.scrollIntoView({ block: "start" })

/** Tetapan: jadual (templat, penceramah, masa, pegawai), pautan baca sahaja, log keluar (sahkan kata laluan) dan mod paparan. */
export default function Tetapan({ onPulang, onBuka, onLogKeluar }) {
  const { C, mode, setMode } = useTheme()
  const { notis } = useUi()
  const [akses, setAkses] = useState(false)
  useKembaliSistem(akses, () => setAkses(false))
  const [dialog, setDialog] = useState(false)
  const [password, setPassword] = useState("")
  const [tunjuk, setTunjuk] = useState(false)
  const [ralat, setRalat] = useState("")
  const [muat, setMuat] = useState(false)
  const [bendahariLink, setBendahariLink] = useState("")

  useEffect(() => {
    let batal = false
    supabase.from("tetapan").select("bendahari_token").maybeSingle().then(({ data }) => {
      if (!batal && data?.bendahari_token) setBendahariLink(`${window.location.origin}/?bendahari=${data.bendahari_token}`)
    })
    return () => { batal = true }
  }, [])

  async function sahkanLogKeluar(e) {
    e.preventDefault()
    if (!password) return setRalat("Sila masuk kata laluan.")
    setMuat(true); setRalat("")
    // Emel diambil daripada sesi semasa (bukan pemalar dalam kod)
    const { data: { session } } = await supabase.auth.getSession()
    const { error } = await supabase.auth.signInWithPassword({ email: session?.user?.email || "", password })
    setMuat(false)
    if (error) setRalat("Kata laluan salah.")
    else onLogKeluar()
  }

  const tutupDialog = () => { setDialog(false); setPassword(""); setRalat(""); setTunjuk(false) }

  async function salinPautan() {
    try { await navigator.clipboard.writeText(bendahariLink); notis("Pautan disalin", "ok") }
    catch { notis("Gagal menyalin. Salin secara manual.") }
  }

  const h2 = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "26px 0 8px" }
  const baris = (Ikon, nama, huraian, klik, rona) => (
    <button key={nama} type="button" onClick={klik} style={{ width: "100%", minHeight: 68, display: "flex", alignItems: "center", gap: 14, padding: "10px 0", border: "none", borderTop: `1px solid ${C.border}`, background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
      <PetakIkon ikon={Ikon} rona={rona} />
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 16, fontWeight: "700" }}>{nama}</span><span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted }}>{huraian}</span></span>
      <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
    </button>
  )
  const kepala = (tajuk, kembali) => (
    <header style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <button type="button" onClick={kembali} aria-label="Kembali" style={{ width: 48, height: 48, borderRadius: 24, border: `1px solid ${C.border}`, background: C.card, color: C.txt, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}><ArrowLeft size={22} aria-hidden="true" /></button>
      <h1 style={{ fontSize: 27, fontWeight: "800", lineHeight: 1.15, letterSpacing: "-0.02em", color: C.txt }}>{tajuk}</h1>
    </header>
  )
  const besar = { minHeight: 52, borderRadius: 16, fontSize: 16 }

  if (akses) return (
    <div key="akses" ref={keAtas} style={{ padding: "20px 20px 32px" }}>
      {kepala("Pautan", () => setAkses(false))}
      <p style={{ margin: "14px 0 16px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Penerima boleh melihat sahaja, tanpa log masuk.</p>
      <AksesPortal />
      {bendahariLink && (
        <>
          <h2 style={h2}>Pautan bendahari (lama)</h2>
          <Butang varian="sekunder" ikon={Copy} onClick={salinPautan} style={besar}>Salin pautan bendahari</Butang>
        </>
      )}
    </div>
  )

  return (
    <div key="utama" ref={keAtas} style={{ padding: "20px 20px 32px" }}>
      {kepala("Tetapan", onPulang)}

      <h2 style={h2}>Jadual</h2>
      <Kumpulan>
      {baris(Repeat, "Templat mingguan", "Bulan baharu dijana daripada sini", () => onBuka("templat"))}
      {baris(Mic, "Penceramah dan kitab", "Nama, gambar, telefon, pengisian", () => onBuka("rujukan"))}
      {baris(Clock, "Masa kuliah", "Teks masa pada poster dan WhatsApp", () => onBuka("masa"))}
      {baris(Users, "Imam dan bilal", "Isi jadual pegawai sebulan", () => onBuka("pegawai"))}
      </Kumpulan>

      <h2 style={h2}>Akses</h2>
      <Kumpulan>
      {baris(Link2, "Pautan bendahari dan portal", "Lihat sahaja, tanpa log masuk", () => setAkses(true), "teal")}
      {baris(LogOut, "Log keluar", "Perlu kata laluan", () => setDialog(true), "merah")}
      </Kumpulan>

      <h2 style={h2}>Paparan</h2>
      <div role="radiogroup" aria-label="Mod paparan" style={{ display: "flex", gap: 5, background: C.card, border: `1px solid ${C.border}`, borderRadius: 19, padding: 5 }}>
        {[["light", "Terang", Sun], ["dark", "Gelap", Moon], ["system", "Ikut telefon", Smartphone]].map(([k, nama, Ikon]) => (
          <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)} style={{
            flex: 1, minHeight: 64, borderRadius: 14, border: "none", cursor: "pointer", fontSize: 14, fontWeight: "700", fontFamily: "inherit",
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5,
            background: mode === k ? C.navy : "transparent", color: mode === k ? "white" : C.txt,
          }}><Ikon size={20} aria-hidden="true" />{nama}</button>
        ))}
      </div>

      {dialog && (
        <Helaian tajuk="Log keluar?" sub="Masukkan kata laluan untuk sahkan." onTutup={tutupDialog}>
          <form onSubmit={sahkanLogKeluar}>
            <div style={{ position: "relative" }}>
              <Medan label="Kata laluan" type={tunjuk ? "text" : "password"} autoComplete="current-password" value={password} ralat={ralat} jarak={16}
                onChange={e => { setPassword(e.target.value); setRalat("") }} style={{ paddingRight: 54, minHeight: 52, fontSize: 16, borderRadius: 14 }} />
              <button type="button" onClick={() => setTunjuk(v => !v)} aria-label={tunjuk ? "Sembunyikan kata laluan" : "Tunjukkan kata laluan"}
                style={{ position: "absolute", right: 4, top: 25, width: 48, height: 52, background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "grid", placeItems: "center" }}>
                {tunjuk ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
              </button>
            </div>
            <Butang type="submit" disabled={muat} style={besar}>{muat ? "Menyemak…" : "Log keluar"}</Butang>
          </form>
        </Helaian>
      )}
    </div>
  )
}

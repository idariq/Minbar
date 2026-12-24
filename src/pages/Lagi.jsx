import BarTajuk from "../components/layout/BarTajuk.jsx"
import { useState, useEffect } from "react"
import { ChevronRight, Clock, Repeat, Users, Sun, Moon, Monitor, LogOut, Eye, EyeOff, Link2, Copy } from "lucide-react"
import { supabase } from "../supabase.js"
import { useTheme } from "../context/ThemeContext.jsx"
import { useUi } from "../context/UiContext.jsx"
import Kad from "../components/ui/Kad.jsx"
import Butang from "../components/ui/Butang.jsx"
import Medan from "../components/ui/Medan.jsx"
import AksesPortal from "../components/AksesPortal.jsx"

/** Tab "Lagi": mod paparan, pautan Laporan Bendahari, log keluar (kekal sahkan kata laluan seperti sebelum ini). */
export default function Lagi({ onBuka, onLogKeluar }) {
  const { C, mode, setMode } = useTheme()
  const { notis } = useUi()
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

  async function salinPautan() {
    try { await navigator.clipboard.writeText(bendahariLink); notis("Pautan disalin", "ok") }
    catch { notis("Gagal menyalin. Salin secara manual.") }
  }

  const label = { fontSize: 12, fontWeight: "700", color: C.txtMuted, textTransform: "uppercase", letterSpacing: 1, margin: "20px 4px 8px" }
  return (
    <div>
      <BarTajuk tajuk="Lagi" sub="Tetapan & akaun" />
      <div style={{ padding: "0 16px 24px" }}>
        <div style={label}>Jadual kuliah</div>
        <Kad padding="0 16px" marginBottom={0}>
          {[[Repeat, "Templat mingguan", "Bulan baharu dijana daripada sini", { view: "templat" }], [Users, "Penceramah dan kitab", "Nama, gambar, telefon, pengisian", { view: "rujukan" }], [Clock, "Masa kuliah", "Teks masa pada poster dan WhatsApp", { masa: true }]].map(([Ikon, nama, huraian, sasaran], i) => (
            <button key={nama} type="button" onClick={() => onBuka(sasaran)} style={{ width: "100%", minHeight: 66, display: "flex", alignItems: "center", gap: 14, padding: "10px 0", border: "none", borderTop: i ? `1px solid ${C.border}` : "none", background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
              <Ikon size={22} color={C.navyTxt} aria-hidden="true" />
              <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 16, fontWeight: "700" }}>{nama}</span><span style={{ display: "block", fontSize: 14, color: C.txtMuted }}>{huraian}</span></span>
              <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
            </button>
          ))}
        </Kad>

        <div style={label}>Mod paparan</div>
        <div role="radiogroup" aria-label="Mod paparan" style={{ display: "flex", gap: 4, background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: 4 }}>
          {[["light", "Terang", Sun], ["dark", "Gelap", Moon], ["system", "Ikut Sistem", Monitor]].map(([k, nama, Ikon]) => (
            <button key={k} role="radio" aria-checked={mode === k} onClick={() => setMode(k)} style={{
              flex: 1, minHeight: 44, borderRadius: 10, border: "none", cursor: "pointer", fontSize: 12, fontWeight: "700",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              background: mode === k ? C.navy : "transparent", color: mode === k ? "white" : C.txtMuted,
            }}><Ikon size={14} aria-hidden="true" />{nama}</button>
          ))}
        </div>

        <div style={label}>Akses portal (baca sahaja)</div>
        <AksesPortal />

        {bendahariLink && (
          <>
            <div style={label}>Portal Bendahari (pautan lama)</div>
            <Kad>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: C.txtMuted, marginBottom: 10 }}>
                <Link2 size={14} aria-hidden="true" /> Pautan awam laporan bendahari (tanpa log masuk)
              </div>
              <div style={{ fontSize: 12, color: C.txt, wordBreak: "break-all", marginBottom: 12 }}>{bendahariLink}</div>
              <Butang varian="sekunder" ikon={Copy} onClick={salinPautan}>Salin pautan</Butang>
            </Kad>
          </>
        )}

        <div style={label}>Akaun</div>
        <Butang varian="bahayaHalus" ikon={LogOut} onClick={() => setDialog(true)}>Log keluar</Butang>
        <div style={{ textAlign: "center", fontSize: 12, color: C.txtMuted, marginTop: 24 }}>Minbar · Masjid Parit Setongkat</div>
      </div>

      {dialog && (
        <div onClick={() => { setDialog(false); setPassword(""); setRalat("") }} style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <form onClick={e => e.stopPropagation()} onSubmit={sahkanLogKeluar} role="dialog" aria-modal="true" aria-labelledby="lk-tajuk"
            style={{ background: C.card, color: C.txt, borderRadius: 16, padding: 22, width: "100%", maxWidth: 340, boxShadow: C.shadowMd }}>
            <div id="lk-tajuk" style={{ fontWeight: "800", fontSize: 16, marginBottom: 4 }}>Log keluar?</div>
            <div style={{ fontSize: 12.5, color: C.txtMuted, marginBottom: 14 }}>Sahkan kata laluan untuk log keluar.</div>
            <div style={{ position: "relative" }}>
              <Medan label="Kata laluan" type={tunjuk ? "text" : "password"} autoComplete="current-password" autoFocus value={password} ralat={ralat} jarak={12}
                onChange={e => { setPassword(e.target.value); setRalat("") }} style={{ paddingRight: 48 }} />
              <button type="button" onClick={() => setTunjuk(v => !v)} aria-label={tunjuk ? "Sembunyikan kata laluan" : "Tunjukkan kata laluan"}
                style={{ position: "absolute", right: 4, top: 24, width: 44, height: 46, background: "none", border: "none", cursor: "pointer", color: C.txtMuted, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {tunjuk ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Butang varian="sekunder" onClick={() => { setDialog(false); setPassword(""); setRalat("") }}>Batal</Butang>
              <Butang type="submit" disabled={muat}>{muat ? "Menyemak…" : "Log keluar"}</Butang>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

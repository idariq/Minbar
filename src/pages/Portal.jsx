import { useState, useEffect, useCallback } from "react"
import { CalendarDays, Users2, Wallet, Lock } from "lucide-react"
import { supabase } from "../supabase.js"
import { ingatPautan, lihatSahaja } from "../pasang.js"
import { keAtasHalaman } from "../penatal.js"
import { useTheme } from "../context/ThemeContext.jsx"
import { useLeretGelongsor } from "../hooks/useLeret.js"
import PratontonTab from "../components/layout/PratontonTab.jsx"
import { RUANG_NAV } from "../constants/layout.js"
import KepalaMinbar from "../components/ui/KepalaMinbar.jsx"
import BottomNav from "../components/layout/BottomNav.jsx"
import PasangMinbar from "../components/PasangMinbar.jsx"
import Medan from "../components/ui/Medan.jsx"
import Butang from "../components/ui/Butang.jsx"
import PortalJadual from "./portal/PortalJadual.jsx"
import PortalPengerusi from "./portal/PortalPengerusi.jsx"
import PortalSaya from "./portal/PortalSaya.jsx"
import PortalPegawai from "./portal/PortalPegawai.jsx"
import LaporanBendahari from "./LaporanBendahari.jsx"

// Tajuk kepala setiap paparan, untuk pratonton semasa dileret
const TAJUK_PORTAL = { jadual: "Kuliah", pegawai: "Pegawai", bendahari: "Bendahari" }
const SUB_PORTAL = { jadual: "Jadual kuliah", pegawai: "Jadual imam dan bilal", bendahari: "Laporan kewangan" }
const PAPARAN = [
  { kunci: "jadual", label: "Kuliah", ikon: CalendarDays },
  { kunci: "pegawai", label: "Pegawai", ikon: Users2 },
  { kunci: "bendahari", label: "Bendahari", ikon: Wallet },
]
const kunciPin = token => `minbar_portal_pin:${token}`
/** PIN diingat sehingga tab ditutup; sesetengah pelayar menyekat storan, jadi PIN ditanya semula. */
const pinSimpanan = token => { try { return sessionStorage.getItem(kunciPin(token)) } catch { return null } }
const simpanPin = (token, pin) => { try { if (pin) sessionStorage.setItem(kunciPin(token), pin); else sessionStorage.removeItem(kunciPin(token)) } catch { /* storan disekat */ } }

function Skrin({ ikon: Ikon, tajuk, mesej, children }) {
  const { C } = useTheme()
  return (
    <div style={{ minHeight: "100svh", background: C.bg, display: "flex", flexDirection: "column" }}>
      <KepalaMinbar sub="Masjid Parit Setongkat" />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 24px 32px", textAlign: "center", maxWidth: 360, width: "100%", margin: "0 auto" }}>
        {Ikon && <Ikon size={36} color={C.txtMuted} aria-hidden="true" style={{ marginBottom: 12 }} />}
        <h2 style={{ fontSize: 21, lineHeight: 1.3, fontWeight: "800", color: C.txt, marginBottom: 6 }}>{tajuk}</h2>
        {mesej && <p style={{ fontSize: 16, color: C.txtMuted, marginBottom: 16, lineHeight: 1.5 }}>{mesej}</p>}
        {children}
      </div>
    </div>
  )
}

/** Pautan bendahari lama (`?bendahari=`) yang sudah ditamatkan. */
export function PautanLama({ onKeLogMasuk }) {
  return <Skrin ikon={Lock} tajuk="Pautan ini sudah ditukar" mesej="Sila minta pautan laporan yang baharu daripada Biro Pendidikan."><Butang varian="sekunder" penuh={false} onClick={onKeLogMasuk}>Log masuk pentadbir</Butang></Skrin>
}

/** Ikon yang dipasang dibuka selepas data pelayar dipadam, jadi pautannya tiada lagi pada telefon. */
export function PautanHilang() {
  return <Skrin ikon={Lock} tajuk="Buka semula pautan anda" mesej="Tekan pautan Minbar dalam mesej WhatsApp anda sekali lagi. Selepas itu ikon ini boleh digunakan semula." />
}

/** Bekas tatalan semua pautan, seperti aplikasi utama. Halaman itu sendiri tidak ditatal: jika ditatal, Firefox Android menyorokkan bar alamatnya
 *  dan bar navigasi bawah terapung di tengah kandungan. Jalur di atas untuk pautan yang dibuka oleh biro melalui "Lihat seperti". */
function BingkaiPautan({ nama, children }) {
  const { C } = useTheme()
  return <div data-penatal style={{ height: "100dvh", overflowY: "auto", overflowX: "hidden", width: "100vw", marginLeft: "calc(50% - 50vw)", ...(lihatSahaja && { "--jalur-atas": "42px" }) }}>
    {lihatSahaja && <p role="status" style={{ position: "sticky", top: 0, zIndex: 500, maxWidth: 600, margin: "0 auto", height: 42, boxSizing: "border-box", padding: "0 16px", background: C.warningLt, color: C.warningTxt, fontSize: 16, fontWeight: "700", lineHeight: "42px", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Paparan {nama}. Lihat sahaja.</p>}
    {children}
  </div>
}

/** Portal baca-sahaja untuk penerima pautan `?portal=<token>` (PIN pilihan). Kandungan ditapis di pelayan mengikut skop. */
export default function Portal({ token, onKeLogMasuk }) {
  const { C } = useTheme()
  const [fasa, setFasa] = useState("memuat") // memuat | pin | ok | tidak_sah | terkunci | ralat
  const [info, setInfo] = useState(null)
  const [pin, setPin] = useState("")
  const [pinSah, setPinSah] = useState(null)
  const [ralatPin, setRalatPin] = useState("")
  const [hantar, setHantar] = useState(false)
  const [tab, setTab] = useState(null)

  const semak = useCallback(async (nilaiPin, daripadaSimpanan = false) => {
    try {
      const { data, error } = await supabase.rpc("portal_buka", { p_token: token, p_pin: nilaiPin || null })
      if (error || !data) { setFasa("ralat"); return }
      if (data.status === "ok") {
        const skop = PAPARAN.filter(p => data.skop.includes(p.kunci))
        setInfo({ nama: data.nama, pegawai: data.pegawai || null, paparan: skop }); setTab(skop[0]?.kunci || null); setPinSah(nilaiPin || null)
        if (nilaiPin) simpanPin(token, nilaiPin)
        ingatPautan(token)
        setFasa("ok")
      } else if (data.status === "perlu_pin" || data.status === "pin_salah") {
        if (data.status === "pin_salah") setRalatPin("PIN salah. Cuba lagi.")
        if (daripadaSimpanan) simpanPin(token, null)
        setFasa("pin")
      } else if (data.status === "terkunci") { setFasa("terkunci") }
      else setFasa("tidak_sah")
    } catch { setFasa("ralat") }
  }, [token])

  const buka = useCallback(async (nilaiPin) => {
    setHantar(true)
    await semak(nilaiPin)
    setHantar(false)
  }, [semak])

  useEffect(() => {
    const simpan = pinSimpanan(token)
    const t = setTimeout(() => semak(simpan || null, !!simpan), 0)
    return () => clearTimeout(t)
  }, [token, semak])

  const tukar = t => { keAtasHalaman(); setTab(t) }
  const tabSebelah = arah => info?.paparan?.[info.paparan.findIndex(p => p.kunci === tab) + arah]
  const { bekas, landasan, jiran } = useLeretGelongsor({ kunci: tab, ada: arah => !!tabSebelah(arah), pindah: arah => tukar(tabSebelah(arah).kunci) })

  if (fasa === "memuat") return <Skrin tajuk="Mengesahkan akses…" />
  if (fasa === "ralat") return <Skrin ikon={Lock} tajuk="Sambungan bermasalah" mesej="Tidak dapat menghubungi pelayan. Semak sambungan internet anda."><Butang penuh={false} onClick={() => { setFasa("memuat"); buka(pin || null) }}>Cuba lagi</Butang></Skrin>
  if (fasa === "tidak_sah") return <Skrin ikon={Lock} tajuk="Pautan tidak sah" mesej="Pautan ini tidak sah atau telah dibatalkan. Sila hubungi pentadbir untuk pautan baharu."><Butang varian="sekunder" penuh={false} onClick={onKeLogMasuk}>Log masuk pentadbir</Butang></Skrin>
  if (fasa === "terkunci") return <Skrin ikon={Lock} tajuk="Akses dikunci" mesej="Terlalu banyak percubaan PIN yang salah. Sila minta pentadbir menetapkan semula PIN anda." />
  if (fasa === "pin") return (
    <Skrin ikon={Lock} tajuk="Masukkan PIN" mesej="Pautan ini dilindungi PIN. PIN dihantar berasingan oleh pentadbir.">
      <form onSubmit={e => { e.preventDefault(); if (!pin) return setRalatPin("Sila masukkan PIN."); setRalatPin(""); buka(pin) }} style={{ width: "100%" }}>
        <Medan label="PIN" type="password" inputMode="numeric" autoComplete="one-time-code" autoFocus value={pin} ralat={ralatPin}
          onChange={e => { setPin(e.target.value.replace(/\D/g, "")); setRalatPin("") }} style={{ textAlign: "center", letterSpacing: 6, fontSize: 20 }} />
        <Butang type="submit" disabled={hantar}>{hantar ? "Mengesahkan…" : "Buka"}</Butang>
      </form>
    </Skrin>
  )

  const paparan = info.paparan
  if (!paparan.length) return <Skrin ikon={Lock} tajuk="Tiada paparan" mesej="Pautan ini belum diberi sebarang akses. Sila hubungi pentadbir." />
  if (info.pegawai && paparan.length === PAPARAN.length) return <BingkaiPautan nama={info.pegawai}><PortalPengerusi token={token} pin={pinSah} nama={info.pegawai} sapaan={info.nama} onKeLogMasuk={onKeLogMasuk} /></BingkaiPautan>
  if (info.pegawai) return <BingkaiPautan nama={info.pegawai}><PortalSaya token={token} pin={pinSah} nama={info.pegawai} sapaan={info.nama} /></BingkaiPautan>
  const banyak = paparan.length > 1
  return (
    <BingkaiPautan nama={info.nama}>
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column", background: C.bg, paddingBottom: banyak ? RUANG_NAV : 0, maxWidth: 600, margin: "0 auto", overflowX: "clip" }}>
      <div ref={bekas} style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      <div ref={landasan} style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
      {tab === "jadual" && <PortalJadual token={token} pin={pinSah} />}
      {tab === "pegawai" && <PortalPegawai token={token} pin={pinSah} />}
      {tab === "bendahari" && <LaporanBendahari token={token} pin={pinSah} portal tajuk={banyak ? TAJUK_PORTAL.bendahari : undefined} onAdminLogin={onKeLogMasuk} />}
      <PasangMinbar style={{ marginBottom: 16 }} />
      {jiran && <PratontonTab gaya={{ ...jiran.gaya, top: jiran.atas, bottom: "auto", height: "100svh" }} tajuk={TAJUK_PORTAL[tabSebelah(jiran.arah).kunci]} sub={SUB_PORTAL[tabSebelah(jiran.arah).kunci]} />}
      </div>
      </div>
      {banyak && <BottomNav aktif={tab} onTukar={tukar} senarai={paparan} label="Paparan portal" />}
    </div>
    </BingkaiPautan>
  )
}

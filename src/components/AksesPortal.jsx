import { useState, useEffect, useCallback } from "react"
import { notisPautan, pautanBendahari } from "../biro/tugasSaya.js"
import { Copy, Plus, Send, Lock, Link2Off } from "lucide-react"
import { supabase } from "../supabase.js"
import { useTheme } from "../context/ThemeContext.jsx"
import { useUi } from "../context/UiContext.jsx"
import PautanPegawai from "../pages/pegawai/PautanPegawai.jsx"
import Kad from "./ui/Kad.jsx"
import Butang from "./ui/Butang.jsx"
import Medan from "./ui/Medan.jsx"

const SKOP = [
  ["jadual", "Jadual kuliah", "Tarikh, penceramah, pengisian (tanpa kadar/agihan)"],
  ["pegawai", "Jadual pegawai", "Imam dan bilal bertugas"],
  ["bendahari", "Laporan kewangan", "Agihan, baki dan bayaran penceramah"],
]
const NAMA_SKOP = Object.fromEntries(SKOP.map(([k, n]) => [k, n]))

const pautanDari = token => `${window.location.origin}/?portal=${token}`
function masaLalu(iso) {
  if (!iso) return "Belum pernah dibuka"
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return "Dibuka baru sahaja"
  if (min < 60) return `Dibuka ${min} minit lalu`
  if (min < 1440) return `Dibuka ${Math.round(min / 60)} jam lalu`
  return `Dibuka ${new Date(iso).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" })}`
}

const LAJUR = "id,nama,token,skop,perlu_pin,aktif,cuba_gagal,dicipta_pada,terakhir_guna"

/** Pegawai dan AJK (PautanPegawai), kemudian pautan baca sahaja yang lain: cipta, salin/hantar, batal/aktif, tetapkan PIN, padam. */
export default function AksesPortal() {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const [senarai, setSenarai] = useState(null)
  const [ralatMuat, setRalatMuat] = useState("")
  const [borang, setBorang] = useState(false)
  const [nama, setNama] = useState("")
  const [skop, setSkop] = useState(["jadual"])
  const [pin, setPin] = useState("")
  const [ralatBorang, setRalatBorang] = useState("")
  const [hantar, setHantar] = useState(false)
  const [buka, setBuka] = useState(null) // id baris yang dikembangkan
  const [pinBaru, setPinBaru] = useState("")

  const [pertukaran, setPertukaran] = useState([]) // pertukaran pegawai daripada Tetapan

  const muat = useCallback(async () => {
    const baca = lajur => supabase.from("akses_portal").select(lajur).order("dicipta_pada", { ascending: false })
    const [t, penuh] = await Promise.all([supabase.from("tetapan").select("pertukaran_pegawai").maybeSingle(), baca(`${LAJUR},pegawai`)])
    if (t.error && !/column|schema cache/i.test(t.error.message)) { setRalatMuat("Senarai pegawai tidak dapat dimuat. Semak sambungan internet, kemudian cuba lagi."); setSenarai([]); return }
    setPertukaran(t.data?.pertukaran_pegawai || [])
    // Lajur `pegawai` belum wujud (SQL 00000017 belum dijalankan): pautan biasa kekal boleh diurus
    const { data, error } = penuh.error && /column|schema cache/i.test(penuh.error.message) ? await baca(LAJUR) : penuh
    if (error) {
      setRalatMuat(/akses_portal|relation|PGRST205|42P01/i.test(`${error.code} ${error.message}`)
        ? "Jadual akses_portal belum wujud. Jalankan migrasi 00000011_akses_portal.sql di Supabase SQL Editor."
        : "Gagal memuatkan senarai akses.")
      setSenarai([]); return
    }
    setRalatMuat(""); setSenarai(data)
  }, [])
  useEffect(() => {
    const t = setTimeout(muat, 0)
    return () => clearTimeout(t)
  }, [muat])

  function togolSkop(k) { setSkop(s => s.includes(k) ? s.filter(x => x !== k) : [...s, k]); setRalatBorang("") }

  async function cipta(e) {
    e.preventDefault()
    if (!nama.trim()) return setRalatBorang("Sila masukkan nama penerima.")
    if (!skop.length) return setRalatBorang("Pilih sekurang-kurangnya satu paparan.")
    if (pin && !/^\d{4,8}$/.test(pin)) return setRalatBorang("PIN mesti 4 hingga 8 digit.")
    setHantar(true)
    const { error } = await supabase.rpc("portal_cipta", { p_nama: nama.trim(), p_skop: skop, p_pin: pin || null })
    setHantar(false)
    if (error) return setRalatBorang(/portal_cipta|function/i.test(error.message) ? "Fungsi belum wujud. Jalankan migrasi 00000011_akses_portal.sql." : error.message)
    notis("Pautan dicipta", "ok")
    setNama(""); setSkop(["jadual"]); setPin(""); setBorang(false); setRalatBorang("")
    muat()
  }

  async function salin(a) {
    try { await navigator.clipboard.writeText(pautanDari(a.token)); notis("Pautan disalin", "ok") }
    catch { notis("Gagal menyalin. Salin secara manual.") }
  }
  function hantarWA(a) {
    const mesej = notisPautan({ sapaan: a.nama, isi: "Maklumat masjid boleh dilihat melalui pautan ini:", url: pautanDari(a.token), pin: a.perlu_pin })
    window.open(`https://wa.me/?text=${encodeURIComponent(mesej)}`, "_blank", "noopener")
  }
  async function togolAktif(a) {
    if (a.aktif && !(await sahkan({ tajuk: "Batalkan akses?", mesej: `Pautan "${a.nama}" tidak lagi boleh dibuka. Anda boleh mengaktifkannya semula.`, labelYa: "Batalkan", bahaya: true }))) return
    const { error } = await supabase.from("akses_portal").update({ aktif: !a.aktif }).eq("id", a.id)
    if (error) return notis("Gagal mengemas kini akses.")
    muat()
  }
  async function padam(a) {
    if (!(await sahkan({ tajuk: "Padam pautan?", mesej: `Padam akses "${a.nama}" secara kekal?`, labelYa: "Padam", bahaya: true }))) return
    const { error } = await supabase.from("akses_portal").delete().eq("id", a.id)
    if (error) return notis("Gagal memadam akses.")
    muat()
  }
  async function buangPin(a) {
    if (await sahkan({ tajuk: "Buang PIN?", mesej: `Sesiapa yang mendapat pautan "${a.nama}" boleh membukanya tanpa PIN.`, labelYa: "Buang PIN", bahaya: true })) tetapPin(a, null)
  }
  async function tetapPin(a, nilai) {
    if (nilai && !/^\d{4,8}$/.test(nilai)) return notis("PIN mesti 4 hingga 8 digit.")
    const { error } = await supabase.rpc("portal_tetap_pin", { p_id: a.id, p_pin: nilai || null })
    if (error) return notis("Gagal menetapkan PIN.")
    notis(nilai ? "PIN ditetapkan" : "PIN dibuang", "ok"); setPinBaru(""); muat()
  }

  const biasa = senarai?.filter(a => !a.pegawai && !pautanBendahari(a))
  const h2 = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "26px 0 8px" }

  return (
    <>
      {ralatMuat && <div role="alert" style={{ padding: 12, borderRadius: 12, background: C.dangerLt, color: C.danger, fontSize: 14, marginBottom: 10 }}>{ralatMuat}</div>}
      {ralatMuat && <Butang onClick={muat} style={{ marginBottom: 14 }}>Cuba lagi</Butang>}

      {senarai && !ralatMuat && <>
        <PautanPegawai tajuk={h2} pautan={senarai.filter(a => a.pegawai)} bendahari={senarai.filter(pautanBendahari)} pertukaran={pertukaran} masaLalu={masaLalu} onUbah={muat} />
        <h2 style={h2}>Pautan lain</h2>
      </>}
      {biasa?.map(a => {
        const kunci = a.cuba_gagal >= 5
        const terbuka = buka === a.id
        return (
          <Kad key={a.id} padding={14} marginBottom={10} style={{ opacity: a.aktif ? 1 : 0.65 }}>
            <button type="button" onClick={() => { setBuka(terbuka ? null : a.id); setPinBaru("") }} aria-expanded={terbuka}
              style={{ all: "unset", cursor: "pointer", display: "block", width: "100%", minHeight: 44, boxSizing: "border-box" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ flex: 1, fontWeight: "800", fontSize: 16, color: C.txt }}>{a.nama}</div>
                {kunci && <span style={{ fontSize: 14, fontWeight: "700", color: C.danger }}>Dikunci</span>}
                {!a.aktif && <span style={{ fontSize: 14, fontWeight: "700", color: C.txtMuted }}>Dibatalkan</span>}
                {a.perlu_pin && <Lock size={13} color={C.txtMuted} aria-label="Dilindungi PIN" />}
              </div>
              <div style={{ fontSize: 14, color: C.txtMuted, marginTop: 3 }}>{a.skop.map(k => NAMA_SKOP[k] || k).join(" · ")}</div>
              <div style={{ fontSize: 14, color: C.txtMuted, marginTop: 2 }}>{masaLalu(a.terakhir_guna)}</div>
            </button>
            {terbuka && (
              <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                {a.aktif && <div style={{ display: "flex", gap: 8 }}>
                  <Butang varian="sekunder" ikon={Copy} onClick={() => salin(a)}>Salin</Butang>
                  <Butang varian="sekunder" ikon={Send} onClick={() => hantarWA(a)}>WhatsApp</Butang>
                </div>}
                <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                  <div style={{ flex: 1 }}>
                    <Medan label={a.perlu_pin ? (kunci ? "PIN baharu (buka kunci)" : "Tukar PIN") : "Tetapkan PIN"} type="password" inputMode="numeric" autoComplete="off"
                      value={pinBaru} jarak={0} placeholder="4–8 digit" onChange={e => setPinBaru(e.target.value.replace(/\D/g, ""))} />
                  </div>
                  <Butang penuh={false} saiz="md" onClick={() => tetapPin(a, pinBaru)} disabled={!pinBaru}>Simpan</Butang>
                </div>
                {a.perlu_pin && <Butang varian="hantu" onClick={() => buangPin(a)}>Buang PIN</Butang>}
                <div style={{ display: "flex", gap: 8 }}>
                  <Butang varian={a.aktif ? "bahayaHalus" : "sekunder"} ikon={a.aktif ? Link2Off : undefined} onClick={() => togolAktif(a)}>{a.aktif ? "Batalkan akses" : "Aktifkan semula"}</Butang>
                  {!a.aktif && <Butang varian="bahayaHalus" onClick={() => padam(a)}>Padam</Butang>}
                </div>
              </div>
            )}
          </Kad>
        )
      })}

      {biasa && !biasa.length && !ralatMuat && !borang && (
        <Kad><div style={{ fontSize: 15, color: C.txtMuted, textAlign: "center" }}>Belum ada pautan. Cipta satu untuk berkongsi jadual dengan orang lain (baca sahaja).</div></Kad>
      )}

      {borang ? (
        <Kad tajuk="Pautan baharu">
          <form onSubmit={cipta}>
            <Medan label="Nama penerima" value={nama} placeholder="cth. Ustaz Ahmad" autoFocus onChange={e => { setNama(e.target.value); setRalatBorang("") }} />
            <fieldset style={{ border: "none", padding: 0, margin: "0 0 12px" }}>
              <legend style={{ fontSize: 13, fontWeight: "700", color: C.txt, marginBottom: 6 }}>Boleh melihat</legend>
              {SKOP.map(([k, n, ket]) => (
                <label key={k} style={{ display: "flex", alignItems: "flex-start", gap: 10, minHeight: 44, padding: "6px 0", cursor: "pointer" }}>
                  <input type="checkbox" checked={skop.includes(k)} onChange={() => togolSkop(k)} style={{ width: 20, height: 20, marginTop: 1, accentColor: C.navy }} />
                  <span><span style={{ fontSize: 16, fontWeight: "600", color: C.txt }}>{n}</span><br /><span style={{ fontSize: 14, color: C.txtMuted }}>{ket}</span></span>
                </label>
              ))}
            </fieldset>
            <Medan label="PIN (pilihan)" type="password" inputMode="numeric" autoComplete="off" value={pin} petunjuk="4–8 digit. Hantar PIN berasingan daripada pautan. Kosongkan jika tidak perlu."
              onChange={e => { setPin(e.target.value.replace(/\D/g, "")); setRalatBorang("") }} />
            {ralatBorang && <div role="alert" style={{ color: C.danger, fontSize: 14, marginBottom: 10 }}>{ralatBorang}</div>}
            <div style={{ display: "flex", gap: 8 }}>
              <Butang varian="sekunder" onClick={() => { setBorang(false); setRalatBorang("") }}>Batal</Butang>
              <Butang type="submit" disabled={hantar}>{hantar ? "Mencipta…" : "Cipta pautan"}</Butang>
            </div>
          </form>
        </Kad>
      ) : (
        <Butang ikon={Plus} onClick={() => setBorang(true)}>Pautan baharu</Butang>
      )}
    </>
  )
}

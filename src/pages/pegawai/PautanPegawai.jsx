import { useState } from "react"
import { Copy, ExternalLink, Link2Off, Send } from "lucide-react"
import { supabase } from "../../supabase.js"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import { BULAN_MULA_RANCANGAN, JAWATAN, timBulan } from "../../biro/timPegawai.js"
import { jawatanOrang, mesejPautan, skopPegawai } from "../../biro/tugasSaya.js"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Medan from "../../components/ui/Medan.jsx"

const pautanDari = token => `${window.location.origin}/?portal=${token}`

/** Pautan peribadi setiap imam, bilal, noja dan pengerusi. `pautan` = baris akses_portal yang ada `pegawai`; `pertukaran` = daripada Tetapan → Pegawai bertugas. */
export default function PautanPegawai({ pautan, pertukaran, masaLalu, onUbah }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const [pilih, setPilih] = useState(null) // { nama, id? }; id = pautan lama yang patut dibatalkan
  const [pin, setPin] = useState("")
  const [sibuk, setSibuk] = useState(false)

  // Pegawai semasa dan yang akan mula bertugas; pautan orang lain ditanda untuk dibatalkan
  const kini = [sekarangMalaysia().iso.slice(0, 7), BULAN_MULA_RANCANGAN].sort()[1]
  const semuaTim = [kini, ...(pertukaran || []).map(x => x.mula).filter(m => m > kini).sort()].map(b => timBulan(pertukaran, b))
  const jawatan = new Map()
  for (const t of semuaTim) for (const [k] of JAWATAN) if (!jawatan.has(t[k])) jawatan.set(t[k], jawatanOrang(t, t[k]))
  const skop = nama => skopPegawai(jawatan.get(nama) || [])
  // Paparan pautan mesti sepadan dengan jawatan sekarang (cth. bekas pengerusi tidak lagi melihat kewangan)
  const sepadan = a => jawatan.has(a.pegawai) && a.skop.length === skop(a.pegawai).length
  const aktif = nama => pautan.find(a => a.pegawai === nama && a.aktif && sepadan(a))
  const lama = pautan.filter(a => a.aktif && !sepadan(a))
  const a = pilih && (pilih.id ? pautan.find(x => x.id === pilih.id) : aktif(pilih.nama))
  const nama = pilih?.nama, pengerusi = !!pilih && !pilih.id && skop(nama).length > 1
  const buka = p => { setPin(""); setPilih(p) }

  async function cipta() {
    setSibuk(true)
    const { error } = await supabase.from("akses_portal").insert({ nama, pegawai: nama, skop: skop(nama) })
    if (error) notis(/column|schema cache/i.test(error.message) ? "Belum boleh dicipta. Jalankan SQL 00000017_pautan_pegawai.sql dahulu." : "Pautan tidak dapat dicipta. Semak sambungan internet, kemudian cuba lagi.")
    else await onUbah()
    setSibuk(false)
  }
  async function batal() {
    if (!(await sahkan({ tajuk: "Batalkan pautan?", mesej: `${nama} tidak lagi boleh membuka jadual dengan pautan ini. Pautan baharu boleh dicipta kemudian.`, labelYa: "Batalkan pautan", bahaya: true }))) return
    setSibuk(true)
    const { error } = await supabase.from("akses_portal").update({ aktif: false }).eq("id", a.id)
    setSibuk(false)
    if (error) return notis("Pautan tidak dapat dibatalkan. Cuba lagi.")
    setPilih(null); notis("Pautan dibatalkan", "ok"); onUbah()
  }
  async function salin() {
    try { await navigator.clipboard.writeText(pautanDari(a.token)); notis("Pautan disalin", "ok") }
    catch { notis("Gagal menyalin. Guna butang WhatsApp.") }
  }
  const mesej = a && mesejPautan({ nama, jawatan: jawatan.get(nama) || [], url: pautanDari(a.token), pin: a.perlu_pin })
  async function simpanPin(nilai) {
    if (nilai && !/^\d{4,8}$/.test(nilai)) return notis("PIN mesti 4 hingga 8 digit.")
    setSibuk(true)
    const { error } = await supabase.rpc("portal_tetap_pin", { p_id: a.id, p_pin: nilai || null })
    setSibuk(false)
    if (error) return notis("PIN tidak dapat disimpan. Cuba lagi.")
    setPin(""); notis(nilai ? "PIN ditetapkan" : "PIN dibuang", "ok"); onUbah()
  }
  const baris = (nama, sub) => { const x = aktif(nama); return <BarisPilih key={nama} tajuk={nama} sub={sub} onClick={() => buka({ nama })} kanan={<span style={{ flexShrink: 0, maxWidth: "46%", fontSize: 14, lineHeight: 1.4, textAlign: "right", fontWeight: x ? "500" : "700", color: x ? C.txtMuted : C.navyTxt }}>{x ? masaLalu(x.terakhir_guna) : "Cipta pautan"}</span>} /> }
  return <>
    <Kumpulan>{[...jawatan].map(([nama, sub]) => baris(nama, sub.join(" dan ")))}</Kumpulan>
    {lama.length > 0 && <>
      <p style={{ margin: "14px 0 8px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Pautan lama yang masih aktif selepas pertukaran:</p>
      <Kumpulan>{lama.map(x => <BarisPilih key={x.id} tajuk={x.pegawai} sub={x.skop.length > 1 ? "Boleh melihat semua, termasuk kewangan" : "Jadual imam dan bilal"} onClick={() => buka({ nama: x.pegawai, id: x.id })} kanan={<span style={{ flexShrink: 0, fontSize: 14, fontWeight: "700", color: C.danger }}>Batalkan</span>} />)}</Kumpulan>
    </>}
    {pilih && (
      <Helaian atas={pilih.id ? "Pautan lama" : jawatan.get(nama)?.join(" dan ")} tajuk={`Pautan ${nama}`} sub={a ? masaLalu(a.terakhir_guna) : pengerusi ? "Lihat kuliah, imam dan bilal, kehadiran semua pegawai dan laporan kewangan, dan tanda waktu yang dia ganti." : `Lihat tugas sendiri, papan penuh dan rekod sendiri, dan tanda waktu yang dia ganti.${jawatan.get(nama)?.some(j => j === "Imam 1" || j === "Bilal 1") ? " Juga mengisi jadual bulan baharu." : ""}`} onTutup={() => !sibuk && setPilih(null)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {!a ? <Butang disabled={sibuk} onClick={cipta}>{sibuk ? "Mencipta…" : "Cipta pautan"}</Butang> : <>
            {!pilih.id && <>
              <Butang ikon={Send} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mesej)}`, "_blank", "noopener")}>Hantar melalui WhatsApp</Butang>
              <Butang varian="sekunder" ikon={Copy} onClick={salin}>Salin pautan</Butang>
              <Butang varian="sekunder" ikon={ExternalLink} onClick={() => window.open(`${pautanDari(a.token)}&lihat=1`, "_blank", "noopener")}>Lihat seperti {nama}</Butang>
              {pengerusi && <form onSubmit={e => { e.preventDefault(); simpanPin(pin) }} style={{ display: "flex", gap: 8, alignItems: "flex-end", margin: "4px 0" }}>
                <div style={{ flex: 1 }}><Medan label={a.perlu_pin ? "Tukar PIN" : "PIN (pilihan)"} type="password" inputMode="numeric" autoComplete="off" value={pin} jarak={0} placeholder="4–8 digit" onChange={e => setPin(e.target.value.replace(/\D/g, ""))} /></div>
                <Butang type="submit" penuh={false} disabled={!pin || sibuk}>Simpan</Butang>
              </form>}
              {pengerusi && a.perlu_pin && <Butang varian="hantu" disabled={sibuk} onClick={() => simpanPin(null)}>Buang PIN</Butang>}
            </>}
            <Butang varian="bahayaHalus" ikon={Link2Off} disabled={sibuk} onClick={batal}>Batalkan pautan</Butang>
          </>}
        </div>
      </Helaian>
    )}
  </>
}

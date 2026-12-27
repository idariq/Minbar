import { useState } from "react"
import { Copy, ExternalLink, Link2Off, Send } from "lucide-react"
import { supabase } from "../../supabase.js"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import { BULAN_MULA_RANCANGAN, timBulan } from "../../biro/timPegawai.js"
import { jawatanOrang } from "../../biro/tugasSaya.js"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"

const BERTUGAS = ["imam1", "imam2", "imam3", "bilal1", "bilal2", "bilal3", "noja"]
const pautanDari = token => `${window.location.origin}/?portal=${token}`

/** Pautan peribadi setiap imam, bilal dan noja. `pautan` = baris akses_portal yang ada `pegawai`; `pertukaran` = daripada Tetapan → Pegawai bertugas. */
export default function PautanPegawai({ pautan, pertukaran, masaLalu, onUbah }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const [pilih, setPilih] = useState(null) // nama
  const [sibuk, setSibuk] = useState(false)

  // Pegawai semasa dan yang akan mula bertugas; pautan orang lain ditanda untuk dibatalkan
  const kini = [sekarangMalaysia().iso.slice(0, 7), BULAN_MULA_RANCANGAN].sort()[1]
  const semuaTim = [kini, ...(pertukaran || []).map(x => x.mula).filter(m => m > kini).sort()].map(b => timBulan(pertukaran, b))
  const jawatan = new Map()
  for (const t of semuaTim) for (const k of BERTUGAS) if (!jawatan.has(t[k])) jawatan.set(t[k], jawatanOrang(t, t[k]).filter(l => l !== "Pengerusi").join(" dan "))
  const aktif = nama => pautan.find(a => a.pegawai === nama && a.aktif)
  const bekas = [...new Set(pautan.filter(a => a.aktif && !jawatan.has(a.pegawai)).map(a => a.pegawai))]
  const a = pilih && aktif(pilih)

  async function cipta() {
    setSibuk(true)
    const { error } = await supabase.from("akses_portal").insert({ nama: pilih, pegawai: pilih, skop: ["pegawai"] })
    if (error) notis(/column|schema cache/i.test(error.message) ? "Belum boleh dicipta. Jalankan SQL 00000017_pautan_pegawai.sql dahulu." : "Pautan tidak dapat dicipta. Semak sambungan internet, kemudian cuba lagi.")
    else await onUbah()
    setSibuk(false)
  }
  async function batal() {
    if (!(await sahkan({ tajuk: "Batalkan pautan?", mesej: `${pilih} tidak lagi boleh membuka jadual dengan pautan ini. Pautan baharu boleh dicipta kemudian.`, labelYa: "Batalkan pautan", bahaya: true }))) return
    setSibuk(true)
    // Semua pautan aktif orang ini, sekiranya tercipta dua kali
    const { error } = await supabase.from("akses_portal").update({ aktif: false }).eq("pegawai", pilih).eq("aktif", true)
    setSibuk(false)
    if (error) return notis("Pautan tidak dapat dibatalkan. Cuba lagi.")
    setPilih(null); notis("Pautan dibatalkan", "ok"); onUbah()
  }
  async function salin() {
    try { await navigator.clipboard.writeText(pautanDari(a.token)); notis("Pautan disalin", "ok") }
    catch { notis("Gagal menyalin. Guna butang WhatsApp.") }
  }
  const mesej = a && `Assalamualaikum ${pilih}, ini pautan jadual tugas anda di Masjid Parit Setongkat:\n${pautanDari(a.token)}\n\nPautan ini untuk anda sahaja.`
  const baris = (nama, sub) => { const x = aktif(nama); return <BarisPilih key={nama} tajuk={nama} sub={sub} onClick={() => setPilih(nama)} kanan={<span style={{ flexShrink: 0, maxWidth: "46%", fontSize: 14, lineHeight: 1.4, textAlign: "right", fontWeight: x ? "500" : "700", color: x ? C.txtMuted : C.navyTxt }}>{x ? masaLalu(x.terakhir_guna) : "Cipta pautan"}</span>} /> }
  return <>
    <Kumpulan>{[...jawatan].map(([nama, sub]) => baris(nama, sub))}</Kumpulan>
    {bekas.length > 0 && <>
      <p style={{ margin: "14px 0 8px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Tidak lagi bertugas, tetapi pautannya masih aktif:</p>
      <Kumpulan>{bekas.map(nama => baris(nama, "Tekan untuk membatalkan"))}</Kumpulan>
    </>}
    {pilih && (
      <Helaian atas={jawatan.get(pilih) || "Tidak lagi bertugas"} tajuk={`Pautan ${pilih}`} sub={a ? masaLalu(a.terakhir_guna) : "Lihat sahaja: tugas sendiri, papan penuh dan rekod sendiri."} onTutup={() => !sibuk && setPilih(null)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {!a ? <Butang disabled={sibuk} onClick={cipta}>{sibuk ? "Mencipta…" : "Cipta pautan"}</Butang> : <>
            {jawatan.has(pilih) && <>
              <Butang ikon={Send} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mesej)}`, "_blank", "noopener")}>Hantar melalui WhatsApp</Butang>
              <Butang varian="sekunder" ikon={Copy} onClick={salin}>Salin pautan</Butang>
              <Butang varian="sekunder" ikon={ExternalLink} onClick={() => window.open(pautanDari(a.token), "_blank", "noopener")}>Lihat seperti {pilih}</Butang>
            </>}
            <Butang varian="bahayaHalus" ikon={Link2Off} disabled={sibuk} onClick={batal}>Batalkan pautan</Butang>
          </>}
        </div>
      </Helaian>
    )}
  </>
}

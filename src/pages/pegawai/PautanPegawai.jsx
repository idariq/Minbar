import { useState } from "react"
import { Copy, ExternalLink, Link2Off, Send } from "lucide-react"
import { supabase } from "../../supabase.js"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import { BULAN_MULA_RANCANGAN, JAWATAN, timBulan } from "../../biro/timPegawai.js"
import { jawatanOrang, mesejPautan, sapaanAsal, skopPegawai } from "../../biro/tugasSaya.js"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Medan from "../../components/ui/Medan.jsx"

const pautanDari = token => `${window.location.origin}/?portal=${token}`

/** Nama sebenar dengan sapaan (`akses_portal.nama`); "" jika belum diisi. Nama magnet pegawai ialah `akses_portal.pegawai`. */
const namaSebenar = a => (a && a.nama !== a.pegawai ? a.nama : "")

/** Pautan peribadi pegawai (imam, bilal, noja) dan ahli jawatankuasa (pengerusi, bendahari). `pautan` = baris akses_portal yang ada `pegawai`; `bendahari` = pautan laporan kewangan sahaja; `tajuk` = gaya tajuk bahagian; `pertukaran` = daripada Tetapan → Pegawai bertugas. */
export default function PautanPegawai({ tajuk, pautan, bendahari, pertukaran, masaLalu, onUbah }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const [pilih, setPilih] = useState(null) // { nama, id? }; id = pautan lama yang patut dibatalkan; { nama, bendahari: true, id? } = bendahari (tanpa id: belum dicipta)
  const [pin, setPin] = useState(""), [namaBaru, setNamaBaru] = useState(""), [magnet, setMagnet] = useState(""), [ralatMagnet, setRalatMagnet] = useState("")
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
  const a = pilih && (pilih.bendahari ? bendahari.find(x => x.id === pilih.id) : pilih.id ? pautan.find(x => x.id === pilih.id) : aktif(pilih.nama))
  const nama = pilih?.nama, pautanLama = !!pilih?.id && !pilih.bendahari
  const jawatanPilih = pilih?.bendahari ? ["Bendahari"] : jawatan.get(nama) || []
  const pengerusi = !pautanLama && jawatanPilih.includes("Pengerusi"), berPin = pengerusi || !!pilih?.bendahari // pautan yang memaparkan kewangan
  const buka = p => { setPin(""); setMagnet(p.nama); setRalatMagnet(""); setNamaBaru(namaSebenar(p.bendahari ? bendahari.find(x => x.id === p.id) : aktif(p.nama))); setPilih(p) }

  async function cipta() {
    // Pautan yang dicipta semula mengekalkan nama sebenar yang pernah diisi
    const lalu = namaSebenar(pautan.find(x => x.pegawai === nama && namaSebenar(x)))
    setSibuk(true)
    const { error } = await supabase.from("akses_portal").insert({ nama: lalu || nama, pegawai: nama, skop: skop(nama) })
    if (error) notis(/column|schema cache/i.test(error.message) ? "Belum boleh dicipta. Jalankan SQL 00000017_pautan_pegawai.sql dahulu." : "Pautan tidak dapat dicipta. Semak sambungan internet, kemudian cuba lagi.")
    else { setNamaBaru(lalu); await onUbah() }
    setSibuk(false)
  }
  const namaKemas = namaBaru.trim().replace(/\s+/g, " ")
  const magnetKemas = magnet.trim().replace(/\s+/g, " ")
  const tukarMagnet = !!a && !!a.pegawai && magnetKemas !== nama, tukarNama = !!a && namaKemas !== namaSebenar(a)
  async function simpanNama(e) {
    e.preventDefault()
    if (tukarMagnet) {
      if (!magnetKemas) return setRalatMagnet("Masukkan nama magnet.")
      if (!(await sahkan({ tajuk: `Tukar ${nama} kepada ${magnetKemas}?`, mesej: `Nama ini ditukar pada semua jadual mulai Januari 2027, termasuk yang sudah dikunci. Jika orangnya yang bertukar, guna Tetapan → Pegawai bertugas.`, labelYa: "Tukar nama" }))) return
    }
    setSibuk(true)
    try {
      if (tukarMagnet) {
        const { data, error } = await supabase.rpc("tukar_nama_magnet", { p_lama: nama, p_baru: magnetKemas })
        if (error) return notis(/tukar_nama_magnet|function|schema cache/i.test(error.message) ? "Nama magnet belum boleh ditukar. Jalankan SQL 00000024_tukar_nama_magnet.sql dahulu." : "Nama magnet tidak dapat ditukar. Cuba lagi.")
        if (data !== "ok") return setRalatMagnet(data === "ada" ? `Nama ${magnetKemas} sudah digunakan.` : "Nama ini tidak boleh digunakan.")
      }
      if (tukarNama) {
        const { error } = await supabase.from("akses_portal").update({ nama: namaKemas || (tukarMagnet ? magnetKemas : nama) }).eq("id", a.id)
        if (error) { notis("Nama sebenar tidak dapat disimpan. Cuba lagi."); if (tukarMagnet) { setPilih(null); onUbah() } return }
      }
      if (tukarMagnet) setPilih(null)
      else if (pilih.bendahari) setPilih({ ...pilih, nama: namaKemas })
      setNamaBaru(namaKemas); notis("Nama disimpan", "ok"); onUbah()
    } finally { setSibuk(false) }
  }
  async function ciptaBendahari(e) {
    e.preventDefault()
    const n = namaKemas
    setSibuk(true)
    const { data, error } = await supabase.from("akses_portal").insert({ nama: n, skop: ["bendahari"] }).select("id").single()
    if (error) notis("Pautan tidak dapat dicipta. Semak sambungan internet, kemudian cuba lagi.")
    else { await onUbah(); setPilih({ nama: n, bendahari: true, id: data.id }) }
    setSibuk(false)
  }
  async function batal() {
    if (!(await sahkan({ tajuk: "Batalkan pautan?", mesej: `${nama} tidak lagi boleh membuka ${pilih.bendahari ? "laporan kewangan" : "jadual"} dengan pautan ini. Pautan baharu boleh dicipta kemudian.`, labelYa: "Batalkan pautan", bahaya: true }))) return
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
  const mesej = a && mesejPautan({ nama, sebenar: namaSebenar(a), jawatan: jawatanPilih, url: pautanDari(a.token), pin: a.perlu_pin })
  async function simpanPin(nilai) {
    if (nilai && !/^\d{4,8}$/.test(nilai)) return notis("PIN mesti 4 hingga 8 digit.")
    setSibuk(true)
    const { error } = await supabase.rpc("portal_tetap_pin", { p_id: a.id, p_pin: nilai || null })
    setSibuk(false)
    if (error) return notis("PIN tidak dapat disimpan. Cuba lagi.")
    setPin(""); notis(nilai ? "PIN ditetapkan" : "PIN dibuang", "ok"); onUbah()
  }
  const barisPautan = (x, tajuk, sub, p) => <BarisPilih key={x?.id || tajuk} tajuk={tajuk} sub={sub} onClick={() => buka(p)} kanan={<span style={{ flexShrink: 0, maxWidth: "46%", fontSize: 14, lineHeight: 1.4, textAlign: "right", fontWeight: x ? "500" : "700", color: x ? C.txtMuted : C.navyTxt }}>{!x ? "Cipta pautan" : x.cuba_gagal >= 5 ? "PIN dikunci" : masaLalu(x.terakhir_guna)}</span>} />
  const baris = ([nama, j]) => { const x = aktif(nama), penuh = namaSebenar(x); return barisPautan(x, penuh || nama, penuh ? `${j.join(" dan ")} · ${nama}` : j.join(" dan "), { nama }) }
  const ajk = j => j.includes("Pengerusi")
  return <>
    <h2 style={{ ...tajuk, marginTop: 0 }}>Pegawai</h2>
    <Kumpulan>{[...jawatan].filter(([, j]) => !ajk(j)).map(baris)}</Kumpulan>
    <h2 style={tajuk}>Ahli Jawatankuasa</h2>
    <Kumpulan>
      {[...jawatan].filter(([, j]) => ajk(j)).map(baris)}
      {bendahari.length ? bendahari.map(x => barisPautan(x, x.nama, x.nama === "Bendahari" ? undefined : "Bendahari", { nama: x.nama, bendahari: true, id: x.id })) : barisPautan(null, "Bendahari", undefined, { nama: "Bendahari", bendahari: true })}
    </Kumpulan>
    {lama.length > 0 && <>
      <p style={{ margin: "14px 0 8px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Pautan lama yang masih aktif selepas pertukaran:</p>
      <Kumpulan>{lama.map(x => <BarisPilih key={x.id} tajuk={x.pegawai} sub={x.skop.length > 1 ? "Boleh melihat semua, termasuk kewangan" : "Jadual imam dan bilal"} onClick={() => buka({ nama: x.pegawai, id: x.id })} kanan={<span style={{ flexShrink: 0, fontSize: 14, fontWeight: "700", color: C.danger }}>Batalkan</span>} />)}</Kumpulan>
    </>}
    {pilih && (
      <Helaian atas={pautanLama ? "Pautan lama" : pilih.bendahari && !a ? "Ahli Jawatankuasa" : jawatanPilih.join(" dan ")} tajuk={`Pautan ${nama}`} sub={a ? masaLalu(a.terakhir_guna) : pilih.bendahari ? "Lihat laporan kewangan sahaja: wang diterima, bayaran penceramah dan baki. Tidak boleh mengubah apa-apa." : pengerusi ? "Lihat kuliah, imam dan bilal, kehadiran semua pegawai dan laporan kewangan, dan tanda waktu yang dia ganti." : `Lihat tugas sendiri, papan penuh dan rekod sendiri, dan tanda waktu yang dia ganti.${jawatanPilih.some(j => j === "Imam 1" || j === "Bilal 1") ? " Juga mengisi jadual bulan baharu." : ""}`} onTutup={() => !sibuk && setPilih(null)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {!a && pilih.bendahari ? <form onSubmit={ciptaBendahari}>
            <Medan label="Nama sebenar dan sapaan" value={namaBaru} placeholder="cth. Tuan Haji Rahman" maxLength={60} autoComplete="off" petunjuk="Digunakan dalam WhatsApp dan pautannya." onChange={e => setNamaBaru(e.target.value)} />
            <Butang type="submit" disabled={sibuk || !namaKemas}>{sibuk ? "Mencipta…" : "Cipta pautan"}</Butang>
          </form> : !a ? <Butang disabled={sibuk} onClick={cipta}>{sibuk ? "Mencipta…" : "Cipta pautan"}</Butang> : <>
            {!pautanLama && <>
              <form onSubmit={simpanNama} style={{ marginBottom: 6 }}>
                <Medan label="Nama sebenar dan sapaan" value={namaBaru} jarak={0} maxLength={60} autoComplete="off" placeholder="cth. Ustaz Ahmad" onChange={e => setNamaBaru(e.target.value)} />
                <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.45, color: C.txtMuted, overflowWrap: "anywhere" }}>WhatsApp: "Assalamualaikum {namaSebenar(a) || sapaanAsal(nama, jawatanPilih)}."</p>
                {!pilih.bendahari && <div style={{ marginTop: 14 }}><Medan label="Nama magnet" value={magnet} jarak={0} maxLength={12} autoComplete="off" ralat={ralatMagnet} petunjuk="Nama pendek pada papan dan jadual." onChange={e => { setMagnet(e.target.value); setRalatMagnet("") }} /></div>}
                {(tukarNama || tukarMagnet) && <Butang type="submit" disabled={sibuk || (pilih.bendahari && !namaKemas)} style={{ marginTop: 8 }}>Simpan nama</Butang>}
              </form>
              <Butang ikon={Send} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mesej)}`, "_blank", "noopener")}>Hantar melalui WhatsApp</Butang>
              <Butang varian="sekunder" ikon={Copy} onClick={salin}>Salin pautan</Butang>
              <Butang varian="sekunder" ikon={ExternalLink} onClick={() => window.open(`${pautanDari(a.token)}&lihat=1`, "_blank", "noopener")}>Lihat seperti {nama}</Butang>
              {berPin && <form onSubmit={e => { e.preventDefault(); simpanPin(pin) }} style={{ display: "flex", gap: 8, alignItems: "flex-end", margin: "4px 0" }}>
                <div style={{ flex: 1 }}><Medan label={a.cuba_gagal >= 5 ? "PIN baharu (buka kunci)" : a.perlu_pin ? "Tukar PIN" : "PIN (pilihan)"} type="password" inputMode="numeric" autoComplete="off" value={pin} jarak={0} placeholder="4–8 digit" onChange={e => setPin(e.target.value.replace(/\D/g, ""))} /></div>
                <Butang type="submit" penuh={false} disabled={!pin || sibuk}>Simpan</Butang>
              </form>}
              {berPin && a.perlu_pin && <Butang varian="hantu" disabled={sibuk} onClick={() => simpanPin(null)}>Buang PIN</Butang>}
            </>}
            <Butang varian="bahayaHalus" ikon={Link2Off} disabled={sibuk} onClick={batal}>Batalkan pautan</Butang>
          </>}
        </div>
      </Helaian>
    )}
  </>
}

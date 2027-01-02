import { useState } from "react"
import { Copy, ExternalLink, Link2Off, Send, Users2 } from "lucide-react"
import { supabase } from "../../supabase.js"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import { labelDariBulan } from "../../biro/kosong.js"
import { BULAN_MULA_RANCANGAN, labelJawatan, senaraiPegawai } from "../../biro/timPegawai.js"
import { mesejPautan, sapaanAsal, skopPegawai } from "../../biro/tugasSaya.js"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { PilNama } from "./NamaPegawai.jsx"
import { SejarahPertukaran, TukarBendahari, TukarOrang } from "./TukarOrang.jsx"

const pautanDari = token => `${window.location.origin}/?portal=${token}`

/** Nama sebenar dengan sapaan (`akses_portal.nama`); "" jika belum diisi. Nama magnet pegawai ialah `akses_portal.pegawai`. */
const namaSebenar = a => (a && a.nama !== a.pegawai ? a.nama : "")

/** Pegawai (imam, bilal, noja) dan ahli jawatankuasa (pengerusi, bendahari): nama, pautan peribadi dan pertukaran orang. `pautan` = baris akses_portal yang ada `pegawai`; `bendahari` = pautan laporan kewangan sahaja; `tajuk` = gaya tajuk bahagian; `pertukaran` = `tetapan.pertukaran_pegawai`. */
export default function PautanPegawai({ tajuk, pautan, bendahari, pertukaran, masaLalu, onUbah }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const [pilih, setPilih] = useState(null) // { nama, id? }; id = pautan lama yang patut dibatalkan; { nama, bendahari: true, id? } = bendahari (tanpa id: belum dicipta)
  const [pin, setPin] = useState(""), [namaBaru, setNamaBaru] = useState(""), [magnet, setMagnet] = useState(""), [ralatMagnet, setRalatMagnet] = useState("")
  const [sibuk, setSibuk] = useState(false), [tukar, setTukar] = useState(false) // borang pertukaran orang di atas helaian

  // Pegawai semasa dan yang akan mula bertugas; pautan orang lain ditanda untuk dibatalkan
  const kini = [sekarangMalaysia().iso.slice(0, 7), BULAN_MULA_RANCANGAN].sort()[1]
  const semua = senaraiPegawai(pertukaran, kini)
  const jawatan = new Map(semua.map(o => [o.nama, o.kunci.map(labelJawatan)]))
  const skop = nama => skopPegawai(jawatan.get(nama) || [])
  // Paparan pautan mesti sepadan dengan jawatan sekarang (cth. bekas pengerusi tidak lagi melihat kewangan)
  const sepadan = a => jawatan.has(a.pegawai) && a.skop.length === skop(a.pegawai).length
  const aktif = nama => pautan.find(a => a.pegawai === nama && a.aktif && sepadan(a))
  const lama = pautan.filter(a => a.aktif && !sepadan(a))
  const a = pilih && (pilih.bendahari ? bendahari.find(x => x.id === pilih.id) : pilih.id ? pautan.find(x => x.id === pilih.id) : aktif(pilih.nama))
  const nama = pilih?.nama, pautanLama = !!pilih?.id && !pilih.bendahari
  const orang = pilih && !pilih.bendahari && !pautanLama ? semua.find(o => o.nama === nama) : null
  const jawatanPilih = pilih?.bendahari ? ["Bendahari"] : jawatan.get(nama) || []
  const pengerusi = !pautanLama && jawatanPilih.includes("Pengerusi"), berPin = pengerusi || !!pilih?.bendahari // pautan yang memaparkan kewangan
  // Pautan yang dicipta semula mengekalkan nama sebenar yang pernah diisi
  const namaLalu = n => namaSebenar(pautan.find(x => x.pegawai === n && namaSebenar(x)))
  const buka = p => { setPin(""); setMagnet(p.nama); setRalatMagnet(""); setNamaBaru(p.bendahari ? namaSebenar(bendahari.find(x => x.id === p.id)) : namaSebenar(aktif(p.nama)) || namaLalu(p.nama)); setPilih(p) }

  async function cipta(e) {
    e.preventDefault()
    if (tukarMagnet) return simpanNama(e)
    setSibuk(true)
    const { error } = await supabase.from("akses_portal").insert({ nama: namaKemas || nama, pegawai: nama, skop: skop(nama) })
    if (error) notis(/column|schema cache/i.test(error.message) ? "Belum boleh dicipta. Jalankan SQL 00000017_pautan_pegawai.sql dahulu." : "Pautan tidak dapat dicipta. Semak sambungan internet, kemudian cuba lagi.")
    else await onUbah()
    setSibuk(false)
  }
  const namaKemas = namaBaru.trim().replace(/\s+/g, " ")
  const magnetKemas = magnet.trim().replace(/\s+/g, " ")
  const tukarMagnet = !!orang && magnetKemas !== nama, tukarNama = !!a && namaKemas !== namaSebenar(a)
  async function simpanNama(e) {
    e.preventDefault()
    if (tukarMagnet) {
      if (!magnetKemas) return setRalatMagnet("Masukkan nama magnet.")
      if (!(await sahkan({ tajuk: `Tukar ${nama} kepada ${magnetKemas}?`, mesej: `Nama ini ditukar pada semua jadual mulai Januari 2027, termasuk yang sudah dikunci. Jika orangnya yang bertukar, tekan Batal dan guna "Orangnya bertukar".`, labelYa: "Tukar nama" }))) return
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
      if (tukarMagnet && !a) { await onUbah(); setPilih({ nama: magnetKemas }); setMagnet(magnetKemas); return notis("Nama disimpan", "ok") }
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
  async function buangPin() {
    if (await sahkan({ tajuk: "Buang PIN?", mesej: `Sesiapa yang mendapat pautan ${nama} boleh melihat laporan kewangan tanpa PIN.`, labelYa: "Buang PIN", bahaya: true })) simpanPin(null)
  }
  /** Selepas pertukaran: terus ke orang baharu supaya pautannya dicipta. */
  async function selepasTukar(baharu) {
    const lamaBerpautan = !!a
    setTukar(false); setPilih(null)
    await onUbah()
    if (!pautan.some(x => x.pegawai === baharu && x.aktif)) buka({ nama: baharu, ganti: lamaBerpautan ? nama : "" })
  }
  const tempoh = o => o.mula ? ` mulai ${labelDariBulan(o.mula)}` : o.hingga ? ` hingga ${labelDariBulan(o.hingga)}` : ""
  const status = x => <span style={{ display: "block", fontWeight: x && x.cuba_gagal < 5 ? "500" : "700", color: x && x.cuba_gagal < 5 ? C.txtMuted : C.navyTxt }}>{!x ? "Belum ada pautan" : x.cuba_gagal >= 5 ? "PIN dikunci" : masaLalu(x.terakhir_guna)}</span>
  const baris = o => { const x = aktif(o.nama); return <BarisPilih key={o.nama} tajuk={namaSebenar(x) || o.nama} sub={<>{jawatan.get(o.nama).join(" dan ")}{tempoh(o)}{status(x)}</>} onClick={() => buka({ nama: o.nama })}
    kanan={<PilNama nama={o.nama} peranan={o.kunci[0].replace(/\d$/, "")} tim={o.tim} style={{ flex: "0 0 120px", textAlign: "center" }} />} /> }
  const barisBendahari = x => <BarisPilih key={x?.id || "tiada"} tajuk={x?.nama || "Bendahari"} sub={<>{x && x.nama !== "Bendahari" && "Bendahari"}{status(x)}</>} onClick={() => buka({ nama: x?.nama || "Bendahari", bendahari: true, id: x?.id })} />
  // Pautan orang lama, jika ada: masih digunakan sehingga penggantinya mula, atau terus dibatalkan
  const digantikan = pilih?.ganti && semua.find(o => o.nama === pilih.ganti)
  const notaGanti = !pilih?.ganti ? "" : !digantikan ? `Batalkan juga pautan ${pilih.ganti}, di bawah senarai.` : digantikan.hingga ? `${pilih.ganti} masih bertugas hingga ${labelDariBulan(digantikan.hingga)}. Batalkan pautannya selepas itu.` : ""
  // Yang sudah ada pengganti tidak perlu butang ini; batalkan pertukarannya dahulu jika tersilap
  const butangTukar = (pilih?.bendahari ? a : orang && !orang.hingga) && <Butang varian="sekunder" ikon={Users2} disabled={sibuk} onClick={() => setTukar(true)}>{pilih.bendahari ? "Bendahari bertukar" : "Orangnya bertukar"}</Butang>
  const medanMagnet = <Medan label="Nama magnet" value={magnet} jarak={0} maxLength={12} autoComplete="off" ralat={ralatMagnet} petunjuk="Nama pendek pada papan magnet dan jadual." onChange={e => { setMagnet(e.target.value); setRalatMagnet("") }} />
  const ajk = o => o.kunci.includes("pengerusi")
  return <>
    <h2 style={{ ...tajuk, marginTop: 0 }}>Pegawai</h2>
    <Kumpulan>{semua.filter(o => !ajk(o)).map(baris)}</Kumpulan>
    <h2 style={tajuk}>Ahli Jawatankuasa</h2>
    <Kumpulan>
      {semua.filter(ajk).map(baris)}
      {bendahari.length ? bendahari.map(barisBendahari) : barisBendahari(null)}
    </Kumpulan>
    {lama.length > 0 && <>
      <p style={{ margin: "14px 0 8px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Pautan lama yang masih aktif selepas pertukaran:</p>
      <Kumpulan>{lama.map(x => <BarisPilih key={x.id} tajuk={x.pegawai} sub={x.skop.length > 1 ? "Boleh melihat semua, termasuk kewangan" : "Jadual imam dan bilal"} onClick={() => buka({ nama: x.pegawai, id: x.id })} kanan={<span style={{ flexShrink: 0, fontSize: 14, fontWeight: "700", color: C.danger }}>Batalkan</span>} />)}</Kumpulan>
    </>}
    <SejarahPertukaran tajuk={tajuk} pertukaran={pertukaran || []} onUbah={onUbah} />
    {pilih && (
      <Helaian atas={pautanLama ? "Pautan lama" : pilih.bendahari && !a ? "Ahli Jawatankuasa" : `${jawatanPilih.join(" dan ")}${orang ? tempoh(orang) : ""}`} tajuk={(!pautanLama && namaSebenar(a)) || nama} sub={a ? masaLalu(a.terakhir_guna) : pilih.bendahari ? "Pautannya: lihat laporan kewangan sahaja: wang diterima, bayaran penceramah dan baki. Tidak boleh mengubah apa-apa." : pengerusi ? "Pautannya: lihat kuliah, imam dan bilal, kehadiran semua pegawai dan laporan kewangan, dan tanda waktu yang dia ganti." : `Pautannya: lihat tugas sendiri, jadual penuh dan rekod sendiri, dan tanda waktu yang dia ganti.${jawatanPilih.some(j => j === "Imam 1" || j === "Bilal 1") ? " Juga mengisi jadual bulan baharu." : ""}`} onTutup={() => !sibuk && setPilih(null)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {!a && pilih.bendahari ? <form onSubmit={ciptaBendahari}>
            <Medan label="Nama sebenar dan sapaan" value={namaBaru} placeholder="cth. Tuan Haji Rahman" maxLength={60} autoComplete="off" petunjuk="Digunakan dalam WhatsApp dan pautannya." onChange={e => setNamaBaru(e.target.value)} />
            <Butang type="submit" disabled={sibuk || !namaKemas}>{sibuk ? "Mencipta…" : "Cipta pautan"}</Butang>
          </form> : !a ? <>
            {notaGanti && <p style={{ margin: "0 0 4px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>{notaGanti}</p>}
            <form onSubmit={cipta}>
              <Medan label="Nama sebenar dan sapaan" value={namaBaru} placeholder="cth. Ustaz Ahmad" maxLength={60} autoComplete="off" petunjuk="Digunakan dalam WhatsApp dan pautannya." onChange={e => setNamaBaru(e.target.value)} />
              {medanMagnet}
              <Butang type="submit" disabled={sibuk} style={{ marginTop: 14 }}>{tukarMagnet ? "Simpan nama magnet" : sibuk ? "Mencipta…" : "Cipta pautan"}</Butang>
            </form>
            {butangTukar}
          </> : <>
            {!pautanLama && <>
              <form onSubmit={simpanNama} style={{ marginBottom: 6 }}>
                <Medan label="Nama sebenar dan sapaan" value={namaBaru} jarak={0} maxLength={60} autoComplete="off" placeholder="cth. Ustaz Ahmad" onChange={e => setNamaBaru(e.target.value)} />
                <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.45, color: C.txtMuted, overflowWrap: "anywhere" }}>WhatsApp: "Assalamualaikum {namaSebenar(a) || sapaanAsal(nama, jawatanPilih)}."</p>
                {orang && <div style={{ marginTop: 14 }}>{medanMagnet}</div>}
                {pilih.bendahari && tukarNama && <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.45, color: C.txtMuted }}>Ini membetulkan nama sahaja; pautannya kekal sama. Jika orangnya berubah, tekan "Bendahari bertukar".</p>}
                {(tukarNama || tukarMagnet) && <Butang type="submit" disabled={sibuk || (pilih.bendahari && !namaKemas)} style={{ marginTop: 8 }}>Simpan nama</Butang>}
              </form>
              <Butang ikon={Send} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mesej)}`, "_blank", "noopener")}>Hantar melalui WhatsApp</Butang>
              <Butang varian="sekunder" ikon={Copy} onClick={salin}>Salin pautan</Butang>
              <Butang varian="sekunder" ikon={ExternalLink} onClick={() => window.open(`${pautanDari(a.token)}&lihat=1`, "_blank", "noopener")}>Lihat seperti {nama}</Butang>
              {butangTukar}
              {berPin && <form onSubmit={e => { e.preventDefault(); simpanPin(pin) }} style={{ display: "flex", gap: 8, alignItems: "flex-end", margin: "4px 0" }}>
                <div style={{ flex: 1 }}><Medan label={a.cuba_gagal >= 5 ? "PIN baharu (buka kunci)" : a.perlu_pin ? "Tukar PIN" : "PIN (pilihan)"} type="password" inputMode="numeric" autoComplete="off" value={pin} jarak={0} placeholder="4–8 digit" onChange={e => setPin(e.target.value.replace(/\D/g, ""))} /></div>
                <Butang type="submit" penuh={false} disabled={!pin || sibuk}>Simpan</Butang>
              </form>}
              {berPin && a.perlu_pin && <Butang varian="hantu" disabled={sibuk} onClick={buangPin}>Buang PIN</Butang>}
            </>}
            <Butang varian="bahayaHalus" ikon={Link2Off} disabled={sibuk} onClick={batal}>Batalkan pautan</Butang>
          </>}
        </div>
      </Helaian>
    )}
    {tukar && pilih?.bendahari && a && <TukarBendahari pautan={a} onTutup={() => setTukar(false)} onTersimpan={async n => { await onUbah(); setTukar(false); setPin(""); setNamaBaru(n); setPilih({ nama: n, bendahari: true, id: a.id }) }} />}
    {tukar && orang && <TukarOrang orang={orang} pertukaran={pertukaran} onTutup={() => setTukar(false)} onTersimpan={selepasTukar} />}
  </>
}

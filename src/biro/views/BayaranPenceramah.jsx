import { useEffect, useRef, useState } from "react"
import { Copy, Download, Pencil, QrCode, Trash2, Upload } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import { muatTurun } from "../../muatTurun.js"
import { iphone } from "../../pasang.js"
import { Baris } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { Ske } from "../../components/ui/Ske.jsx"
import { BANK, akaunBerkumpulan, angkaSahaja, muatBayaran, padamBayaran, semakBayaran, simpanBayaran } from "../bayaran.js"
import { kecilkanGambar } from "../muatNaik.js"

const KOSONG = { bank: "", no_akaun: "", nama_akaun: "", qr: "" }
const jadiDataUrl = blob => new Promise((ok, gagal) => { const b = new FileReader(); b.onload = () => ok(b.result); b.onerror = () => gagal(new Error("Gambar ini tidak dapat dibaca.")); b.readAsDataURL(blob) })

/** QR memenuhi skrin, untuk diimbas dengan telefon lain. Tekan di mana-mana untuk tutup. */
function QrBesar({ qr, nama, onTutup }) {
  useKembaliSistem(true, onTutup)
  return <button type="button" aria-label="Tutup QR" onClick={e => { e.stopPropagation(); onTutup() }} style={{ position: "fixed", inset: 0, zIndex: 300, border: "none", padding: 12, background: "#fff", cursor: "pointer" }}>
    <img src={qr} alt={`QR ${nama}`} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
  </button>
}

function Borang({ penceramah, asal, onSiap, onUbah }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const [isi, setIsi] = useState({ ...KOSONG, ...asal })
  const [ralat, setRalat] = useState(""), [sibuk, setSibuk] = useState("")
  const ubah = patch => { setRalat(""); setIsi(x => ({ ...x, ...patch })); onUbah() }

  async function pilihQr(ev) {
    const fail = ev.target.files[0]
    ev.target.value = ""
    if (!fail) return
    setSibuk("qr")
    try { ubah({ qr: await jadiDataUrl(await kecilkanGambar(fail, { maks: 1600 })) }) } catch (e) { setRalat(e.message) } finally { setSibuk("") }
  }
  async function simpan() {
    const salah = semakBayaran(isi)
    if (salah) return setRalat(salah)
    setSibuk("simpan")
    try { onSiap(await simpanBayaran(penceramah.id, isi)); notis("Maklumat bayaran disimpan.", "ok") } catch (e) { setRalat(`Belum disimpan. ${e.message}`) } finally { setSibuk("") }
  }
  async function padam() {
    if (!(await sahkan({ tajuk: "Padam maklumat bayaran?", mesej: `Akaun dan QR ${penceramah.nama} akan dipadam.`, labelYa: "Padam", bahaya: true }))) return
    setSibuk("padam")
    try { await padamBayaran(penceramah.id); onSiap(null, true); notis("Maklumat bayaran dipadam.", "ok") } catch (e) { setRalat(`Belum dipadam. ${e.message}`) } finally { setSibuk("") }
  }
  return <>
    {!asal && <p style={{ fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>Belum ada maklumat bayaran. Isi sekali sahaja: akaun bank, QR, atau kedua-duanya.</p>}
    <Baris label="Bank"><Lungsur cari label="Bank" tajuk="Pilih bank" kosong="Pilih bank" nilai={isi.bank || ""} onUbah={bank => ubah({ bank })} pilihan={BANK} /></Baris>
    <Medan label="Nombor akaun" jarak={0} inputMode="numeric" autoComplete="off" value={akaunBerkumpulan(isi.no_akaun)} onChange={e => ubah({ no_akaun: angkaSahaja(e.target.value).slice(0, 20) })} />
    <Medan label="Nama pemegang akaun" jarak={0} autoComplete="off" value={isi.nama_akaun || ""} petunjuk="Seperti yang dipaparkan oleh bank." onChange={e => ubah({ nama_akaun: e.target.value })} />
    <div>
      <div style={{ fontSize: 14, lineHeight: "20px", fontWeight: "700", marginBottom: 5 }}>QR</div>
      {isi.qr && <img src={isi.qr} alt="QR yang dipilih" style={{ display: "block", maxWidth: "100%", maxHeight: 220, margin: "0 auto 8px", borderRadius: 12, border: `1px solid ${C.border}` }} />}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <label style={{ flex: 1, minHeight: 50, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 16, border: `1.5px solid ${C.border}`, cursor: "pointer", fontSize: 16, fontWeight: "700", color: C.navyTxt }}>
          <Upload size={20} aria-hidden="true" />{sibuk === "qr" ? "Menyediakan…" : isi.qr ? "Tukar QR" : "Pilih gambar QR"}
          <input type="file" accept="image/*" aria-label="Gambar QR" className="sr-only" onChange={pilihQr} disabled={!!sibuk} />
        </label>
        {isi.qr && <Butang varian="hantu" penuh={false} onClick={() => ubah({ qr: "" })} style={{ color: C.danger, fontSize: 15 }}>Buang QR</Butang>}
      </div>
    </div>
    {ralat && <div role="alert" style={{ padding: 14, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>{ralat}</div>}
    <Butang disabled={!!sibuk} onClick={simpan}>{sibuk === "simpan" ? "Menyimpan…" : "Simpan"}</Butang>
    {asal && <Butang varian="hantu" ikon={Trash2} disabled={!!sibuk} onClick={padam} style={{ color: C.danger, fontSize: 15 }}>Padam maklumat bayaran</Butang>}
  </>
}

/** Maklumat bayaran seorang penceramah: lihat, salin nombor akaun, simpan QR, dan isi atau ubah. `penceramah` = { id, nama }.
 *  `tajuk` dan `nota` diberi apabila dibuka daripada satu kuliah (jumlah saguhati). Wang dipindahkan dalam aplikasi bank, bukan di sini. */
export default function BayaranPenceramah({ penceramah, tajuk = "Maklumat bayaran", nota, onTutup }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const [data, setData] = useState(), [ralat, setRalat] = useState(""), [cuba, setCuba] = useState(0) // undefined = memuat, null = belum ada
  const [mengubah, setMengubah] = useState(false), [kotor, setKotor] = useState(false), [besar, setBesar] = useState(false)
  useEffect(() => {
    let batal = false
    muatBayaran(penceramah.id).then(d => { if (!batal) { setRalat(""); setData(d) } }, e => { if (!batal) setRalat(e.message) })
    return () => { batal = true }
  }, [penceramah.id, cuba])

  // Selepas Simpan atau Ubah, mula dari atas semula
  const isi = useRef(null)
  useEffect(() => { if (isi.current) isi.current.parentElement.scrollTop = 0 }, [data, mengubah])

  async function tutup() {
    if (kotor && !(await sahkan({ tajuk: "Tutup tanpa simpan?", mesej: "Maklumat bayaran ini belum disimpan.", labelYa: "Tutup", bahaya: true }))) return
    onTutup()
  }
  async function salin() {
    try { await navigator.clipboard.writeText(data.no_akaun); notis("Nombor akaun disalin.", "ok") } catch { notis("Tidak dapat disalin. Tekan lama pada nombor itu untuk menyalinnya.") }
  }
  async function simpanQr() {
    const nama = `QR ${penceramah.nama}.jpg`, gambar = await (await fetch(data.qr)).blob(), fail = new File([gambar], nama, { type: gambar.type })
    // iPhone: gambar masuk ke galeri hanya melalui menu kongsi ("Save Image")
    if (iphone && navigator.canShare?.({ files: [fail] })) { try { await navigator.share({ files: [fail] }) } catch { /* menu ditutup */ } return }
    const url = URL.createObjectURL(gambar)
    muatTurun(url, nama)
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    notis("QR disimpan. Pilih gambar itu dalam aplikasi bank.", "ok")
  }
  const petak = { padding: 16, borderRadius: 18, background: C.bg, border: `1px solid ${C.border}`, display: "flex", flexDirection: "column", gap: 12 }

  return (
    <Helaian tajuk={tajuk} sub={penceramah.nama} onTutup={tutup}>
      <div ref={isi} style={{ display: "contents" }}>
      {nota && <p style={{ fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>{nota}</p>}
      {ralat ? <div role="alert" style={{ padding: 16, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>Maklumat bayaran tidak dapat dibuka. {ralat}<div style={{ marginTop: 10 }}><Butang varian="bahayaHalus" onClick={() => { setRalat(""); setCuba(n => n + 1) }}>Cuba lagi</Butang></div></div>
        : data === undefined ? <div role="status" aria-label="Memuatkan"><Ske tinggi={150} jejari={18} /></div>
        : !data || mengubah ? <Borang penceramah={penceramah} asal={data} onUbah={() => setKotor(true)} onSiap={(baru, dipadam) => { setKotor(false); setMengubah(false); if (dipadam) onTutup(); else setData(baru) }} />
        : <>
          {data.no_akaun && <section aria-label="Akaun bank" style={petak}>
            <div>
              <div style={{ fontSize: 16, lineHeight: 1.4, color: C.txtMuted }}>{data.bank}</div>
              <div style={{ fontSize: 23, fontWeight: "800", lineHeight: 1.35, fontVariantNumeric: "tabular-nums", userSelect: "all", overflowWrap: "anywhere" }}>{akaunBerkumpulan(data.no_akaun)}</div>
              <div style={{ fontSize: 16, fontWeight: "600", lineHeight: 1.4, overflowWrap: "anywhere" }}>{data.nama_akaun}</div>
            </div>
            <Butang ikon={Copy} onClick={salin}>Salin nombor</Butang>
          </section>}
          {data.qr && <section aria-label="QR" style={petak}>
            <button type="button" aria-label="Besarkan QR" onClick={() => setBesar(true)} style={{ border: "none", padding: 8, borderRadius: 12, background: "#fff", cursor: "pointer" }}><img src={data.qr} alt={`QR ${penceramah.nama}`} style={{ display: "block", maxWidth: "100%", maxHeight: 260, margin: "0 auto" }} /></button>
            {!data.no_akaun && data.nama_akaun && <div style={{ fontSize: 16, fontWeight: "600", textAlign: "center" }}>{data.nama_akaun}</div>}
            <Butang ikon={iphone ? QrCode : Download} varian={data.no_akaun ? "sekunder" : "utama"} onClick={simpanQr} style={data.no_akaun ? { background: C.card, color: C.navyTxt } : undefined}>Simpan QR</Butang>
          </section>}
          <p style={{ fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Pastikan nama dalam aplikasi bank sama sebelum menghantar wang.</p>
          <Butang varian="hantu" ikon={Pencil} onClick={() => setMengubah(true)} style={{ color: C.navyTxt }}>Ubah maklumat</Butang>
          {besar && <QrBesar qr={data.qr} nama={penceramah.nama} onTutup={() => setBesar(false)} />}
        </>}
      </div>
    </Helaian>
  )
}

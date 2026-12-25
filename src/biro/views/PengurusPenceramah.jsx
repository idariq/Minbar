import { useState } from "react"
import { Plus, Search, Trash2, Upload, X } from "lucide-react"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { Baris, BarisPilih, Tanda } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { PENCERAMAH_SEDIA_ADA } from "../konstanta.js"
import { kitabTeks, pilihanRujukan } from "../program.js"

const senaraiKitabItem = item => (Array.isArray(item.kitab) ? item.kitab : [item.kitab || ""])
const draf = p => ({ id: p.id, nama: p.nama, gambar_url: p.gambar_url || "", no_tel: p.no_tel || "", pengisian_list: p.pengisian_list?.length ? [...p.pengisian_list] : [{ pengisian: "", kitab: "" }] })

function Muka({ p, saiz = 46 }) {
  const { C } = useTheme()
  if (p.gambar_url) return <img src={p.gambar_url} alt="" style={{ width: saiz, height: saiz, objectFit: "cover", borderRadius: "50%", flexShrink: 0 }} />
  const huruf = (p.nama || "?").replace(/^((Ustazah|Ustaz|Dr\.?|Hj\.?|Hjh\.?|Prof\.?)\s+)+/i, "").charAt(0).toUpperCase()
  return <span aria-hidden="true" style={{ width: saiz, height: saiz, borderRadius: "50%", background: C.primaryLt, color: C.navyTxt, display: "grid", placeItems: "center", fontWeight: "700", fontSize: 17, flexShrink: 0 }}>{huruf}</span>
}

/** Borang seorang penceramah. Disimpan hanya bila "Simpan" ditekan. */
function BorangPenceramah({ addPgKitab, addPgList, editPenceramah: e, editPgKitab, editPgList, gambarUploadLoading, handleGambarUpload, kemasKiniPenceramah, padamPenceramah, removePgKitab, removePgList, sahkan, semPenceramah, senaraiKitab, senaraiPengisian, setEditPenceramah, togolPenceramah }) {
  const { C } = useTheme()
  const [asal] = useState(() => JSON.stringify(e))
  const [menyimpan, setMenyimpan] = useState(false)
  const rekod = semPenceramah.find(p => p.id === e.id)
  const ubah = patch => setEditPenceramah(p => ({ ...p, ...patch }))
  const buang = (label, klik) => <button type="button" aria-label={label} onClick={klik} style={{ width: 46, height: 50, marginRight: -10, border: "none", background: "none", color: C.danger, cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}><X size={22} aria-hidden="true" /></button>
  const halus = { color: C.navyTxt, fontSize: 15 }

  async function tutup() {
    if (JSON.stringify(e) !== asal && !(await sahkan({ tajuk: "Tutup tanpa simpan?", mesej: "Perubahan pada penceramah ini belum disimpan.", labelYa: "Tutup", bahaya: true }))) return false
    setEditPenceramah(null)
  }
  async function simpan() {
    setMenyimpan(true)
    try { await kemasKiniPenceramah(e.id, { nama: e.nama.trim(), pengisian_list: e.pengisian_list, gambar_url: e.gambar_url || null, no_tel: e.no_tel || null }) } finally { setMenyimpan(false) }
  }
  async function padam() {
    if (await sahkan({ tajuk: "Padam penceramah?", mesej: `${e.nama} akan dibuang daripada senarai.`, labelYa: "Padam", bahaya: true })) padamPenceramah(e.id)
  }

  return (
    <Helaian tajuk={rekod?.nama || "Penceramah"} onTutup={tutup}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Muka p={e} saiz={72} />
        <div style={{ flex: 1 }}>
          <label style={{ minHeight: 48, display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 16, fontWeight: "700", color: C.navyTxt }}>
            <Upload size={20} aria-hidden="true" />{gambarUploadLoading === e.id ? "Memuat naik…" : e.gambar_url ? "Tukar gambar" : "Muat naik gambar"}
            <input type="file" accept="image/*" className="sr-only" onChange={ev => handleGambarUpload(ev, e.id)} disabled={!!gambarUploadLoading} />
          </label>
          {e.gambar_url && <button type="button" onClick={() => ubah({ gambar_url: "" })} style={{ display: "block", minHeight: 44, padding: 0, border: "none", background: "none", color: C.danger, fontSize: 15, fontWeight: "600", fontFamily: "inherit", cursor: "pointer" }}>Buang gambar</button>}
        </div>
      </div>
      <Medan label="Nama" jarak={0} value={e.nama} onChange={ev => ubah({ nama: ev.target.value })} />
      <Medan label="Nombor telefon" jarak={0} type="tel" inputMode="tel" value={e.no_tel} placeholder="cth: 0123456789" onChange={ev => ubah({ no_tel: ev.target.value })} />

      {e.pengisian_list.map((item, idx) => (
        <div key={idx} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <Baris label={e.pengisian_list.length > 1 ? `Pengisian ${idx + 1}` : "Pengisian"}>
            <div style={{ display: "flex" }}>
              <div style={{ flex: 1, minWidth: 0 }}><Lungsur cari label={`Pengisian ${idx + 1}`} tajuk="Pilih pengisian" nilai={item.pengisian} onUbah={v => editPgList(idx, "pengisian", v)} kosong="Pilih pengisian" pilihan={pilihanRujukan(senaraiPengisian, item.pengisian)} /></div>
              {buang("Buang pengisian", () => removePgList(idx))}
            </div>
          </Baris>
          <Baris label="Kitab">
            {senaraiKitabItem(item).map((k, kIdx, arr) => (
              <div key={kIdx} style={{ display: "flex", marginBottom: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}><Lungsur cari label="Kitab" tajuk="Pilih kitab" nilai={k} onUbah={v => editPgKitab(idx, kIdx, v)} kosong="Pilih kitab" pilihan={pilihanRujukan(senaraiKitab, k)} /></div>
                {arr.length > 1 && buang("Buang kitab", () => removePgKitab(idx, kIdx))}
              </div>
            ))}
            <Butang varian="hantu" ikon={Plus} penuh={false} onClick={() => addPgKitab(idx)} style={{ ...halus, padding: 0 }}>Kitab lain</Butang>
          </Baris>
        </div>
      ))}
      <Butang varian="sekunder" ikon={Plus} onClick={addPgList} style={halus}>Tambah pengisian</Butang>
      <Tanda label="Aktif (boleh dipilih dalam jadual)" nilai={rekod?.aktif} onUbah={() => togolPenceramah(e.id, rekod?.aktif)} />
      <Butang disabled={menyimpan || !e.nama?.trim()} onClick={simpan}>{menyimpan ? "Menyimpan…" : "Simpan"}</Butang>
      <Butang varian="hantu" ikon={Trash2} onClick={padam} style={{ color: C.danger, fontSize: 15 }}>Padam penceramah</Butang>
    </Helaian>
  )
}

/** Senarai penceramah: cari, tambah, dan buka borang. Dikongsi skrin Rujukan dan helaian dalam Jadual. */
export default function PengurusPenceramah(p) {
  const { C } = useTheme()
  const { editPenceramah, muatPenceramahSediaAda, penceramahBaru, semPenceramah, setEditPenceramah, setPenceramahBaru, tambahPenceramah } = p
  const [cari, setCari] = useState("")
  const [tambah, setTambah] = useState(false)
  const kata = cari.trim().toLowerCase()
  const tapis = semPenceramah.filter(x => !kata || x.nama.toLowerCase().includes(kata))
  const aktif = tapis.filter(x => x.aktif), tidakAktif = tapis.filter(x => !x.aktif)

  async function hantar(ev) {
    ev.preventDefault()
    const baru = await tambahPenceramah()
    if (baru) { setTambah(false); setEditPenceramah(draf(baru)) }
  }
  const baris = x => {
    const pg = (x.pengisian_list || []).filter(i => i.pengisian || kitabTeks(i)).map(i => [i.pengisian, kitabTeks(i)].filter(Boolean).join(" – "))
    return <BarisPilih key={x.id} kiri={<Muka p={x} />} tajuk={x.nama} sub={pg.length ? `${pg[0]}${pg.length > 1 ? `, dan ${pg.length - 1} lagi` : ""}` : "Belum ada pengisian"} onClick={() => setEditPenceramah(draf(x))} />
  }

  return (
    <div>
      {semPenceramah.length === 0 && <Butang onClick={muatPenceramahSediaAda} style={{ marginBottom: 12 }}>Muat senarai sedia ada ({PENCERAMAH_SEDIA_ADA.length} orang)</Butang>}
      {semPenceramah.length > 0 && (
        <div style={{ position: "relative" }}>
          <Search size={20} color={C.txtMuted} aria-hidden="true" style={{ position: "absolute", left: 14, top: 15, pointerEvents: "none" }} />
          <Medan aria-label="Cari penceramah" placeholder="Cari penceramah" jarak={10} value={cari} onChange={ev => setCari(ev.target.value)} style={{ paddingLeft: 44, background: C.card }} />
        </div>
      )}
      {tambah ? (
        <form onSubmit={hantar} style={{ marginBottom: 14 }}>
          <Medan label="Nama penceramah baharu" autoFocus jarak={10} value={penceramahBaru} onChange={ev => setPenceramahBaru(ev.target.value)} />
          <div style={{ display: "flex", gap: 10 }}>
            <Butang varian="sekunder" onClick={() => { setTambah(false); setPenceramahBaru("") }}>Batal</Butang>
            <Butang type="submit" disabled={!penceramahBaru.trim()}>Tambah</Butang>
          </div>
        </form>
      ) : <Butang varian="sekunder" ikon={Plus} onClick={() => setTambah(true)} style={{ background: C.card, color: C.navyTxt, marginBottom: 14 }}>Tambah penceramah</Butang>}
      {aktif.length > 0 && <Kumpulan>{aktif.map(baris)}</Kumpulan>}
      {tidakAktif.length > 0 && <h2 style={{ fontSize: 17, fontWeight: "700", color: C.txt, margin: "24px 0 8px" }}>Tidak aktif</h2>}
      {tidakAktif.length > 0 && <Kumpulan>{tidakAktif.map(baris)}</Kumpulan>}
      {kata && !tapis.length && <p style={{ fontSize: 16, color: C.txtMuted, padding: "14px 0" }}>Tiada penceramah bernama “{cari.trim()}”.</p>}
      {editPenceramah && <BorangPenceramah key={editPenceramah.id} {...p} />}
    </div>
  )
}

import { useState } from "react"
import { BookOpen, Trash2, Users } from "lucide-react"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Medan from "../../components/ui/Medan.jsx"
import TabBaris from "../../components/ui/TabBaris.jsx"
import PengurusPenceramah from "./PengurusPenceramah.jsx"

/** Penceramah dan kitab: senarai rujukan yang dipilih semasa mengisi jadual dan templat. */
export default function RujukanView(p) {
  const { C } = useTheme()
  const { inputSenarai, kemasSenarai, onKembali, padamSenarai, sahkan, senaraiKitab, senaraiPengisian, setInputSenarai, setTabRujukan, tabRujukan, tambahSenarai } = p
  const [edit, setEdit] = useState(null) // { id, jenis, asal, nilai }

  async function padam() {
    if (await sahkan({ tajuk: "Padam daripada senarai?", mesej: edit.asal, labelYa: "Padam", bahaya: true }) && await padamSenarai(edit.id, edit.jenis)) setEdit(null)
  }
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Penceramah dan kitab" onKembali={onKembali} />
      <TabBaris label="Rujukan" aktif={tabRujukan} onTukar={setTabRujukan} tab={[{ kunci: "penceramah", ikon: <Users size={18} aria-hidden="true" />, label: "Penceramah" }, { kunci: "pengisian", ikon: <BookOpen size={18} aria-hidden="true" />, label: "Kitab" }]} />
      <div key={tabRujukan} style={{ flex: 1, overflowY: "auto", padding: "10px 20px 32px" }}>
        {tabRujukan === "penceramah" ? <PengurusPenceramah {...p} /> : [["pengisian", "Pengisian", senaraiPengisian, "cth: Tasauf"], ["kitab", "Kitab", senaraiKitab, "cth: Riyadh As-Solihin"]].map(([jenis, label, senarai, contoh]) => (
          <section key={jenis} style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 19, fontWeight: "800", lineHeight: 1.35, color: C.txt, marginBottom: 8 }}>{label} ({senarai.length})</h2>
            <form onSubmit={e => { e.preventDefault(); tambahSenarai(jenis) }} style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}><Medan aria-label={`${label} baharu`} placeholder={contoh} value={inputSenarai[jenis]} onChange={e => setInputSenarai(x => ({ ...x, [jenis]: e.target.value }))} style={{ background: C.card }} /></div>
              <Butang type="submit" penuh={false} disabled={!inputSenarai[jenis].trim()} style={{ borderRadius: 14, height: 50 }}>Tambah</Butang>
            </form>
            {senarai.length > 0 && <Kumpulan style={{ marginTop: 12 }}>{senarai.map(x => <BarisPilih key={x.id} tajuk={x.nilai} onClick={() => setEdit({ id: x.id, jenis, asal: x.nilai, nilai: x.nilai })} />)}</Kumpulan>}
          </section>
        ))}
      </div>
      {edit && (
        <Helaian tajuk={edit.jenis === "kitab" ? "Ubah kitab" : "Ubah pengisian"} onTutup={() => setEdit(null)}>
          <form onSubmit={async e => { e.preventDefault(); if (await kemasSenarai(edit.id, edit.jenis, edit.nilai)) setEdit(null) }}>
            <Medan label="Nama" jarak={16} value={edit.nilai} onChange={e => setEdit(x => ({ ...x, nilai: e.target.value }))} />
            <Butang type="submit" disabled={!edit.nilai.trim()}>Simpan</Butang>
          </form>
          <Butang varian="hantu" ikon={Trash2} onClick={padam} style={{ color: C.danger, fontSize: 15 }}>Padam</Butang>
        </Helaian>
      )}
    </div>
  )
}

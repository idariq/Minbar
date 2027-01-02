import { useState } from "react"
import { BookOpen, CalendarDays, Trash2, Users } from "lucide-react"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import { Baris, BarisPilih } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Medan from "../../components/ui/Medan.jsx"
import TabBaris from "../../components/ui/TabBaris.jsx"
import { PROGRAM_OPTS } from "../konstanta.js"
import { berulang } from "../program.js"
import { KENDALI, labelKendali } from "../programPegawai.js"
import PengurusPenceramah from "./PengurusPenceramah.jsx"

const BAHAGIAN = {
  pengisian: [["pengisian", "Pengisian", "cth: Tasauf"], ["kitab", "Kitab", "cth: Riyadh As-Solihin"]],
  program: [["program", "Program tambahan", "cth: Budaya Al-Quran"]],
}

/** Penceramah, kitab dan program: senarai rujukan yang dipilih semasa mengisi jadual dan templat. */
export default function RujukanView(p) {
  const { C } = useTheme()
  const { buangBerulang, inputSenarai, kemasSenarai, onKembali, padamSenarai, sahkan, senaraiRujukan, setInputSenarai, setTabRujukan, tabRujukan, tambahSenarai } = p
  const [edit, setEdit] = useState(null) // { id, jenis, asal, nilai }

  async function kemaskan(jenis, lebih) {
    const nama = [...new Set(lebih.map(x => x.nilai))]
    if (await sahkan({ tajuk: "Buang yang berulang?", mesej: `${nama.join(", ")} ${nama.length > 1 ? "masing-masing " : ""}akan tinggal satu sahaja. Jadual dan penceramah tidak berubah.`, labelYa: `Buang ${lebih.length}`, bahaya: true })) await buangBerulang(jenis)
  }
  async function padam() {
    if (await sahkan({ tajuk: "Padam daripada senarai?", mesej: edit.jenis === "program" ? `${edit.asal}. Kuliah dan templat yang sudah menggunakannya tidak berubah.` : edit.asal, labelYa: "Padam", bahaya: true }) && await padamSenarai(edit.id, edit.jenis)) setEdit(null)
  }
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Penceramah dan kitab" onKembali={onKembali} />
      <TabBaris label="Rujukan" aktif={tabRujukan} onTukar={setTabRujukan} tab={[{ kunci: "penceramah", ikon: <Users size={18} aria-hidden="true" />, label: "Penceramah" }, { kunci: "pengisian", ikon: <BookOpen size={18} aria-hidden="true" />, label: "Kitab" }, { kunci: "program", ikon: <CalendarDays size={18} aria-hidden="true" />, label: "Program" }]} />
      <div key={tabRujukan} style={{ flex: 1, overflowY: "auto", padding: "10px 20px 32px" }}>
        {tabRujukan === "penceramah" ? <PengurusPenceramah {...p} /> : BAHAGIAN[tabRujukan].map(([jenis, label, contoh]) => { const senarai = senaraiRujukan[jenis], lebih = berulang(senarai); return (
          <section key={jenis} style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 19, fontWeight: "800", lineHeight: 1.35, color: C.txt, marginBottom: 8 }}>{label} ({senarai.length})</h2>
            <form onSubmit={e => { e.preventDefault(); tambahSenarai(jenis) }} style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}><Medan aria-label={`${label} baharu`} placeholder={contoh} value={inputSenarai[jenis]} onChange={e => setInputSenarai(x => ({ ...x, [jenis]: e.target.value }))} style={{ background: C.card }} /></div>
              <Butang type="submit" penuh={false} disabled={!inputSenarai[jenis].trim()} style={{ borderRadius: 14, height: 50 }}>Tambah</Butang>
            </form>
            {lebih.length > 0 && <div style={{ marginTop: 12 }}><Butang varian="sekunder" ikon={Trash2} onClick={() => kemaskan(jenis, lebih)}>Buang {lebih.length} yang berulang</Butang></div>}
            {senarai.length > 0 && <Kumpulan style={{ marginTop: 12 }}>{senarai.map(x => <BarisPilih key={x.id} tajuk={x.nilai} sub={labelKendali(x.kendali)} onClick={() => setEdit({ id: x.id, jenis, asal: x.nilai, nilai: x.nilai, kendali: x.kendali || "" })} />)}</Kumpulan>}
          </section>
        ) })}
        {tabRujukan === "program" && (
          <section>
            <h2 style={{ fontSize: 19, fontWeight: "800", lineHeight: 1.35, color: C.txt }}>Sedia ada</h2>
            <p style={{ margin: "4px 0 12px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>Tidak boleh diubah, kerana poster dan saguhati bergantung pada namanya.</p>
            <Kumpulan>{PROGRAM_OPTS.map((n, i) => <div key={n} style={{ minHeight: 50, padding: "13px 0", borderTop: i ? `1px solid ${C.border}` : "none", fontSize: 16, fontWeight: "600", lineHeight: 1.4, color: C.txt }}>{n}{n === "Majlis Yasin dan Tahlil" && <span style={{ display: "block", fontSize: 14, fontWeight: "400", color: C.txtMuted }}>{labelKendali("imam")}</span>}</div>)}</Kumpulan>
          </section>
        )}
      </div>
      {edit && (
        <Helaian tajuk={`Ubah ${edit.jenis}`} onTutup={() => setEdit(null)}>
          <form onSubmit={async e => { e.preventDefault(); if (await kemasSenarai(edit.id, edit.jenis, edit.nilai, edit.kendali)) setEdit(null) }}>
            <Medan label="Nama" jarak={16} value={edit.nilai} onChange={e => setEdit(x => ({ ...x, nilai: e.target.value }))} />
            {edit.jenis === "program" && <div style={{ marginBottom: 16 }}>
              <Baris label="Siapa yang mengendalikan?" petunjuk={edit.kendali ? "Isi penceramah sebagai Pegawai Bertugas dalam templat atau jadual. Namanya dipaparkan sendiri daripada jadual imam dan bilal." : undefined}>
                <Lungsur bebas penuh label="Siapa yang mengendalikan?" tajuk="Siapa yang mengendalikan?" nilai={edit.kendali} onUbah={v => setEdit(x => ({ ...x, kendali: v }))} pilihan={KENDALI} style={{ minHeight: 52, borderRadius: 14, fontSize: 16 }} />
              </Baris>
            </div>}
            <Butang type="submit" disabled={!edit.nilai.trim()}>Simpan</Butang>
          </form>
          <Butang varian="hantu" ikon={Trash2} onClick={padam} style={{ color: C.danger, fontSize: 15 }}>Padam</Butang>
        </Helaian>
      )}
    </div>
  )
}

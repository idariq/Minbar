import { useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import BarisTindakan from "../../components/ui/BarisTindakan.jsx"
import { Baris, BarisPilih, Tanda } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { asarPerluSemak, kiraHari, ralatMusim } from "../musim.js"
import { getNamaProgram } from "../program.js"
import { cariPenceramahDalam } from "../slot.js"
import { hariDari } from "../tarikh.js"
import Muka from "./Muka.jsx"
import PratontonPoster from "./PratontonPoster.jsx"

/** Tetapan Ramadan dan raya: tarikh, kuliah yang diteruskan, dan penceramah Kuliah Asar setiap hari. */
export default function MusimView({ musim, belumSimpan, onUbah, onSimpan, onKembali, janaJadualAsar, penceramahList, pratontonPoster, setPratontonPoster, templatData }) {
  const { C } = useTheme()
  const [edit, setEdit] = useState(null) // indeks hari Kuliah Asar yang sedang diubah
  const [menyimpan, setMenyimpan] = useState(false)
  const [menjana, setMenjana] = useState(false)
  const ralat = ralatMusim(musim)
  const program = [...new Set([...templatData.flatMap(g => g.minggu.map(m => getNamaProgram({ waktu: g.waktu, jenisProgram: m.jenisProgram }))), ...musim.terus])].filter(n => n !== "Kuliah Asar")
  const perluSemak = asarPerluSemak(musim, penceramahList).length
  const nama = penceramahList.map(p => p.nama)
  const a = edit === null ? null : musim.asar[edit]
  const ubahAsar = patch => onUbah({ asar: musim.asar.map((x, i) => (i === edit ? { ...x, ...patch } : x)) })
  const h2 = { fontSize: 19, fontWeight: "800", lineHeight: 1.35, color: C.txt, margin: "26px 0 4px" }
  const nota = { margin: "0 0 12px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  const tarikh = (label, kunci) => <Medan label={label} jarak={12} type="date" value={musim[kunci]} petunjuk={hariDari(musim[kunci])} onChange={e => onUbah({ [kunci]: e.target.value })} style={{ background: C.card }} />

  async function simpan() {
    setMenyimpan(true)
    try { await onSimpan() } finally { setMenyimpan(false) }
  }
  async function jana() {
    setMenjana(true)
    try { await janaJadualAsar() } finally { setMenjana(false) }
  }
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Ramadan dan raya" sub={belumSimpan ? "Belum disimpan" : "Tersimpan"} onKembali={onKembali} />
      <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 32px" }}>
        <h2 style={{ ...h2, marginTop: 8 }}>Tarikh</h2>
        <p style={nota}>Tarikh permulaan ialah anggaran. Ubah mengikut pengumuman rasmi.</p>
        {tarikh("1 Ramadan", "mula")}
        {tarikh("Hari raya", "raya")}
        {tarikh("Kuliah bersambung", "sambung")}
        <div role="status" style={{ padding: "11px 14px", borderRadius: 14, fontSize: 15, fontWeight: "600", lineHeight: 1.45, background: ralat ? C.warningLt : C.rona.biru[0], color: ralat ? C.warningTxt : C.rona.biru[1] }}>
          {ralat || `Ramadan ${kiraHari(musim).puasa} hari, kemudian cuti ${kiraHari(musim).cuti} hari.`}
        </div>

        {!belumSimpan && <div style={{ marginTop: 14 }}><Butang disabled={menjana} onClick={jana}>{menjana ? "Sedang dijana…" : "Gambar jadual Kuliah Asar"}</Butang></div>}

        <h2 style={h2}>Diteruskan pada Ramadan</h2>
        <p style={nota}>Yang tidak ditanda akan ditangguhkan. Sarapan Kuliah Subuh menjadi RM 0.</p>
        <Kumpulan>
          {program.map(n => <div key={n} style={{ borderTop: `1px solid ${C.border}`, padding: "4px 0" }}><Tanda label={n} nilai={musim.terus.includes(n)} onUbah={v => onUbah({ terus: v ? [...musim.terus, n] : musim.terus.filter(x => x !== n) })} /></div>)}
        </Kumpulan>

        <h2 style={h2}>Kuliah Asar Ramadan</h2>
        <p style={nota}>{perluSemak ? `${perluSemak} hari perlu pilih penceramah.` : "Penceramah yang sama setiap minggu mengikut hari."}</p>
        <Kumpulan>
          {musim.asar.map((x, i) => <BarisPilih key={x.hari} kiri={<Muka nama={x.penceramah} url={cariPenceramahDalam(penceramahList, x.penceramah)?.gambar_url} saiz={44} />} tajuk={x.penceramah || "Belum ada penceramah"} sub={`${x.hari}, RM ${x.kadar || 0}`} onClick={() => setEdit(i)} />)}
        </Kumpulan>
        <div style={{ marginTop: 16 }}><Medan label="Masa Kuliah Asar" jarak={0} value={musim.masaAsar} placeholder="cth: 5.00 – 5.45 petang" petunjuk="Jika kosong, masa tidak dipaparkan." onChange={e => onUbah({ masaAsar: e.target.value })} style={{ background: C.card }} /></div>
      </div>
      {belumSimpan && <BarisTindakan onBatal={onKembali} batalLabel="Tutup" onSimpan={simpan} memuat={menyimpan || !!ralat} simpanLabel={menyimpan ? "Menyimpan…" : "Simpan"} />}
      <PratontonPoster poster={pratontonPoster} onTutup={() => setPratontonPoster(null)} />
      {a && (
        <Helaian atas="Kuliah Asar Ramadan" tajuk={a.hari} onTutup={() => setEdit(null)}>
          <Baris label="Penceramah">
            <Lungsur cari label="Penceramah" tajuk="Pilih penceramah" nilai={a.penceramah} onUbah={v => ubahAsar({ penceramah: v, idPenceramah: cariPenceramahDalam(penceramahList, v)?.id || "" })}
              pilihan={[{ nilai: "", label: "Belum dipilih" }, ...(a.penceramah && !nama.includes(a.penceramah) ? [a.penceramah] : []), ...nama]} />
          </Baris>
          <Medan label="Saguhati (RM)" jarak={0} type="number" inputMode="numeric" min={0} value={a.kadar} onFocus={e => e.target.select()} onChange={e => ubahAsar({ kadar: Number(e.target.value) || 0 })} />
          <Butang onClick={() => setEdit(null)}>Siap</Butang>
        </Helaian>
      )}
    </div>
  )
}

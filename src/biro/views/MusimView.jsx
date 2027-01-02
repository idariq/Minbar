import { useState } from "react"
import { Image, Send } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import BarisTindakan from "../../components/ui/BarisTindakan.jsx"
import { Baris, BarisPilih, Tanda } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Medan from "../../components/ui/Medan.jsx"
import TabBaris from "../../components/ui/TabBaris.jsx"
import { PENGAJIAN_AM } from "../konstanta.js"
import { asarPerluSemak, kiraHari, pengisianAsar, ralatMusim, tarikhQiam } from "../musim.js"
import { bilaQiam } from "../mesejQiam.js"
import { getNamaProgram, pilihanRujukan } from "../program.js"
import { cariPenceramahDalam } from "../slot.js"
import { hariDari, tarikhPenuh } from "../tarikh.js"
import Muka, { MukaKuliah } from "./Muka.jsx"
import PratontonPoster from "./PratontonPoster.jsx"

const TAB = [{ kunci: "asar", label: "Kuliah Asar" }, { kunci: "qiam", label: "Qiamullail" }, { kunci: "tetapan", label: "Tetapan" }]

/** Semua tentang Ramadan di satu tempat: Kuliah Asar (jadual, penceramah dan kadnya), Qiamullail (poster, imam dan kadnya), dan tetapan (tarikh, kuliah yang diteruskan).
 *  `baharu` = tarikh tahun ini belum disimpan, jadi bermula di Tetapan. `janaRamadan(jenis, m)` = lihat BiroPendidikan. */
export default function MusimView({ musim, belumSimpan, onUbah, onSimpan, onKembali, baharu, janaRamadan, penceramahList, pratontonPoster, senaraiKitab, senaraiPengisian, setPratontonPoster, templatData }) {
  const { C } = useTheme()
  const [tab, setTab] = useState(baharu ? "tetapan" : "asar")
  const [edit, setEdit] = useState(null) // indeks hari Kuliah Asar yang sedang diubah
  const [malam, setMalam] = useState(null) // indeks malam Qiamullail yang sedang diubah
  const [menyimpan, setMenyimpan] = useState(false)
  const [menjana, setMenjana] = useState(false)
  const ralat = ralatMusim(musim)
  const program = [...new Set([...templatData.flatMap(g => g.minggu.map(m => getNamaProgram({ waktu: g.waktu, jenisProgram: m.jenisProgram }))), ...musim.terus])].filter(n => n !== "Kuliah Asar")
  const perluSemak = asarPerluSemak(musim, penceramahList).length
  const nama = penceramahList.map(p => p.nama)
  const a = edit === null ? null : musim.asar[edit]
  const ubahAsar = patch => onUbah({ asar: musim.asar.map((x, i) => (i === edit ? { ...x, ...patch } : x)) })
  const { qiam } = musim, q = malam === null ? null : qiam.malam[malam], tanpaImam = qiam.malam.filter(x => !x.penceramah).length
  const ubahQiam = patch => onUbah({ qiam: { ...qiam, ...patch } }), ubahMalam = patch => ubahQiam({ malam: qiam.malam.map((x, i) => (i === malam ? { ...x, ...patch } : x)) })
  const h2 = { fontSize: 19, fontWeight: "800", lineHeight: 1.35, color: C.txt, margin: "26px 0 4px" }
  const nota = { margin: "0 0 12px", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  const tarikh = (label, kunci) => <Medan label={label} jarak={12} type="date" value={musim[kunci]} petunjuk={hariDari(musim[kunci])} onChange={e => onUbah({ [kunci]: e.target.value })} style={{ background: C.card }} />

  async function simpan() {
    setMenyimpan(true)
    try { await onSimpan() } finally { setMenyimpan(false) }
  }
  async function gambar(jenis, m) {
    setMenjana(true)
    try { await janaRamadan(jenis, m) } finally { setMenjana(false) }
  }
  const butangGambar = (jenis, label) => (ralat
    ? <div role="status" style={{ marginBottom: 14, padding: "11px 14px", borderRadius: 14, fontSize: 15, fontWeight: "600", lineHeight: 1.45, background: C.warningLt, color: C.warningTxt }}>Betulkan tarikh dalam Tetapan dahulu.</div>
    : <Butang ikon={Image} disabled={menjana} onClick={() => gambar(jenis)} style={{ marginBottom: 18 }}>{menjana ? "Sedang dijana…" : label}</Butang>)
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Ramadan" sub={belumSimpan ? "Belum disimpan" : "Tersimpan"} onKembali={onKembali} />
      <TabBaris label="Ramadan" aktif={tab} onTukar={setTab} tab={TAB} />
      <div key={tab} style={{ flex: 1, overflowY: "auto", padding: "8px 20px 32px" }}>
        {tab === "tetapan" && <>
        <h2 style={{ ...h2, marginTop: 8 }}>Tarikh</h2>
        <p style={nota}>Tarikh permulaan ialah anggaran. Ubah mengikut pengumuman rasmi.</p>
        {tarikh("1 Ramadan", "mula")}
        {tarikh("Hari raya", "raya")}
        {tarikh("Kuliah bersambung", "sambung")}
        <div role="status" style={{ padding: "11px 14px", borderRadius: 14, fontSize: 15, fontWeight: "600", lineHeight: 1.45, background: ralat ? C.warningLt : C.rona.biru[0], color: ralat ? C.warningTxt : C.rona.biru[1] }}>
          {ralat || `Ramadan ${kiraHari(musim).puasa} hari, kemudian cuti ${kiraHari(musim).cuti} hari.`}
        </div>

        <h2 style={h2}>Diteruskan pada Ramadan</h2>
        <p style={nota}>Yang tidak ditanda akan ditangguhkan. Sarapan Kuliah Subuh menjadi RM 0.</p>
        <Kumpulan>
          {program.map(n => <div key={n} style={{ borderTop: `1px solid ${C.border}`, padding: "4px 0" }}><Tanda label={n} nilai={musim.terus.includes(n)} onUbah={v => onUbah({ terus: v ? [...musim.terus, n] : musim.terus.filter(x => x !== n) })} /></div>)}
        </Kumpulan>

        </>}
        {tab === "asar" && <>
        {butangGambar("asar", "Jadual Kuliah Asar")}
        <h2 style={{ ...h2, marginTop: 0 }}>Penceramah</h2>
        <p style={nota}>{perluSemak ? `${perluSemak} hari perlu pilih penceramah.` : "Tekan nama untuk menghantar kad atau mengubahnya."}</p>
        <Kumpulan>
          {musim.asar.map((x, i) => <BarisPilih key={x.hari} kiri={<MukaKuliah slot={{ ...x, waktu: "Asar" }} url={cariPenceramahDalam(penceramahList, x.penceramah)?.gambar_url} saiz={44} />} tajuk={x.penceramah || "Belum ada penceramah"} sub={<>{x.hari}, RM {x.kadar || 0}<span style={{ display: "block" }}>{pengisianAsar(x) || PENGAJIAN_AM}</span></>} onClick={() => setEdit(i)} />)}
        </Kumpulan>
        <div style={{ marginTop: 16 }}><Medan label="Masa Kuliah Asar" jarak={0} value={musim.masaAsar} placeholder="cth: 5.00 – 5.45 petang" petunjuk="Jika kosong, masa tidak dipaparkan." onChange={e => onUbah({ masaAsar: e.target.value })} style={{ background: C.card }} /></div>

        </>}
        {tab === "qiam" && <>
        {butangGambar("semua", "Poster semua malam")}
        <h2 style={{ ...h2, marginTop: 0 }}>Imam</h2>
        <p style={nota}>{tanpaImam ? `${tanpaImam} malam belum ada imam. Isi nama selepas imam bersetuju.` : "Malam ganjil 10 malam terakhir. Tekan nama untuk menghantar kad atau mengubahnya."}</p>
        <Kumpulan>
          {qiam.malam.map((x, i) => { const iso = tarikhQiam(musim.mula, x.malam); return <BarisPilih key={x.malam} kiri={<Muka nama={x.penceramah} url={cariPenceramahDalam(penceramahList, x.penceramah)?.gambar_url} saiz={44} />} tajuk={x.penceramah || "Belum ada imam"} sub={<>Malam {x.malam}, RM {x.kadar || 0}{iso && <span style={{ display: "block" }}>{hariDari(iso)}, {tarikhPenuh(iso)}</span>}</>} onClick={() => setMalam(i)} /> })}
        </Kumpulan>
        <div style={{ marginTop: 16 }}>
          <Medan label="Masa Qiamullail" value={qiam.masa} placeholder="cth: 4.10 – 5.30 pagi" onChange={e => ubahQiam({ masa: e.target.value })} style={{ background: C.card }} />
          <Medan label="Tentatif" textarea rows={4} jarak={0} value={qiam.tentatif} petunjuk="Dipaparkan dalam kad imam dan poster." onChange={e => ubahQiam({ tentatif: e.target.value })} style={{ background: C.card }} />
        </div>
        </>}
      </div>
      {belumSimpan && <BarisTindakan onBatal={onKembali} batalLabel="Tutup" onSimpan={simpan} memuat={menyimpan || !!ralat} simpanLabel={menyimpan ? "Menyimpan…" : "Simpan"} />}
      <PratontonPoster poster={pratontonPoster} onTutup={() => setPratontonPoster(null)} />
      {a && (
        <Helaian atas="Kuliah Asar Ramadan" tajuk={a.hari} onTutup={() => setEdit(null)}>
          <Baris label="Penceramah">
            <Lungsur cari label="Penceramah" tajuk="Pilih penceramah" nilai={a.penceramah} onUbah={v => ubahAsar({ penceramah: v, idPenceramah: cariPenceramahDalam(penceramahList, v)?.id || "", ...(v !== a.penceramah && { pengisian: "", kitab: "" }) })}
              pilihan={[{ nilai: "", label: "Belum dipilih" }, ...(a.penceramah && !nama.includes(a.penceramah) ? [a.penceramah] : []), ...nama]} />
          </Baris>
          <Baris label="Pengisian">
            <Lungsur cari label="Pengisian" tajuk="Pilih pengisian" nilai={a.pengisian || PENGAJIAN_AM} onUbah={v => ubahAsar({ pengisian: v === PENGAJIAN_AM ? "" : v })}
              pilihan={[PENGAJIAN_AM, ...pilihanRujukan(senaraiPengisian, a.pengisian).filter(x => x.nilai && x.nilai !== PENGAJIAN_AM)]} />
          </Baris>
          <Baris label="Kitab (jika ada)">
            <Lungsur cari label="Kitab" tajuk="Pilih kitab" nilai={a.kitab || ""} onUbah={v => ubahAsar({ kitab: v })}
              pilihan={[{ nilai: "", label: "Tiada kitab" }, ...pilihanRujukan(senaraiKitab, a.kitab).filter(x => x.nilai)]} />
          </Baris>
          <Medan label="Saguhati (RM)" jarak={0} type="number" inputMode="numeric" min={0} value={a.kadar} onFocus={e => e.target.select()} onChange={e => ubahAsar({ kadar: Number(e.target.value) || 0 })} />
          <Butang onClick={() => setEdit(null)}>Siap</Butang>
          {a.penceramah && !ralat && <Butang varian="sekunder" ikon={Send} disabled={menjana} onClick={() => gambar("kadAsar", a)}>{menjana ? "Sedang dijana…" : "Kad penceramah"}</Butang>}
        </Helaian>
      )}
      {q && (
        <Helaian atas="Qiamullail" tajuk={`Malam ${q.malam} Ramadan`} sub={bilaQiam(tarikhQiam(musim.mula, q.malam))} onTutup={() => setMalam(null)}>
          <Baris label="Imam">
            <Lungsur bebas penuh label="Imam" tajuk="Pilih atau taip nama" kosong="Belum ada imam" nilai={q.penceramah} pilihan={nama}
              onUbah={v => ubahMalam({ penceramah: v.trim(), idPenceramah: cariPenceramahDalam(penceramahList, v.trim())?.id || "" })} />
          </Baris>
          <Medan label="Saguhati (RM)" jarak={0} type="number" inputMode="numeric" min={0} value={q.kadar} onFocus={e => e.target.select()} onChange={e => ubahMalam({ kadar: Number(e.target.value) || 0 })} />
          <Butang onClick={() => setMalam(null)}>Siap</Butang>
          {q.penceramah && !ralat && <>
            <Butang varian="sekunder" ikon={Send} disabled={menjana} onClick={() => gambar("imam", q)}>Kad imam</Butang>
            <Butang varian="sekunder" ikon={Image} disabled={menjana} onClick={() => gambar("malam", q)}>Poster malam {q.malam}</Butang>
          </>}
        </Helaian>
      )}
    </div>
  )
}

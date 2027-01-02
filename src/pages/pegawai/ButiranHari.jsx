import { useEffect, useState } from "react"
import { CalendarDays, Pencil, Undo2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { ayatLog, logHari, muatLog } from "../../biro/logPegawai.js"
import { asalDitukar, ceritaHari, namaPengganti } from "../../biro/pegawai.js"
import { masaSah } from "../../biro/serahan.js"
import { hariDari, tarikhPenuh } from "../../biro/tarikh.js"
import { sebutWaktu } from "../../biro/tidakDapat.js"
import { ayatWaktu } from "../../biro/tugasSaya.js"
import { timData } from "../../biro/timPegawai.js"
import { ayatUrusan } from "../../biro/urusGanti.js"
import { senaraiTukar } from "../../biro/tukarTugas.js"
import { useKini } from "../../hooks/useKini.js"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import { Ske } from "../../components/ui/Ske.jsx"
import PapanHari from "../portal/PapanHari.jsx"
import UbahTugas from "./UbahTugas.jsx"

/** Siapa merekodkan perubahan pada hari itu, dan bila (biro sahaja). */
function DirekodOleh({ bulan, tarikh, data, gaya }) {
  const { C } = useTheme()
  const [log, setLog] = useState(null), [ralat, setRalat] = useState("")
  useEffect(() => {
    let batal = false
    muatLog(bulan).then(x => { if (!batal) setLog(logHari(x, tarikh)) }).catch(e => { if (!batal) setRalat(e.message) })
    return () => { batal = true }
  }, [bulan, tarikh, data]) // `data` berubah = ada rekod baharu
  return (
    <section>
      <h3 style={gaya.tajuk}>Direkodkan oleh</h3>
      {ralat ? <p role="alert" style={gaya.kecil}>{ralat}</p> : !log ? <Ske tinggi={60} jejari={16} /> : !log.length ? <p style={gaya.kecil}>Tiada dalam log. Perubahan ini dibuat sebelum log diaktifkan.</p> : (
        <Kumpulan>{log.map(x => (
          <div key={x.id} style={{ padding: "11px 0", borderTop: `1px solid ${C.border}`, overflowWrap: "anywhere" }}>
            <div style={{ fontSize: 16, fontWeight: "700", lineHeight: 1.4 }}>{ayatLog(x).tajuk}</div>
            <div style={gaya.kecil}>{sebutWaktu(x.waktu)}</div>
            {x.jenis !== "tukar" && x.jenis !== "tukar_batal" && ayatLog(x).baris.slice(1).map(t => <div key={t} style={gaya.kecil}>{t}</div>)}
            <div style={gaya.kecil}>{masaSah(x.pada, tarikhPenuh)}</div>
          </div>
        ))}</Kumpulan>
      )}
    </section>
  )
}

/** Penggantian dan tukar tugas yang melibatkan hari itu. */
function useCerita(data, tarikh) {
  const kini = useKini()
  return { cerita: data.dikunci ? ceritaHari(data, tarikh, kini) : [], tukar: senaraiTukar(data).flatMap(t => t.bahagian.map((x, i) => ({ id: t.id + i, t, x, lain: t.bahagian[1 - i] })).filter(y => y.x.tarikh === tarikh)) }
}
const useGaya = () => { const { C } = useTheme(); return { tajuk: { margin: "0 0 8px", fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt }, kecil: { margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txtMuted } } }

/** Kisah setiap penggantian dan tukar tugas pada hari itu. `nama` = pembaca di pautan peribadi; tukarannya sendiri tidak diulang di sini (SenaraiTukar memaparkannya dengan butang Batal). */
export function CeritaHari({ tarikh, data, nama }) {
  const { C } = useTheme(), gaya = useGaya(), tim = timData(data), { cerita, tukar: semua } = useCerita(data, tarikh), tukar = semua.filter(y => !nama || (y.t.a !== nama && y.t.b !== nama))
  const sebut = n => (n === nama ? "anda" : namaPengganti(n, tim)), besar = t => t[0].toUpperCase() + t.slice(1)
  return <>
      {cerita.length > 0 && <section>
        <h3 style={gaya.tajuk}>Penggantian</h3>
        <Kumpulan>{cerita.map(k => (
          <div key={k.id} style={{ padding: "11px 0", borderTop: `1px solid ${C.border}`, fontSize: 16, lineHeight: 1.45, overflowWrap: "anywhere" }}>
            <div style={gaya.kecil}>{sebutWaktu(k.waktu)}, {k.p}</div>
            <div style={{ fontWeight: "700" }}>{besar(sebut(k.pengganti))} {k.belum && "akan "}menggantikan {sebut(k.asal)}</div>
            {k.patut && <div>{k.patut}</div>}
            {k.urusan.filter(x => !k.belum || x.urusan).sort((x, y) => !!x.janji - !!y.janji).map(x => ayatUrusan(x, nama)).filter(Boolean).map(t => <div key={t} style={gaya.kecil}>{t}.</div>)}
          </div>
        ))}</Kumpulan>
      </section>}
      {tukar.length > 0 && <section>
        <h3 style={gaya.tajuk}>Tukar tugas</h3>
        <Kumpulan>{tukar.map(({ id, t, x, lain }) => (
          <div key={id} style={{ padding: "11px 0", borderTop: `1px solid ${C.border}`, fontSize: 16, lineHeight: 1.45, overflowWrap: "anywhere" }}>
            <div style={gaya.kecil}>{ayatWaktu(x.waktu)}, {t.peranan}</div>
            <div style={{ fontWeight: "700" }}>Asalnya {sebut(x.asal)}, ditukar kepada {sebut(x.kini)}</div>
            <div>Sebagai tukaran, {sebut(x.asal)} mengambil tugas {sebut(x.kini)} pada {lain.hari}, {tarikhPenuh(lain.tarikh)}{lain.waktu.length < 5 && `: ${sebutWaktu(lain.waktu)}`}.</div>
            <div style={gaya.kecil}>Ditukar oleh {t.oleh === nama ? "anda" : t.oleh}, {masaSah(t.pada, tarikhPenuh)}</div>
          </div>
        ))}</Kumpulan>
      </section>}
  </>
}

/** Butiran satu hari apabila papan ditekan: lima waktu, kisah setiap penggantian, dan tukar tugas yang melibatkan hari itu.
 *  Biro sahaja, jadual dikunci: `ubah` = { simpan, undur, sibuk, muatSemula(tarikh) }; papar juga siapa yang
 *  merekodkannya, dan nama boleh ditekan untuk membuka ruang kerjanya (UbahTugas). Biro, belum dikunci: `onKeMinggu(tarikh)` = ke minggu itu untuk diisi. */
export default function ButiranHari({ tarikh, data, ubah, onKeMinggu, onTutup }) {
  const [pilih, setPilih] = useState(null) // { tarikh, peranan?, id? } yang sedang diubah
  const kini = useKini(), gaya = useGaya(), { cerita, tukar } = useCerita(data, tarikh)
  async function simpan(x) {
    const status = await ubah.simpan(x)
    if (status === "ok") setPilih(null)
    return status
  }
  return (<>
    <Helaian tajuk={`${hariDari(tarikh)}, ${tarikhPenuh(tarikh)}`} sub={tarikh === kini.iso ? "Hari ini" : undefined} onTutup={onTutup}>
      {ubah && <p style={{ ...gaya.kecil, margin: "-6px 0 -6px" }}>Tekan nama untuk ubah satu waktu.</p>}
      <PapanHari tarikh={tarikh} data={data} onPilih={ubah && ((s, peranan) => setPilih({ tarikh, peranan, id: s.id }))} asalnya={asalDitukar(data)} />
      {ubah && <div style={{ display: "flex", gap: 10 }}>
        <Butang varian="sekunder" ikon={CalendarDays} onClick={() => setPilih({ tarikh })} style={{ flex: "1 0 auto", width: "auto", whiteSpace: "nowrap" }}>Sehari penuh</Butang>
        {ubah.undur && <Butang varian="sekunder" ikon={Undo2} aria-label="Undur perubahan tadi" disabled={ubah.sibuk} onClick={ubah.undur}>Undur</Butang>}
      </div>}
      <CeritaHari tarikh={tarikh} data={data} />
      {data.dikunci && !cerita.length && !tukar.length && <p style={gaya.kecil}>Mengikut jadual asal. Tiada penggantian atau tukar tugas.</p>}
      {ubah && (cerita.length > 0 || tukar.length > 0) && <DirekodOleh bulan={tarikh.slice(0, 7)} tarikh={tarikh} data={data} gaya={gaya} />}
      {onKeMinggu && <Butang varian="sekunder" ikon={Pencil} onClick={() => onKeMinggu(tarikh)}>Ubah minggu ini</Butang>}
    </Helaian>
    {ubah && pilih && <UbahTugas data={data} {...pilih} onSimpan={simpan} onTutup={muat => { setPilih(null); if (muat) ubah.muatSemula(tarikh) }} />}
  </>)
}

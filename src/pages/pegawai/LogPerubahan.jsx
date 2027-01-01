import { useEffect, useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { HAD_LOG, ayatLog, logIkutHari, muatLog, tandaDilihat } from "../../biro/logPegawai.js"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import { Ske } from "../../components/ui/Ske.jsx"

/** Siapa mengubah apa, dan bila (biro sahaja). `bulan` + `label` = jadual bulan itu; tanpa `bulan` = semua, dan yang belum dilihat ditanda "Baharu". */
export default function LogPerubahan({ bulan, label, onTutup }) {
  const { C } = useTheme()
  const [log, setLog] = useState(null), [ralat, setRalat] = useState(""), [lama, setLama] = useState(null)
  useEffect(() => {
    let batal = false
    muatLog(bulan).then(x => {
      if (batal) return
      if (!bulan && x.length) setLama(tandaDilihat(x[0].id))
      setLog(x)
    }).catch(e => { if (!batal) setRalat(e.message) })
    return () => { batal = true }
  }, [bulan])
  const kecil = { fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  return (
    <Helaian atas="Jadual imam dan bilal" tajuk="Log perubahan" sub={label} onTutup={onTutup}>
      {ralat ? <p role="alert" style={{ margin: 0, padding: "10px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>{ralat}</p>
        : !log ? <div aria-label="Memuat"><Ske tinggi={74} jejari={16} style={{ marginBottom: 12 }} /><Ske tinggi={74} jejari={16} /></div>
          : !log.length ? <p style={{ ...kecil, margin: 0, fontSize: 16 }}>Belum ada perubahan direkodkan. Log bermula dari hari ciri ini diaktifkan.</p>
            : logIkutHari(log, sekarangMalaysia().iso).map(h => (
              <section key={h.iso}>
                <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: "700", lineHeight: 1.4, color: C.txt }}>{h.label}</h3>
                <Kumpulan>{h.senarai.map(x => {
                  const { tajuk, baris } = ayatLog(x)
                  return (
                    <div key={x.id} style={{ padding: "11px 0", borderTop: `1px solid ${C.border}`, color: C.txt, overflowWrap: "anywhere" }}>
                      <div style={{ fontSize: 16, fontWeight: "700", lineHeight: 1.4 }}>{tajuk}</div>
                      {baris.map(t => <div key={t} style={{ fontSize: 15, lineHeight: 1.45 }}>{t}</div>)}
                      <div style={{ ...kecil, display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                        {x.jam}
                        {lama !== null && !x.biro && x.id > lama && <span style={{ fontSize: 14, fontWeight: "700", lineHeight: "20px", padding: "1px 9px", borderRadius: 11, background: C.rona.biru[0], color: C.rona.biru[1] }}>Baharu</span>}
                      </div>
                    </div>
                  )
                })}</Kumpulan>
              </section>
            ))}
      {log?.length === HAD_LOG && <p style={{ ...kecil, margin: 0 }}>{HAD_LOG} perubahan terbaharu dipaparkan.</p>}
    </Helaian>
  )
}

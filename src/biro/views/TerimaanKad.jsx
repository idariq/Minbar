import { useState } from "react"
import { Plus } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { formatTarikh } from "../tarikh.js"
import { cadanganTerimaan, kiraLejar, terimaanKosong } from "../lejar.js"

/** Kad "Terimaan bendahari" (mod lejar): senarai wang diterima + borang tambah/sunting + baki dibawa dari bulan lalu. */
export default function TerimaanKad({ data, bulan, lejar, kemas, inp, hariIni, sahkan }) {
  const { C } = useTheme()
  const [borang, setBorang] = useState(null) // { id, baru, tarikh, jumlah, nota }
  const terimaan = [...(data.terimaan || [])].sort((a, b) => (a.tarikh || "").localeCompare(b.tarikh || ""))

  const jumlahNum = borang ? Math.max(0, Math.round(Number(borang.jumlah) || 0)) : 0
  // Pratonton: simulasi lejar dengan terimaan ini untuk tahu berapa menjadi "ganti" dan berapa masuk baki
  const pratonton = (() => {
    if (!borang || jumlahNum <= 0) return null
    const lain = (data.terimaan || []).filter(t => t.id !== borang.id)
    const l = kiraLejar({ ...data, terimaan: [...lain, { id: borang.id, tarikh: borang.tarikh, jumlah: jumlahNum }] }, bulan)
    return l.perTerima[borang.id]
  })()
  const cadangan = borang ? cadanganTerimaan(data, bulan, borang.tarikh) : []

  function simpan() {
    if (!borang || jumlahNum <= 0 || !borang.tarikh) return
    const entri = { id: borang.id, tarikh: borang.tarikh, jumlah: jumlahNum, nota: borang.nota.trim() }
    kemas(d => {
      const arr = (d.terimaan || []).filter(t => t.id !== entri.id)
      arr.push(entri)
      arr.sort((a, b) => (a.tarikh || "").localeCompare(b.tarikh || ""))
      d.terimaan = arr
    })
    setBorang(null)
  }
  async function padam() {
    if (!borang || borang.baru) return
    if (!(await sahkan({ tajuk: "Padam terimaan ini?", mesej: `Terimaan RM ${jumlahNum} pada ${formatTarikh(borang.tarikh)} akan dibuang dan baki dikira semula.`, labelYa: "Padam", bahaya: true }))) return
    kemas(d => { d.terimaan = (d.terimaan || []).filter(t => t.id !== borang.id) })
    setBorang(null)
  }
  const mula = () => setBorang({ ...terimaanKosong(hariIni), baru: true, jumlah: "" })
  const sunting = t => setBorang({ id: t.id, baru: false, tarikh: t.tarikh, jumlah: String(t.jumlah), nota: t.nota || "" })
  const bukaan = Number(data.lejar?.bukaan) || 0

  return (
    <div style={{ background: C.card, border: `1.5px solid ${C.navyTxt}30`, borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontWeight: "700", color: C.navyTxt, fontSize: 13 }}>Terimaan bendahari</div>
        <div style={{ fontSize: 13, fontWeight: "800", color: C.navyTxt }}>RM {lejar.totalTerima}</div>
      </div>

      {terimaan.length === 0 && !borang && <div style={{ fontSize: 12, color: C.txtMuted, marginBottom: 8 }}>Belum ada wang diterima bulan ini. Tekan “Terima wang” bila bendahari beri peruntukan.</div>}
      {terimaan.map(t => {
        const r = lejar.perTerima[t.id]
        return (
          <button key={t.id} onClick={() => sunting(t)} aria-label={`Sunting terimaan ${formatTarikh(t.tarikh)}`} style={{ width: "100%", minHeight: 48, display: "flex", alignItems: "center", gap: 10, padding: "6px 8px", marginBottom: 6, borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
            <div style={{ minWidth: 44, fontSize: 12, fontWeight: "700", color: C.navyTxt }}>{formatTarikh(t.tarikh) || "—"}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: "700", color: C.txt }}>RM {t.jumlah}</div>
              {(r?.ganti > 0 || t.nota) && <div style={{ fontSize: 12, color: C.txtMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r?.ganti > 0 ? `RM ${r.ganti} ganti bayar dahulu` : ""}{r?.ganti > 0 && t.nota ? " · " : ""}{t.nota}</div>}
            </div>
            <span style={{ fontSize: 12, color: C.txtMuted }}>Sunting</span>
          </button>
        )
      })}

      {borang ? (
        <div style={{ border: `1.5px solid ${C.navyTxt}`, borderRadius: 10, padding: 10, background: C.primaryLt, marginTop: 4 }}>
          <div style={{ fontWeight: "700", fontSize: 13, color: C.navyTxt, marginBottom: 8 }}>{borang.baru ? "Terima wang daripada bendahari" : "Sunting terimaan"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <label style={{ fontSize: 12, color: C.txtMuted }}>Tarikh
              <input type="date" value={borang.tarikh} onChange={e => setBorang(b => ({ ...b, tarikh: e.target.value }))} style={{ ...inp, marginTop: 3 }} />
            </label>
            <label style={{ fontSize: 12, color: C.txtMuted }}>Jumlah diterima (RM)
              <input type="number" inputMode="numeric" min={0} value={borang.jumlah} autoFocus onChange={e => setBorang(b => ({ ...b, jumlah: e.target.value }))} onFocus={e => e.target.select()} placeholder="cth: 1150" style={{ ...inp, marginTop: 3 }} />
            </label>
          </div>
          {cadangan.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {cadangan.map(c => (
                <button key={c.isnin} onClick={() => setBorang(b => ({ ...b, jumlah: String(c.jumlah) }))} style={{ minHeight: 40, padding: "4px 10px", borderRadius: 20, border: `1.5px solid ${C.navyTxt}`, background: jumlahNum === c.jumlah ? C.navy : C.card, color: jumlahNum === c.jumlah ? "white" : C.navyTxt, fontSize: 12, fontWeight: "700", cursor: "pointer", fontFamily: "inherit" }}>
                  Guna RM {c.jumlah} · {c.label} ({formatTarikh(c.isnin)}–{formatTarikh(c.ahad)})
                </button>
              ))}
            </div>
          )}
          {pratonton && (
            <div style={{ marginTop: 8, fontSize: 12, color: C.navyTxt, background: C.card, borderRadius: 8, padding: "6px 10px" }}>
              {pratonton.ganti > 0 && <div><b>RM {pratonton.ganti}</b> ganti bayar dahulu (kembali kepada anda)</div>}
              <div><b>RM {pratonton.masuk}</b> masuk duit di tangan</div>
            </div>
          )}
          <input value={borang.nota} onChange={e => setBorang(b => ({ ...b, nota: e.target.value }))} placeholder="Nota (pilihan)" style={{ ...inp, marginTop: 8, fontSize: 12 }} />
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={simpan} disabled={jumlahNum <= 0 || !borang.tarikh} style={{ flex: 1, minHeight: 44, borderRadius: 8, border: "none", background: jumlahNum > 0 && borang.tarikh ? C.navy : C.border, color: "white", fontWeight: "700", fontSize: 13, cursor: jumlahNum > 0 ? "pointer" : "default", fontFamily: "inherit" }}>Simpan</button>
            <button onClick={() => setBorang(null)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, color: C.txt, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>Batal</button>
            {!borang.baru && <button onClick={padam} style={{ minHeight: 44, padding: "0 12px", borderRadius: 8, border: `1px solid ${C.danger}`, background: "transparent", color: C.danger, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>Padam</button>}
          </div>
        </div>
      ) : (
        <button onClick={mula} style={{ minHeight: 44, width: "100%", padding: "7px", borderRadius: 8, border: `1px dashed ${C.navyTxt}80`, background: "transparent", cursor: "pointer", fontSize: 13, fontWeight: "700", color: C.navyTxt, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, fontFamily: "inherit" }}><Plus size={14} /> Terima wang</button>
      )}

      <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 10, paddingTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
        <label htmlFor="bukaanLejar" style={{ flex: 1, fontSize: 12, color: C.txtMuted }}>{bukaan < 0 ? "Tuntutan dibawa dari bulan lalu (RM)" : "Baki dibawa dari bulan lalu (RM)"}<br /><span style={{ fontSize: 12 }}>Negatif = bulan lalu anda masih dihutang bendahari</span></label>
        <input id="bukaanLejar" type="number" inputMode="numeric" value={bukaan} onChange={e => kemas(d => { d.lejar = { ...(d.lejar || {}), bukaan: Math.round(Number(e.target.value) || 0), bukaanManual: true } })} onFocus={e => e.target.select()} style={{ ...inp, width: 90, textAlign: "right" }} />
      </div>
    </div>
  )
}

import { Fragment, useState } from "react"
import { CalendarDays, ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { gayaLabel, gayaMagnet, pudar } from "../../biro/magnet.js"
import { belumNampak, labelBelum, tugasBelumNampak } from "../../biro/paparanAwal.js"
import { PERANAN, WARNA_PAPAN, diganti, semuaSlot, warnaMagnet } from "../../biro/pegawai.js"
import { formatTarikh, hariDari } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"
import { ringkasTugas, tugasSebulan } from "../../biro/tugasSaya.js"
import Helaian from "../../components/ui/Helaian.jsx"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"
import NotaAwal from "./NotaAwal.jsx"

/** Papan sehari: lima waktu dengan imam dan bilalnya dalam warna magnet. Nama orang lain dipudarkan supaya tugas sendiri terus nampak.
 *  Bahagian yang belum siap tidak diberi lajur; notanya sudah menyebutnya (NotaAwal). Satu lajur kekal selebar biasa, di tengah. */
export default function PapanHari({ tarikh, nama, data }) {
  const tim = timData(data), belum = belumNampak(data), slot = semuaSlot(data).filter(s => s.tarikh === tarikh)
  const lajur = belum.length < PERANAN.length ? PERANAN.filter(([p]) => !belum.includes(p)) : PERANAN
  return (
    <div style={{ margin: "0 -8px", display: "grid", justifyContent: "center", gridTemplateColumns: lajur.length === 1 ? "82px minmax(0, 170px)" : "82px repeat(2, minmax(0, 1fr))", gap: 6, color: WARNA_PAPAN.tinta }}>
      {lajur.map(([p, l], i) => <span key={p} aria-hidden="true" style={{ ...gayaLabel("hari", 30), gridColumn: i + 2, fontSize: 16 }}>{l}</span>)}
      {slot.map(s => <Fragment key={s.id}>
        <span style={{ ...gayaLabel("waktu", 34), gridColumn: 1, alignSelf: "center", fontSize: 16 }}>{s.waktu}</span>
        {lajur.map(([p, l]) => {
          const n = s[p], asal = s[`${p}Asal`], ganti = !!n && diganti(s, p), saya = n === nama, warna = warnaMagnet(n, p, tim)
          return (
            <span key={p} style={{ ...gayaMagnet(saya ? warna : pudar(warna), ganti), minHeight: 52, padding: "4px 7px", display: "flex", flexDirection: "column", justifyContent: "center", fontSize: 17, lineHeight: 1.25, fontWeight: saya ? "800" : "500" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}><IkonPegawai nama={n} peranan={p} tim={tim} saiz={24} /><span style={{ minWidth: 0, overflowWrap: "anywhere" }}><span className="sr-only">{l} </span>{n || (data.awal ? labelBelum(data, p) : "Belum diisi")}</span></span>
              {ganti && <span style={{ fontSize: 15, fontWeight: "500", overflowWrap: "anywhere" }}>ganti {asal === nama ? "anda" : asal}</span>}
            </span>
          )
        })}
      </Fragment>)}
    </div>
  )
}

/** Papan sehari dalam tetingkap. `nota` = sertakan nota "belum dikunci" (jika skrin di belakangnya tidak memaparkannya). */
export function HelaianHari({ tarikh, nama, data, hariIni, nota, onTutup }) {
  const bertugas = tugasSebulan(data, nama).some(t => t.tarikh === tarikh && t.jenis !== "diganti") || tugasBelumNampak(data, nama).length > 0
  return (
    <Helaian tajuk={`${hariDari(tarikh)}, ${formatTarikh(tarikh)}`} sub={[hariIni && "Hari ini", !bertugas && "Anda tidak bertugas pada hari ini"].filter(Boolean).join(". ") || undefined} onTutup={onTutup}>
      {nota && <NotaAwal data={data} />}
      <PapanHari tarikh={tarikh} nama={nama} data={data} />
    </Helaian>
  )
}

/** Tugas seterusnya dalam satu baris, cth. "Seterusnya: Rabu, 6 Jan" · "Imam, 5 waktu"; ditekan → papan hari itu. `h` = satu hari daripada ikutHari. */
export function BarisSeterusnya({ h, nama, data, tajuk = "Seterusnya", style }) {
  const { C } = useTheme()
  const [buka, setBuka] = useState(false)
  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => setBuka(true)} style={{ boxSizing: "border-box", width: "calc(100% + 12px)", margin: "0 -6px", minHeight: 64, padding: "11px 10px 11px 14px", borderRadius: 18, display: "flex", alignItems: "center", gap: 10, fontFamily: "inherit", fontSize: 17, lineHeight: 1.35, textAlign: "left", cursor: "pointer", background: C.card, color: C.txt, border: `1px solid ${C.border}`, boxShadow: C.shadow, ...style }}>
      <CalendarDays size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <strong style={{ display: "block", fontWeight: "700" }}>{tajuk}: {h.hari}, {formatTarikh(h.tarikh)}</strong>
        {ringkasTugas(h.kumpulan).map(x => <span key={x} style={{ display: "block" }}>{x}</span>)}
        {data.awal && <span style={{ display: "block", fontSize: 16, color: C.txtMuted }}>Belum dikunci</span>}
      </span>
      <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
    </button>
    {buka && <HelaianHari tarikh={h.tarikh} nama={nama} data={data} nota onTutup={() => setBuka(false)} />}
  </>
}

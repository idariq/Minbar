import { Fragment, useState } from "react"
import { ArrowLeftRight, CalendarDays, ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { ronaPegawai } from "../../biro/magnet.js"
import { belumNampak, labelBelum, tugasBelumNampak } from "../../biro/paparanAwal.js"
import { PERANAN, diganti, semuaSlot } from "../../biro/pegawai.js"
import { tarikhPenuh, hariDari } from "../../biro/tarikh.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { ringkasTugas, tugasSebulan } from "../../biro/tugasSaya.js"
import { hariBoleh } from "../../biro/tukarTugas.js"
import { PESAN_LIHAT } from "../../pasang.js"
import { useUi } from "../../context/UiContext.jsx"
import { useKini } from "../../hooks/useKini.js"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { LencanaWaktu } from "../../components/ui/Kumpulan.jsx"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"
import SenaraiTukar from "../pegawai/SenaraiTukar.jsx"
import TukarTugas from "../pegawai/TukarTugas.jsx"
import NotaAwal from "./NotaAwal.jsx"

/** Jadual sehari: lima waktu dengan imam dan bilalnya. Setiap orang dengan warnanya; tugas sendiri tebal dan bergaris.
 *  Bahagian yang belum siap tidak diberi lajur; notanya sudah menyebutnya (NotaAwal). Satu lajur kekal selebar biasa, di tengah.
 *  `bar` = tarikh merentangi atas papan ("hariIni" biru gelap, "lain" kelabu) supaya papan hari lain tidak disangka hari ini; tidak perlu dalam tetingkap yang bertajuk tarikh. */
export default function PapanHari({ tarikh, nama, data, bar }) {
  const { C } = useTheme()
  const tim = timData(data), belum = belumNampak(data), slot = semuaSlot(data).filter(s => s.tarikh === tarikh)
  const lajur = belum.length < PERANAN.length ? PERANAN.filter(([p]) => !belum.includes(p)) : PERANAN
  return (
    <div style={{ margin: "0 -8px", display: "grid", alignItems: "center", justifyContent: "center", gridTemplateColumns: lajur.length === 1 ? "80px minmax(0, 170px)" : "80px repeat(2, minmax(0, 1fr))", gap: 6, color: C.txt }}>
      {bar && <span style={{ gridColumn: "1 / -1", padding: "7px 12px", borderRadius: 12, background: bar === "hariIni" ? C.navy : C.bg, color: bar === "hariIni" ? "white" : C.txt, textAlign: "center", fontSize: 18, lineHeight: "24px", fontWeight: "800" }}>{hariDari(tarikh)}, {tarikhPenuh(tarikh)}</span>}
      {lajur.map(([p, l], i) => <span key={p} aria-hidden="true" style={{ gridColumn: i + 2, padding: "2px 7px 0", fontSize: 16, fontWeight: "600", color: C.txtMuted }}>{l}</span>)}
      {slot.map((s, i) => <Fragment key={s.id}>
        {i > 0 && <span aria-hidden="true" style={{ gridColumn: "1 / -1", height: 1, background: C.border }} />}
        <span style={{ gridColumn: 1, display: "flex" }}><LencanaWaktu besar neutral waktu={s.waktu} /></span>
        {lajur.map(([p, l]) => {
          const n = s[p], asal = s[`${p}Asal`], ganti = !!n && diganti(s, p), saya = n === nama
          return (
            <span key={p} style={{ minHeight: 46, padding: "4px 6px", borderRadius: 12, display: "flex", flexDirection: "column", justifyContent: "center", fontSize: 17, lineHeight: 1.25, ...(n ? ronaPegawai(n, p, tim) : { color: C.txtMuted }), fontWeight: saya ? "800" : "500", ...(saya && { boxShadow: `inset 0 0 0 2px ${C.navyTxt}` }) }}>
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}><IkonPegawai nama={n} peranan={p} tim={tim} saiz={21} /><span style={{ minWidth: 0, overflowWrap: "anywhere" }}><span className="sr-only">{l} </span>{n || (data.awal ? labelBelum(data, p) : "Belum diisi")}</span></span>
              {ganti && <span style={{ fontSize: 15, fontWeight: "500", overflowWrap: "anywhere" }}>ganti {asal === nama ? "anda" : asal}</span>}
            </span>
          )
        })}
      </Fragment>)}
    </div>
  )
}

/** Papan sehari dalam tetingkap. `nota` = sertakan nota "belum dikunci" (jika skrin di belakangnya tidak memaparkannya).
 *  `onTukar(tukaran)` = papar butang Tukar tugas bagi waktu sendiri yang belum tiba; tukaran sendiri pada hari itu disenaraikan dan boleh dibatalkan. */
export function HelaianHari({ tarikh, nama, data, hariIni, nota, onTukar, onTutup }) {
  const kini = useKini(), { sahkan, notis } = useUi()
  const [tukar, setTukar] = useState(false), [sibuk, setSibuk] = useState("")
  const boleh = onTukar && PERANAN.some(([p]) => giliran(timData(data), p).includes(nama) && hariBoleh(data, p, nama, kini).some(h => h.tarikh === tarikh))
  async function batal(t) {
    const rakan = t.a === nama ? t.b : t.a
    if (!(await sahkan({ tajuk: "Batalkan tukaran?", mesej: `Tugas anda dan ${rakan} akan kembali seperti sebelum ditukar. Pastikan ${rakan} tahu.`, labelYa: "Ya, batalkan", labelBatal: "Kekalkan" }))) return
    setSibuk(t.id)
    const status = await onTukar({ batal: t.id })
    setSibuk("")
    if (status === "lihat") notis(PESAN_LIHAT, "info")
    else if (status !== "ok") notis(status === "gagal" ? "Belum dibatalkan. Semak sambungan internet, kemudian cuba lagi." : "Tukaran ini tidak boleh dibatalkan lagi. Beritahu Biro Pendidikan.")
  }
  const bertugas = tugasSebulan(data, nama).some(t => t.tarikh === tarikh && t.jenis !== "diganti") || tugasBelumNampak(data, nama).length > 0
  return (
    <Helaian tajuk={`${hariDari(tarikh)}, ${tarikhPenuh(tarikh)}`} sub={[hariIni && "Hari ini", !bertugas && "Anda tidak bertugas pada hari ini"].filter(Boolean).join(". ") || undefined} onTutup={onTutup}>
      {nota && <NotaAwal data={data} />}
      <PapanHari tarikh={tarikh} nama={nama} data={data} />
      {onTukar && <SenaraiTukar data={data} nama={nama} tarikh={tarikh} kini={kini} sibuk={sibuk} onBatal={batal} />}
      {boleh && <Butang varian="sekunder" ikon={ArrowLeftRight} onClick={() => setTukar(true)}>Tukar tugas</Butang>}
      {tukar && <TukarTugas data={data} nama={nama} tarikh={tarikh} kini={kini} onSimpan={onTukar} onTutup={() => setTukar(false)} />}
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
        <strong style={{ display: "block", fontWeight: "700" }}>{tajuk}: {h.hari}, {tarikhPenuh(h.tarikh)}</strong>
        {ringkasTugas(h.kumpulan).map(x => <span key={x} style={{ display: "block" }}>{x}</span>)}
        {data.awal && <span style={{ display: "block", fontSize: 16, color: C.txtMuted }}>Belum dikunci</span>}
      </span>
      <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
    </button>
    {buka && <HelaianHari tarikh={h.tarikh} nama={nama} data={data} nota onTutup={() => setBuka(false)} />}
  </>
}

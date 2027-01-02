import { useState } from "react"
import { ArrowLeftRight, CalendarDays, ChevronRight } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { tugasBelumNampak } from "../../biro/paparanAwal.js"
import { PERANAN, asalDitukar } from "../../biro/pegawai.js"
import { tarikhPenuh, hariDari } from "../../biro/tarikh.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { ringkasTugas, tugasSebulan } from "../../biro/tugasSaya.js"
import { hariBoleh, rakanPada } from "../../biro/tukarTugas.js"
import { PESAN_LIHAT } from "../../pasang.js"
import { useUi } from "../../context/UiContext.jsx"
import { useKini } from "../../hooks/useKini.js"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { CeritaHari } from "../pegawai/ButiranHari.jsx"
import SenaraiTukar from "../pegawai/SenaraiTukar.jsx"
import TukarTugas from "../pegawai/TukarTugas.jsx"
import GantiHari from "./GantiHari.jsx"
import NotaAwal from "./NotaAwal.jsx"
import NotaProgram from "./NotaProgram.jsx"
import PapanHari from "./PapanHari.jsx"

/** Papan sehari dalam tetingkap. `ganti` = { isi, onTanda, onUrus }: pegawai boleh menanda "Saya ganti" di sini. `nota` = sertakan nota "belum dikunci" (jika skrin di belakangnya tidak memaparkannya). `cerita` = sertakan kisah penggantian dan tukar tugas hari itu.
 *  `onTukar(tukaran)` = papar butang Tukar tugas bagi waktu sendiri yang belum tiba, dan "Tukar dengan …" bagi waktu rakan seperanan; tukaran sendiri pada hari itu disenaraikan dan boleh dibatalkan. */
export function HelaianHari({ tarikh, nama, data, hariIni, nota, cerita, ganti, onTukar, onTutup }) {
  const kini = useKini(), { sahkan, notis } = useUi()
  const [tukar, setTukar] = useState(null), [sibuk, setSibuk] = useState("")
  const boleh = onTukar && PERANAN.some(([p]) => giliran(timData(data), p).includes(nama) && hariBoleh(data, p, nama, kini).some(h => h.tarikh === tarikh))
  const rakan = onTukar ? rakanPada(data, tarikh, nama, kini) : [], pegang = PERANAN.filter(([p]) => giliran(timData(data), p).includes(nama)), dua = pegang.length === PERANAN.length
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
    <Helaian tajuk={`${hariDari(tarikh)}, ${tarikhPenuh(tarikh)}`} sub={[hariIni && "Hari ini", pegang.length > 0 && !bertugas && "Anda tidak bertugas"].filter(Boolean).join(". ") || undefined} onTutup={onTutup}>
      {nota && <NotaAwal data={data} />}
      <NotaProgram tarikh={tarikh} nama={nama} data={data} />
      {ganti ? <GantiHari tarikh={tarikh} nama={nama} data={data} asalnya={asalDitukar(data)} {...ganti} /> : <PapanHari tarikh={tarikh} nama={nama} data={data} asalnya={asalDitukar(data)} />}
      {onTukar && <SenaraiTukar data={data} nama={nama} tarikh={tarikh} kini={kini} sibuk={sibuk} onBatal={batal} />}
      {boleh && <Butang varian="sekunder" ikon={ArrowLeftRight} onClick={() => setTukar({})}>{rakan.length ? "Tukar tugas anda" : "Tukar tugas"}</Butang>}
      {rakan.map(r => <Butang key={r.peranan + r.nama} varian="sekunder" ikon={ArrowLeftRight} onClick={() => setTukar({ dengan: r })}>Tukar dengan {r.nama}{dua && ` (${r.peranan})`}</Butang>)}
      {cerita && <CeritaHari tarikh={tarikh} data={data} nama={nama} />}
      {tukar && <TukarTugas data={data} nama={nama} dengan={tukar.dengan} tarikh={tarikh} kini={kini} onSimpan={onTukar} onTutup={() => setTukar(null)} />}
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
        {(data.program || []).filter(x => x.tarikh === h.tarikh && !x.tangguh).map(x => <span key={x.slot} style={{ display: "block" }}>{x.waktu}: {x.program}</span>)}
        {data.awal && <span style={{ display: "block", fontSize: 16, color: C.txtMuted }}>Belum dikunci</span>}
      </span>
      <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
    </button>
    {buka && <HelaianHari tarikh={h.tarikh} nama={nama} data={data} nota onTutup={() => setBuka(false)} />}
  </>
}

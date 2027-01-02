import { Fragment } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { ronaPegawai } from "../../biro/magnet.js"
import { belumNampak, labelBelum } from "../../biro/paparanAwal.js"
import { PERANAN, diganti, semuaSlot, yangDiganti } from "../../biro/pegawai.js"
import { tarikhPenuh, hariDari } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"
import { LencanaWaktu } from "../../components/ui/Kumpulan.jsx"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"

/** Jadual sehari: lima waktu dengan imam dan bilalnya. Setiap orang dengan warnanya; tugas sendiri tebal dan bergaris.
 *  Bahagian yang belum siap tidak diberi lajur; notanya sudah menyebutnya (NotaAwal). Satu lajur kekal selebar biasa, di tengah.
 *  `bar` = tarikh merentangi atas papan ("hariIni" biru gelap, "lain" kelabu) supaya papan hari lain tidak disangka hari ini; tidak perlu dalam tetingkap yang bertajuk tarikh.
 *  `asalnya(slot, peranan)` = pegawai sebelum tugas itu ditukar ("" jika tidak ditukar), ditulis di bawah magnetnya seperti "ganti …", supaya setiap magnet sama saiz.
 *  `onPilih(slot, peranan)` = setiap nama boleh ditekan; `dipilih` = "idSlot|peranan" yang sedang dipilih (bergaris tebal). */
export default function PapanHari({ tarikh, nama, data, bar, dipilih, asalnya, onPilih }) {
  const { C } = useTheme()
  const tim = timData(data), belum = belumNampak(data), slot = semuaSlot(data).filter(s => s.tarikh === tarikh)
  const lajur = belum.length < PERANAN.length ? PERANAN.filter(([p]) => !belum.includes(p)) : PERANAN
  return (
    <div style={{ margin: "0 -8px", display: "grid", alignItems: "start", justifyContent: "center", gridTemplateColumns: lajur.length === 1 ? "80px minmax(0, 170px)" : "80px repeat(2, minmax(0, 1fr))", gap: 6, color: C.txt }}>
      {bar && <span style={{ gridColumn: "1 / -1", padding: "7px 12px", borderRadius: 12, background: bar === "hariIni" ? C.navy : C.bg, color: bar === "hariIni" ? "white" : C.txt, textAlign: "center", fontSize: 18, lineHeight: "24px", fontWeight: "800" }}>{hariDari(tarikh)}, {tarikhPenuh(tarikh)}</span>}
      {lajur.map(([p, l], i) => <span key={p} aria-hidden="true" style={{ gridColumn: i + 2, padding: "2px 7px 0", fontSize: 16, fontWeight: "600", color: C.txtMuted }}>{l}</span>)}
      {slot.map((s, i) => <Fragment key={s.id}>
        {i > 0 && <span aria-hidden="true" style={{ gridColumn: "1 / -1", height: 1, background: C.border }} />}
        <span style={{ gridColumn: 1, minHeight: 46, display: "flex", alignItems: "center" }}><LencanaWaktu besar neutral waktu={s.waktu} /></span>
        {lajur.map(([p, l]) => {
          const n = s[p], asal = yangDiganti(s, p), ganti = !!n && diganti(s, p), dahulu = ganti ? asal : asalnya?.(s, p), saya = n === nama, tekan = !!onPilih && !!n, aktif = dipilih === `${s.id}|${p}`, Petak = tekan ? "button" : "span"
          return (
            <div key={p} style={{ minWidth: 0 }}>
            <Petak {...(tekan && { type: "button", "aria-pressed": aktif, "aria-label": `${s.waktu}, ${l} ${n}${ganti ? ` ganti ${asal}` : ""}`, onClick: () => onPilih(s, p) })} style={{ boxSizing: "border-box", width: "100%", minHeight: 46, padding: "4px 6px", border: "none", borderRadius: 12, display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: "inherit", textAlign: "left", fontSize: 17, lineHeight: 1.25, ...(n ? ronaPegawai(n, p, tim) : { color: C.txtMuted }), fontWeight: saya ? "800" : "500", ...(saya && { boxShadow: `inset 0 0 0 2px ${C.navyTxt}` }), ...(tekan && { cursor: "pointer" }), ...(aktif && { boxShadow: "none", outline: `3px solid ${C.navyTxt}`, outlineOffset: -1 }) }}>
              <span style={{ display: "flex", alignItems: "center", gap: 5 }}><IkonPegawai nama={n} peranan={p} tim={tim} saiz={21} /><span style={{ minWidth: 0, overflowWrap: "anywhere" }}><span className="sr-only">{l} </span>{n || (data.awal ? labelBelum(data, p) : "Belum diisi")}</span></span>
            </Petak>
            {dahulu && <span style={{ display: "block", padding: "4px 6px 0", fontSize: 15, lineHeight: 1.25, fontWeight: "500", color: C.txtMuted, overflowWrap: "anywhere" }}>{ganti ? "ganti" : "asalnya"} {dahulu === nama ? "anda" : dahulu}</span>}
            </div>
          )
        })}
      </Fragment>)}
    </div>
  )
}

import { useState } from "react"
import { CalendarDays } from "lucide-react"
import { TajukHari } from "../../components/ui/Kumpulan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk, { ButangTajuk } from "../../components/layout/BarTajuk.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import PilihHari from "../../components/PilihHari.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import Butang from "../../components/ui/Butang.jsx"
import PilihBulan from "./PilihBulan.jsx"
import { useBulanPortal } from "./useBulanPortal.js"
import KuliahPortal from "./KuliahPortal.jsx"
import { WAKTU_SORT } from "../../biro/konstanta.js"
import { hariDari, mingguBulan, tambahHari, tarikhKeISO, tarikhPenuh } from "../../biro/tarikh.js"
import { isoHariIni } from "../../biro/ringkasan.js"

/** Jadual kuliah: baca sahaja (tanpa kadar/agihan; data ditapis di pelayan), satu minggu pada satu masa seperti aplikasi.
 *  `onPoster({ rekod, slot? })` = buka poster satu kuliah, atau Kongsi (pautan Pengerusi sahaja). */
export default function PortalJadual({ token, pin, program, onPoster }) {
  const { C } = useTheme()
  const { senarai, id, setId, bulan: rekod, ralat, cuba } = useBulanPortal("portal_jadual", token, pin)
  const [pilih, setPilih] = useState({}) // { id, hari }: hari yang dipilih, sah untuk bulan itu sahaja
  const hariIni = isoHariIni()

  const bulan = rekod?.bulan
  const akhir = b => `${b}-${new Date(+b.slice(0, 4), +b.slice(5), 0).getDate()}`
  const hari = !bulan ? "" : pilih.id === id ? pilih.hari : hariIni.startsWith(bulan) ? hariIni : `${bulan}-01`
  const bukaBulan = (b, { posisi } = {}) => { setPilih(posisi === "akhir" ? { id: b.id, hari: mingguBulan(akhir(b.bulan)).dari } : {}); setId(b.id) }
  const sebelah = arah => { const urut = [...senarai].sort((a, b) => a.bulan.localeCompare(b.bulan)), i = urut.findIndex(b => b.id === id); return i < 0 ? undefined : urut[i + arah] }

  const semua = (rekod?.data.minggu || []).flatMap(m => m.slots || []).filter(s => !s.ditangguhJadual).map(slot => ({ slot, iso: tarikhKeISO(slot.tarikh, bulan) || "" }))
    .sort((a, b) => a.iso.localeCompare(b.iso) || (WAKTU_SORT[a.slot.waktu] ?? 9) - (WAKTU_SORT[b.slot.waktu] ?? 9))
  const pada = iso => semua.filter(x => x.iso === iso)
  const agenda = !hari ? [] : [0, 1, 2, 3, 4, 5, 6].map(n => tambahHari(mingguBulan(hari).dari, n)).filter(h => h.startsWith(bulan) && h >= hari).map(iso => ({ iso, item: pada(iso) })).filter(g => g.item.length)
  const lain = semua.filter(x => !x.iso.startsWith(bulan)) // tiada tarikh, atau tarikh di luar bulan ini
  const keping = item => <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "0 -6px" }}>{item.map((x, i) => <KuliahPortal key={x.slot.id || i} s={x.slot} penceramah={rekod.data.penceramah} program={program} onClick={onPoster && (() => onPoster({ rekod, slot: x.slot }))} />)}</div>

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      <BarTajuk tajuk="Kuliah" sub="Jadual kuliah" kanan={onPoster && rekod && <ButangTajuk onClick={() => onPoster({ rekod, senarai })}>Kongsi</ButangTajuk>} />
      <div style={{ padding: "8px 20px 32px" }}>
        {ralat && (
          <div role="alert" style={{ padding: 16, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45, marginBottom: 14 }}>
            {ralat}<div style={{ marginTop: 10 }}><Butang saiz="sm" varian="bahayaHalus" penuh={false} onClick={cuba}>Cuba lagi</Butang></div>
          </div>
        )}
        {!senarai && !ralat && <SkeSenarai />}
        {senarai && !senarai.length && <KeadaanKosong ikon={CalendarDays} mesej="Belum ada jadual" petunjuk="Jadual akan dipaparkan di sini apabila disediakan." />}
        {senarai?.length > 0 && <div style={{ marginBottom: 12 }}><PilihBulan senarai={senarai} nilai={id} onUbah={b => bukaBulan({ id: b })} /></div>}
        {senarai?.length > 0 && !rekod && !ralat && <SkeSenarai />}
        {rekod && <>
          <PilihHari {...{ bulan, hari, hariIni, pada, sebelah }} onHari={h => setPilih({ id, hari: h })} onBulan={bukaBulan} rekodIni={senarai.find(b => b.bulan === hariIni.slice(0, 7))} />
          {agenda.map(({ iso, item }) => (
            <section key={iso} style={{ marginTop: 20 }}>
              <TajukHari hariIni={iso === hariIni}>{hariDari(iso)}, {tarikhPenuh(iso)}</TajukHari>
              {keping(item)}
            </section>
          ))}
          {!agenda.length && <p style={{ margin: "26px 0", textAlign: "center", fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>Tiada kuliah dari {hariDari(hari)} hingga akhir minggu ini.</p>}
          {lain.length > 0 && <section style={{ marginTop: 20 }}><TajukHari>Tarikh belum ditetapkan</TajukHari>{keping(lain)}</section>}
        </>}
      </div>
    </div>
  )
}

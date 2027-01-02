import { useState } from "react"
import { CalendarDays, ClipboardCheck, Sun, Users2, Wallet } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { keAtasHalaman } from "../../penatal.js"
import { useUi } from "../../context/UiContext.jsx"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import { ISI_PAPAN, PENUH_SKRIN, RUANG_NAV } from "../../constants/layout.js"
import { useLeretGelongsor } from "../../hooks/useLeret.js"
import { WAKTU_SORT } from "../../biro/konstanta.js"
import { semuaSlot } from "../../biro/pegawai.js"
import { sediaLaporanPegawai } from "../../biro/jana/laporanPegawai.js"
import { bahagianNampak, belumNampak, labelBelum } from "../../biro/paparanAwal.js"
import { tarikhKeISO } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"
import { barisNama, ikutHari, tugasSebulan } from "../../biro/tugasSaya.js"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import BottomNav from "../../components/layout/BottomNav.jsx"
import PratontonTab from "../../components/layout/PratontonTab.jsx"
import PratontonPdf from "../../components/PratontonPdf.jsx"
import PasangMinbar from "../../components/PasangMinbar.jsx"
import KepalaHariIni from "../../components/ui/KepalaHariIni.jsx"
import BarisSolat from "../../components/ui/BarisSolat.jsx"
import Butang from "../../components/ui/Butang.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { Kumpulan, LencanaWaktu, TajukHari } from "../../components/ui/Kumpulan.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import TabBaris from "../../components/ui/TabBaris.jsx"
import LaporanBendahari from "../LaporanBendahari.jsx"
import { NamaSlot } from "../pegawai/NamaPegawai.jsx"
import RekodPegawai from "../pegawai/RekodPegawai.jsx"
import KuliahPortal from "./KuliahPortal.jsx"
import PilihBulan from "./PilihBulan.jsx"
import PortalJadual from "./PortalJadual.jsx"
import PosterPortal from "./PosterPortal.jsx"
import NotaAwal from "./NotaAwal.jsx"
import NotaProgram from "./NotaProgram.jsx"
import BarisTugas from "./BarisTugas.jsx"
import { BarisSeterusnya } from "./HelaianHari.jsx"
import JadualPortal, { KongsiPortal } from "./JadualPortal.jsx"
import { useAlatPoster } from "./useAlatPoster.js"
import { useBulanPortal } from "./useBulanPortal.js"
import { useJadualSaya } from "./useJadualSaya.js"

const TAB = [
  { kunci: "hari", label: "Hari ini", ikon: Sun },
  { kunci: "kuliah", label: "Kuliah", ikon: CalendarDays },
  { kunci: "pegawai", label: "Pegawai", ikon: Users2 },
  { kunci: "wang", label: "Bendahari", ikon: Wallet },
]
const TAJUK = { hari: "Hari ini", kuliah: "Kuliah", pegawai: "Pegawai", wang: "Bendahari" }
const SUB = { kuliah: "Jadual kuliah", pegawai: "Jadual imam dan bilal", wang: "Laporan kewangan" }

function Ralat({ mesej, onCuba }) {
  const { C } = useTheme()
  return <div role="alert" style={{ padding: 16, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>{mesej}<div style={{ marginTop: 10 }}><Butang varian="bahayaHalus" onClick={onCuba}>Cuba lagi</Butang></div></div>
}
const useNota = () => { const { C } = useTheme(); return { margin: "0 2px", fontSize: 16, lineHeight: 1.45, color: C.txtMuted } }

function KuliahHariIni({ token, pin, iso, program, onPoster }) {
  const nota = useNota()
  const { senarai, bulan, ralat, cuba } = useBulanPortal("portal_jadual", token, pin)
  if (ralat) return <Ralat mesej={ralat} onCuba={cuba} />
  if (!senarai || (senarai.length && !bulan)) return <SkeSenarai bilangan={2} />
  const kuliah = (bulan?.data.minggu || []).flatMap(m => m.slots || []).filter(s => !s.ditangguhJadual && tarikhKeISO(s.tarikh, bulan.bulan) === iso)
    .sort((a, b) => (WAKTU_SORT[a.waktu] ?? 9) - (WAKTU_SORT[b.waktu] ?? 9))
  if (!kuliah.length) return <p style={nota}>Tiada kuliah hari ini.</p>
  return <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "0 -6px" }}>{kuliah.map((s, i) => <KuliahPortal key={s.id || i} s={s} penceramah={bulan.data.penceramah} program={program} onClick={onPoster && (() => onPoster({ rekod: bulan, slot: s }))} />)}</div>
}

function HariIni({ nama, token, pin, jadual, onPoster }) {
  const { C } = useTheme()
  const nota = useNota()
  const { senarai, isi, ralat, cuba, kini } = jadual
  const bulan = Object.values(isi).sort((a, b) => a.bulan.localeCompare(b.bulan))
  const saya = bulan.flatMap(b => tugasSebulan(b.data, nama).filter(t => t.jenis !== "diganti").map(t => ({ ...t, tim: timData(b.data) })))
  const ini = saya.filter(t => t.tarikh === kini.iso), depan = ikutHari(saya.filter(t => t.tarikh > kini.iso))[0]
  const bulanIni = bulan.find(b => b.bulan === kini.iso.slice(0, 7))
  const waktu = semuaSlot(bulanIni?.data).filter(s => s.tarikh === kini.iso), tim = timData(bulanIni?.data)
  const awal = bulanIni?.data.awal, kosong = p => (awal ? labelBelum(bulanIni.data, p) : undefined)
  const jarak = { marginTop: 26 }
  return <>
    <BarisSolat style={{ marginBottom: 20 }} />
    {ini.length > 0 && <section aria-label="Tugas anda" style={{ marginBottom: 26 }}>
      <TajukHari>Anda bertugas hari ini</TajukHari>
      <NotaProgram tarikh={kini.iso} nama={nama} data={bulanIni?.data} latar={C.card} />
      <Kumpulan tonjol>{ikutHari(ini)[0].kumpulan.map(k => <BarisTugas key={k.id} t={k} nama={nama} tim={k.tim} />)}</Kumpulan>
    </section>}
    <section aria-label="Imam dan bilal hari ini">
      <TajukHari>Imam dan bilal</TajukHari>
      {!ralat && <NotaAwal data={bulanIni?.data} />}
      {ralat ? <Ralat mesej={ralat} onCuba={cuba} /> : !senarai ? <SkeSenarai bilangan={5} /> : !waktu.length ? <p style={nota}>Jadual imam dan bilal bulan ini belum dimuktamadkan.</p> : belumNampak(bulanIni.data).length < 2 && (
        <Kumpulan>{waktu.map(s => (
          <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
            <LencanaWaktu besar neutral waktu={s.waktu} />
            <NamaSlot slot={s} tim={tim} kosong={kosong} />
          </div>
        ))}</Kumpulan>
      )}
    </section>
    <section aria-label="Kuliah hari ini" style={jarak}>
      <TajukHari>Kuliah</TajukHari>
      <KuliahHariIni key={`${kini.iso} ${kini.minit}`} token={token} pin={pin} iso={kini.iso} program={jadual.program} onPoster={onPoster} />
    </section>
    {depan && <BarisSeterusnya tajuk="Tugas anda" h={depan} nama={nama} data={bulan.find(b => b.bulan === depan.tarikh.slice(0, 7)).data} style={jarak} />}
  </>
}

function Pegawai({ nama, jadual, lihat, setLihat, menjana, onLaporan }) {
  const { senarai, isi, id, setId, bulan, ralat, cuba, kini, tanda } = jadual
  if (ralat) return <Ralat mesej={ralat} onCuba={cuba} />
  if (!senarai) return <SkeSenarai />
  if (!senarai.length) return <KeadaanKosong ikon={Users2} mesej="Belum ada jadual" petunjuk="Jadual akan dipaparkan di sini selepas dimuktamadkan." />
  return <>
    <PilihBulan senarai={senarai} nilai={id} onUbah={setId} />
    <TabBaris label="Paparan pegawai" aktif={lihat} onTukar={setLihat} style={{ margin: lihat === "papan" ? "12px 0 10px" : "12px 0 16px" }}
      tab={[{ kunci: "papan", label: "Jadual" }, { kunci: "rekod", label: "Kehadiran" }]} />
    {lihat === "papan" && <NotaAwal data={bulan?.data} />}
    {!bulan ? <SkeSenarai /> : lihat === "papan" ? <JadualPortal bulan={bulan} hariIni={kini.iso} nama={nama} ganti={{ isi, onTanda: tanda }} /> : bulan.data.awal ? <KeadaanKosong ikon={ClipboardCheck} mesej="Belum ada kehadiran" petunjuk="Kehadiran direkod selepas Biro Pendidikan mengunci jadual ini." /> : <RekodPegawai data={bulan.data} kini={kini} menjana={menjana} onLaporan={() => onLaporan(bulan)} />}
  </>
}

/** Pautan pengerusi: semua jadual, kehadiran imam dan bilal serta laporan kewangan. Laporan PDF dan poster kuliah boleh dimuat turun. Lihat sahaja kecuali "Saya ganti"; tiada pengesahan. */
export default function PortalPengerusi({ token, pin, nama, sapaan = nama, onKeLogMasuk }) {
  const { C } = useTheme()
  const jadual = useJadualSaya(token, pin), alat = useAlatPoster(token, pin)
  const [poster, setPoster] = useState(null) // disimpan di sini supaya kekal terbuka apabila jadual dimuat semula
  const { notis } = useUi()
  const [laporan, setLaporan] = useState(null), [menjana, setMenjana] = useState(false)
  useKembaliSistem(!!laporan, () => setLaporan(null))
  async function lihatLaporan(bulan) {
    setMenjana(true)
    try { setLaporan(await sediaLaporanPegawai(bulan)) }
    catch { notis("Laporan tidak dapat disediakan. Semak talian internet, kemudian cuba lagi.") }
    finally { setMenjana(false) }
  }
  const onPoster = alat ? setPoster : undefined
  const [tab, setTab] = useState("hari"), [lihat, setLihat] = useState("papan") // Pegawai: "papan" | "rekod"
  const papan = tab === "pegawai" && lihat === "papan"
  const tukar = t => { keAtasHalaman(); setTab(t) }
  const sebelah = arah => TAB[TAB.findIndex(t => t.kunci === tab) + arah]
  const { bekas, landasan, jiran } = useLeretGelongsor({ kunci: tab, ada: arah => !!sebelah(arah), pindah: arah => tukar(sebelah(arah).kunci) })
  const { iso } = jadual.kini
  return (
    <div style={{ minHeight: "100svh", ...(papan && PENUH_SKRIN), display: "flex", flexDirection: "column", background: C.bg, paddingBottom: RUANG_NAV, maxWidth: 600, margin: "0 auto", overflowX: "clip" }}>
      <div ref={bekas} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div ref={landasan} style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {tab === "kuliah" ? <PortalJadual token={token} pin={pin} program={jadual.program} onPoster={onPoster} /> : tab === "wang" ? <LaporanBendahari token={token} pin={pin} portal tajuk={TAJUK.wang} onAdminLogin={onKeLogMasuk} /> : <>
            {tab === "hari" ? <KepalaHariIni iso={iso} sub={barisNama(sapaan, ["Pengerusi"])} /> : <BarTajuk tajuk={TAJUK[tab]} sub={SUB[tab]} kanan={papan && !jadual.ralat && jadual.bulan && bahagianNampak(jadual.bulan.data) !== null && <KongsiPortal bulan={jadual.bulan} onLaporan={jadual.bulan.data.awal ? undefined : () => lihatLaporan(jadual.bulan)} />} />}
            <div style={{ position: "relative", marginTop: tab === "hari" ? -14 : 0, padding: tab === "hari" ? "0 20px 32px" : "8px 20px 32px", ...(papan && ISI_PAPAN) }}>
              {tab === "hari" ? <HariIni nama={nama} token={token} pin={pin} jadual={jadual} onPoster={onPoster} /> : <Pegawai nama={nama} jadual={jadual} lihat={lihat} setLihat={setLihat} menjana={menjana} onLaporan={lihatLaporan} />}
            </div>
          </>}
          {tab === "hari" && <PasangMinbar style={{ marginTop: -12, marginBottom: 16 }} />}
          {jiran && <PratontonTab utama={sebelah(jiran.arah).kunci === "hari"} nama={barisNama(sapaan, ["Pengerusi"])} gaya={{ ...jiran.gaya, top: jiran.atas, bottom: "auto", height: "100svh" }} tajuk={TAJUK[sebelah(jiran.arah).kunci]} sub={SUB[sebelah(jiran.arah).kunci]} />}
        </div>
      </div>
      {poster && <PosterPortal token={token} pin={pin} alat={alat} program={jadual.program} pilih={poster} onTutup={() => setPoster(null)} />}
      {laporan && <PratontonPdf dok={laporan} tajuk="Laporan pegawai" onTutup={() => setLaporan(null)} />}
      <BottomNav aktif={tab} onTukar={tukar} senarai={TAB} label="Paparan pengerusi" />
    </div>
  )
}

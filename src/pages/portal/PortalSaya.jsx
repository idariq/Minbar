import { useCallback, useState } from "react"
import { CalendarDays, ClipboardCheck, ListChecks, Sun, Users2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { keAtasHalaman } from "../../penatal.js"
import { useUi } from "../../context/UiContext.jsx"
import { PESAN_LIHAT, lihatSahaja } from "../../pasang.js"
import { ISI_PAPAN, PENUH_SKRIN, RUANG_NAV } from "../../constants/layout.js"
import { useLeretGelongsor } from "../../hooks/useLeret.js"
import { janaPapanBesar } from "../../biro/jana/papanPegawai.js"
import { ayatUrusan, bolehUrus, dalamTempohUrus } from "../../biro/urusGanti.js"
import { PERANAN, gantiBerkira, namaPengganti, prestasi } from "../../biro/pegawai.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { labelDariBulan } from "../../biro/kosong.js"
import { BULAN_MULA_RANCANGAN, timData } from "../../biro/timPegawai.js"
import { ayatBelum, belumNampak, tugasBelumNampak } from "../../biro/paparanAwal.js"
import { barisNama, ikutHari, jawatanOrang, perananOrang, tugasSebulan } from "../../biro/tugasSaya.js"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import BottomNav from "../../components/layout/BottomNav.jsx"
import PratontonTab from "../../components/layout/PratontonTab.jsx"
import PasangMinbar from "../../components/PasangMinbar.jsx"
import KepalaHariIni from "../../components/ui/KepalaHariIni.jsx"
import BarisSolat from "../../components/ui/BarisSolat.jsx"
import Butang from "../../components/ui/Butang.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { Kumpulan, LencanaWaktu } from "../../components/ui/Kumpulan.jsx"
import TabBaris from "../../components/ui/TabBaris.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import PapanBesar from "../pegawai/PapanBesar.jsx"
import PapanLihat from "../pegawai/PapanLihat.jsx"
import SenaraiTukar from "../pegawai/SenaraiTukar.jsx"
import UrusGanti, { BakiGanti } from "../pegawai/UrusGanti.jsx"
import KongsiPdf from "./KongsiPdf.jsx"
import NotaAwal from "./NotaAwal.jsx"
import { BarisSeterusnya } from "./HelaianHari.jsx"
import PapanHari from "./PapanHari.jsx"
import PapanSaya from "./PapanSaya.jsx"
import PilihBulan from "./PilihBulan.jsx"
import SayaGanti from "./SayaGanti.jsx"
import IsiJadual, { KadIsi } from "./IsiJadual.jsx"
import KadTidakDapat from "./TidakDapat.jsx"
import { useIsiJadual } from "./useIsiJadual.js"
import { useJadualSaya } from "./useJadualSaya.js"
import { useTidakDapat } from "./useTidakDapat.js"

const TAB = [
  { kunci: "hari", label: "Hari ini", ikon: Sun },
  { kunci: "jadual", label: "Jadual", ikon: ListChecks },
  { kunci: "rekod", label: "Rekod", ikon: ClipboardCheck },
]
const TAJUK = { hari: "Hari ini", jadual: "Jadual", rekod: "Rekod saya" }

function HariIni({ nama, saya, isi, kini }) {
  const { C } = useTheme()
  const bulanIni = Object.values(isi).find(b => b.bulan === kini.iso.slice(0, 7))
  const semua = Object.values(isi).sort((a, b) => a.bulan.localeCompare(b.bulan)).flatMap(b => tugasSebulan(b.data, nama))
  const ini = semua.filter(t => t.tarikh === kini.iso)
  const seterusnya = ikutHari(semua.filter(t => t.tarikh > kini.iso && t.jenis !== "diganti"))[0]
  const bertugas = ini.some(t => t.jenis !== "diganti")
  // Paparan awal: bahagian orang ini mungkin belum siap, jadi jangan katakan dia tidak bertugas
  const belum = b => (b ? tugasBelumNampak(b.data, nama) : []), belumIni = belum(bulanIni)
  const depan = Object.values(isi).filter(b => b.bulan > kini.iso.slice(0, 7)), bulanSeterusnya = seterusnya && Object.values(isi).find(b => b.bulan === seterusnya.tarikh.slice(0, 7))
  const tajuk = { margin: "0 0 10px", fontSize: 20, fontWeight: "800", lineHeight: 1.3, color: C.txt }
  const hariLagi = seterusnya && Math.round((Date.parse(seterusnya.tarikh) - Date.parse(kini.iso)) / 86_400_000)
  // Noja tiada giliran sendiri, jadi jadual yang dikunci awal tidak mempunyai tugas untuk dipaparkan sehingga bulannya bermula
  const siap = depan.sort((a, b) => a.bulan.localeCompare(b.bulan))[0]
  if (!bulanIni && !seterusnya && siap && belum(siap).length) return <KeadaanKosong ikon={CalendarDays} mesej={`Jadual ${labelDariBulan(siap.bulan).split(" ")[0]} belum lengkap`} petunjuk={`${ayatBelum(siap.data, belum(siap))} Tugas anda akan dipaparkan di sini sebaik bahagian itu siap.`} />
  if (!bulanIni && !seterusnya && siap) return <KeadaanKosong ikon={CalendarDays} mesej={`Jadual ${labelDariBulan(siap.bulan).split(" ")[0]} sudah siap`} petunjuk={`Mulai ${tarikhPenuh(`${siap.bulan}-01`)}, butang "Saya ganti" akan muncul dalam Jadual, bahagian Ganti${siap.data.dikunci ? "" : " selepas jadual dikunci"}. Jadual penuh juga ada di situ.`} />
  if (!bulanIni && !seterusnya) return <KeadaanKosong ikon={CalendarDays} mesej="Jadual belum tersedia" petunjuk={`Jadual ${labelDariBulan(kini.iso.slice(0, 7) < BULAN_MULA_RANCANGAN ? BULAN_MULA_RANCANGAN : kini.iso.slice(0, 7))} akan dipaparkan di sini selepas dimuktamadkan.`} />
  return <>
    {bulanIni && <section aria-label="Tugas hari ini">
      <h2 style={tajuk}>{bertugas ? "Tugas anda hari ini" : belumIni.length ? "Tugas anda hari ini belum diketahui" : "Anda tidak bertugas hari ini"}</h2>
      <NotaAwal data={bulanIni.data} />
      {ini.length > 0 && <Kumpulan tonjol={bertugas} style={{ padding: "12px 14px" }}><PapanHari bar="hariIni" tarikh={kini.iso} nama={nama} data={bulanIni.data} /></Kumpulan>}
    </section>}
    {/* Papan dipaparkan sekali sahaja: hari ini jika ada tugas, jika tidak hari tugas seterusnya */}
    {seterusnya && (ini.length > 0 ? <BarisSeterusnya h={seterusnya} nama={nama} data={bulanSeterusnya.data} style={{ marginTop: 20 }} /> : <section aria-label="Tugas seterusnya" style={{ marginTop: bulanIni ? 26 : 0 }}>
      <h2 style={{ ...tajuk, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 10px" }}>
        Tugas anda seterusnya
        <span style={{ fontSize: 16, fontWeight: "700", lineHeight: "22px", padding: "3px 12px", borderRadius: 14, background: C.rona.biru[0], color: C.rona.biru[1] }}>{hariLagi === 1 ? "Esok" : `${hariLagi} hari lagi`}</span>
      </h2>
      {bulanSeterusnya !== bulanIni && <NotaAwal data={bulanSeterusnya.data} />}
      <Kumpulan style={{ padding: "12px 14px" }}><PapanHari bar="lain" tarikh={seterusnya.tarikh} nama={nama} data={bulanSeterusnya.data} /></Kumpulan>
    </section>)}
    {!seterusnya && ![bulanIni, ...depan].some(b => belum(b).length) && <p style={{ margin: "14px 2px 0", fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>{saya === "Noja" ? "Tiada waktu ganti selepas ini setakat jadual yang ada. Untuk menanda bahawa anda mengganti, buka Jadual, kemudian Ganti." : "Tiada tugas selepas ini dalam jadual yang ada."}</p>}
  </>
}

/** Kalendar sebulan; tugas sendiri menonjol. */
function JadualSaya({ nama, bulan, kini, ganti, onTukar }) {
  const { C } = useTheme()
  const baris = tugasSebulan(bulan.data, nama)
  const belum = tugasBelumNampak(bulan.data, nama)
  if (!baris.length && belum.length) return <KeadaanKosong ikon={ListChecks} mesej={ayatBelum(bulan.data, belum).replace(/\.$/, "")} petunjuk="Tugas anda akan dipaparkan di sini sebaik bahagian itu siap." />
  const jumlah = PERANAN.map(([p, l]) => [l, baris.filter(t => t.peranan === p && t.jenis !== "diganti").length]).filter(x => x[1])
  return <>
    <p style={{ margin: "0 2px 8px", fontSize: 16, lineHeight: 1.45, color: C.txt }}>{jumlah.map(([l, n]) => `${n} waktu ${l.toLowerCase()}`).join(", ") || "Tiada tugas bulan ini"}</p>
    <PapanSaya nama={nama} bulan={bulan} baris={baris} kini={kini} ganti={ganti} onTukar={onTukar} />
    {bulan.data.tukaran?.some(t => t.a === nama || t.b === nama) && <section aria-label="Tugas yang ditukar" style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt }}>Tugas yang ditukar</h2>
      <SenaraiTukar data={bulan.data} nama={nama} />
    </section>}
  </>
}

/** Papan sebulan yang memenuhi skrin, seperti dalam app utama; muat turun dan PDF ada dalam papan yang dibesarkan. Jika satu bahagian sahaja yang siap (imam atau bilal), hanya bahagian itu dipaparkan. */
export function Papan({ bulan, hariIni, nama }) {
  const { notis } = useUi()
  const [poster, setPoster] = useState(null), [menjana, setMenjana] = useState(false)
  const belum = belumNampak(bulan.data)
  const hanya = belum.length ? PERANAN.map(([p]) => p).find(p => !belum.includes(p)) : undefined
  if (belum.length === PERANAN.length) return <KeadaanKosong ikon={CalendarDays} mesej="Jadual penuh belum boleh dilihat" petunjuk="Jadual penuh akan dipaparkan di sini sebaik bahagian imam atau bilal siap." />
  async function besarkan() {
    setMenjana(true)
    try { setPoster(await janaPapanBesar({ bulan: bulan.bulan, data: bulan.data, hanya, hariIni })) } catch { notis("Gambar tidak dapat disediakan. Cuba lagi.") }
    setMenjana(false)
  }
  return <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", margin: "0 -20px" }}>
    <PapanLihat key={`${bulan.id}${hanya || ""}`} sempit nama={nama} data={bulan.data} bulan={bulan.bulan} hariIni={hariIni} hanya={hanya} onBesarkan={besarkan} sibuk={menjana} />
    {poster && <PapanBesar poster={poster} bulan={bulan.bulan} data={bulan.data} hanya={hanya} nama={nama} kongsi={<KongsiPdf bulan={bulan} hanya={hanya} />} onTutup={() => setPoster(null)} />}
  </div>
}

function RekodSaya({ nama, bulan, kini, onUrus }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [ubah, setUbah] = useState(null)
  const peranan = perananOrang(bulan.data, nama)
  const ganti = gantiBerkira(bulan.data, kini).filter(x => x.asal === nama || x.pengganti === nama)
  const kecil = { display: "block", fontSize: 16, lineHeight: 1.45, color: C.txtMuted }
  const h2 = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "22px 0 8px" }
  const nota = x => (x.kira === "belum" ? "Akan datang" : ayatUrusan(x, nama))
  const bolehUbah = x => !x.janji && x.pengganti === nama && x.kira !== "belum" && bolehUrus(x) && dalamTempohUrus(bulan.bulan, kini.iso)
  return <>
    {peranan.map(([p, l]) => {
      const x = prestasi(bulan.data, p, kini).find(y => y.nama === nama)
      return x && (
        <section key={p} aria-label={l}>
          <h2 style={h2}>{l}</h2>
          <Kumpulan><div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", color: C.txt }}>
            <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.5 }}>
              {x.waktu > 0 && <span style={{ display: "block", fontWeight: "700" }}>{x.hadir} daripada {x.waktu} waktu</span>}
              {x.tidak > 0 && <span style={{ ...kecil, color: C.danger }}>Tidak hadir {x.tidak} waktu</span>}
              <span style={x.waktu > 0 ? kecil : { display: "block", fontWeight: "700" }}>Menggantikan {x.menggantikan} waktu</span>
            </span>
            {x.peratus !== null && <strong style={{ fontSize: 30, lineHeight: 1.1, fontWeight: "800" }}>{x.peratus}%</strong>}
          </div></Kumpulan>
        </section>
      )
    })}
    <BakiGanti senarai={ganti} nama={nama} />
    <h2 style={h2}>Penggantian</h2>
    {!ganti.length ? <p style={{ ...kecil, margin: "0 2px" }}>Tiada penggantian yang melibatkan anda bulan ini.</p> : (
      <Kumpulan>{ganti.map(x => (
        <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
          <LencanaWaktu besar waktu={x.waktu} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, overflowWrap: "anywhere" }}>
            <span style={{ display: "block", fontWeight: "700" }}>{x.asal === nama ? `${x.peranan} ${namaPengganti(x.pengganti, timData(bulan.data))} ${x.janji ? "sepatutnya menggantikan" : "ganti"} anda` : `Anda ${x.janji ? "sepatutnya menggantikan" : "ganti"} ${x.peranan} ${x.asal}`}</span>
            <span style={kecil}>{x.hari}, {tarikhPenuh(x.tarikh)}</span>
            {(x.janji || x.patut) && <span style={kecil}>{x.janji ? `${x.pengganti === nama ? "Anda" : x.pengganti} tidak hadir, digantikan oleh ${namaPengganti(x.janji, timData(bulan.data))}` : x.patut}</span>}
            {nota(x) && <span style={kecil}>{nota(x)}</span>}
            {x.asal === nama && x.kira !== "belum" && !x.janji && bolehUrus(x) && !x.cara && <span style={kecil}>{x.pengganti} belum menjawab sama ada dimaklumkan awal.</span>}
            {bolehUbah(x) && !x.cara && <span style={{ ...kecil, color: C.danger }}>Belum dijawab: dimaklumkan awal?</span>}
          </span>
          {bolehUbah(x) && <Butang varian="sekunder" saiz="sm" penuh={false} aria-label={`${x.cara ? "Ubah" : "Jawab"}: ${x.waktu}, ${tarikhPenuh(x.tarikh)}`} onClick={() => (lihatSahaja ? notis(PESAN_LIHAT, "info") : setUbah(x))} style={{ flexShrink: 0, fontSize: 15 }}>{x.cara ? "Ubah" : "Jawab"}</Butang>}
        </div>
      ))}</Kumpulan>
    )}
    <p style={{ ...kecil, margin: "14px 2px 0" }}>Peratus dikira daripada giliran anda sebulan, jadi ia naik setiap kali anda bertugas. Waktu solat yang belum masuk tidak dikira tidak hadir. Waktu yang sudah diganti balik dalam bulan yang sama dikira hadir. Waktu yang dibayar tetap dikira tidak hadir.</p>
    {ubah && <UrusGanti x={ubah} onSimpan={cara => onUrus({ bulan: bulan.id, slot: ubah.slot, peranan: ubah.p, cara })} onTutup={() => setUbah(null)} />}
  </>
}

/** Pautan peribadi seorang imam, bilal atau noja: tugas sendiri, papan penuh dan rekod sendiri. Jadual yang sudah dikunci hanya boleh diubah melalui "Saya ganti" dan "Tukar tugas" (imam dan bilal: tekan hari dalam Tugas saya); Imam 1 dan Bilal 1 juga mengisi rancangan yang belum dikunci.
 *  `nama` = nama magnet (kunci dalam jadual); `sapaan` = nama sebenar untuk dipaparkan di kepala. */
export default function PortalSaya({ token, pin, nama, sapaan = nama }) {
  const { C } = useTheme()
  const { senarai, isi, id, setId, bulan, ralat, cuba, kini, tanda, urus, tukarTugas } = useJadualSaya(token, pin)
  const { notis } = useUi()
  const isian = useIsiJadual(token, pin), [mengisi, setMengisi] = useState(null) // bulan yang sedang diisi
  const halangan = useTidakDapat(token, pin)
  const [tab, setTab] = useState("hari"), [dilihat, setLihat] = useState("") // Jadual: "saya" | "papan" | "ganti"
  const { muat: muatIsian } = isian
  const tutupIsi = useCallback(() => { setMengisi(null); muatIsian(); cuba() }, [muatIsian, cuba])
  const tukar = t => { keAtasHalaman(); setTab(t) }
  const sebelah = arah => TAB[TAB.findIndex(t => t.kunci === tab) + arah]
  const { bekas, landasan, jiran } = useLeretGelongsor({ kunci: tab, ada: arah => !!sebelah(arah), pindah: arah => tukar(sebelah(arah).kunci) })
  const terkini = Object.values(isi).sort((a, b) => a.bulan.localeCompare(b.bulan))[0]
  const jawatan = jawatanOrang(timData((bulan || terkini)?.data), nama)
  const sub = barisNama(sapaan, jawatan)
  const noja = jawatan[0] === "Noja" // tiada giliran sendiri: mengganti melalui tab Ganti; imam dan bilal melalui hari dalam Tugas saya
  const lihat = dilihat || (noja ? "ganti" : "saya")
  const papan = tab === "jadual" && lihat === "papan" // papan memenuhi baki skrin, halaman tidak ditatal
  const sedia = senarai && !ralat
  if (mengisi) return <IsiJadual bulan={mengisi} onSimpan={isian.simpan} onTutup={tutupIsi} />
  return (
    <div style={{ minHeight: "100svh", ...(papan && PENUH_SKRIN), display: "flex", flexDirection: "column", background: C.bg, paddingBottom: RUANG_NAV, maxWidth: 600, margin: "0 auto", overflowX: "clip" }}>
      <div ref={bekas} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div ref={landasan} style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {tab === "hari" ? <KepalaHariIni iso={kini.iso} sub={sub} /> : <BarTajuk besar tajuk={TAJUK[tab]} sub={sub} />}
          <div style={{ position: "relative", marginTop: tab === "hari" ? -14 : 0, padding: tab === "hari" ? "0 20px 32px" : "8px 20px 32px", ...(papan && ISI_PAPAN) }}>
            {tab === "hari" && <BarisSolat style={{ marginBottom: 20 }} />}
            {tab === "hari" && isian.senarai.map(b => <KadIsi key={b.id} bulan={b} onBuka={() => (lihatSahaja ? notis(PESAN_LIHAT, "info") : setMengisi(b))} />)}
            {ralat && <div role="alert" style={{ padding: 16, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>{ralat}<div style={{ marginTop: 10 }}><Butang varian="bahayaHalus" onClick={cuba}>Cuba lagi</Butang></div></div>}
            {!senarai && !ralat && <SkeSenarai />}
            {sedia && tab === "hari" && <HariIni nama={nama} saya={jawatan[0]} isi={isi} kini={kini} />}
            {sedia && tab === "hari" && <KadTidakDapat nama={nama} sapaan={sapaan} senarai={halangan.bulan} hariIni={kini.iso} onSimpan={halangan.simpan} />}
            {sedia && tab !== "hari" && (!senarai.length ? <KeadaanKosong ikon={Users2} mesej="Belum ada jadual" petunjuk="Jadual akan dipaparkan di sini selepas dimuktamadkan." /> : <>
              <div style={{ marginBottom: 14 }}><PilihBulan senarai={senarai} nilai={id} onUbah={setId} /></div>
              {tab === "jadual" && <TabBaris besar label="Paparan jadual" aktif={lihat} onTukar={setLihat} tab={[{ kunci: "saya", label: "Tugas saya" }, { kunci: "papan", label: "Jadual penuh" }, ...(noja ? [{ kunci: "ganti", label: "Ganti" }] : [])]} style={{ margin: papan ? "0 0 10px" : "0 0 16px" }} />}
              {bulan && tab === "jadual" && lihat !== "ganti" && <NotaAwal data={bulan.data} />}
              {!bulan ? <SkeSenarai /> : tab === "rekod" && bulan.data.awal ? <KeadaanKosong ikon={ClipboardCheck} mesej="Belum ada rekod" petunjuk="Kehadiran dan penggantian direkod selepas Biro Pendidikan mengunci jadual ini." /> : tab === "rekod" ? <RekodSaya nama={nama} bulan={bulan} kini={kini} onUrus={urus} /> : lihat === "ganti" ? <SayaGanti nama={nama} isi={isi} onTanda={tanda} onUrus={urus} /> : lihat === "saya" ? <JadualSaya key={id} nama={nama} bulan={bulan} kini={kini} ganti={{ isi, onTanda: tanda, onUrus: urus }} onTukar={t => tukarTugas(bulan.id, t)} /> : <Papan bulan={bulan} hariIni={kini.iso} nama={nama} />}
            </>)}
          </div>
          {tab === "hari" && <PasangMinbar style={{ marginTop: -12, marginBottom: 16 }} />}
          {jiran && <PratontonTab utama={sebelah(jiran.arah).kunci === "hari"} nama={sub} gaya={{ ...jiran.gaya, top: jiran.atas, bottom: "auto", height: "100svh" }} tajuk={TAJUK[sebelah(jiran.arah).kunci]} sub={sub} />}
        </div>
      </div>
      <BottomNav besar aktif={tab} onTukar={tukar} senarai={TAB} label="Paparan pegawai" />
    </div>
  )
}

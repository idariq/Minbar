import { useCallback, useEffect, useState } from "react"
import { CalendarDays, ClipboardCheck, ListChecks, Maximize2, Sun, Users2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { RUANG_NAV } from "../../constants/layout.js"
import { useLeretGelongsor } from "../../hooks/useLeret.js"
import { janaPapanPegawai } from "../../biro/jana/papanPegawai.js"
import { jenisIkon } from "../../biro/ikonPegawai.js"
import { PERANAN, gantiBerkira, mingguPaparan, prestasi, ronaPegawai } from "../../biro/pegawai.js"
import { formatTarikh, hariDari } from "../../biro/tarikh.js"
import { labelDariBulan } from "../../biro/kosong.js"
import { BULAN_MULA_RANCANGAN, timData } from "../../biro/timPegawai.js"
import { ayatRakan, ayatTugas, ikutHari, jawatanOrang, perananOrang, tugasSebulan } from "../../biro/tugasSaya.js"
import PratontonPoster from "../../biro/views/PratontonPoster.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import BottomNav from "../../components/layout/BottomNav.jsx"
import PratontonTab from "../../components/layout/PratontonTab.jsx"
import TabMinggu from "../../components/TabMinggu.jsx"
import PasangMinbar from "../../components/PasangMinbar.jsx"
import BarisSolat from "../../components/ui/BarisSolat.jsx"
import Butang from "../../components/ui/Butang.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { Kumpulan, LencanaWaktu, TajukHari } from "../../components/ui/Kumpulan.jsx"
import TabBaris from "../../components/ui/TabBaris.jsx"
import { SkeSenarai } from "../../components/ui/Ske.jsx"
import IkonPegawai from "../pegawai/IkonPegawai.jsx"
import PilihBulan from "./PilihBulan.jsx"
import SayaGanti from "./SayaGanti.jsx"
import IsiJadual, { KadIsi } from "./IsiJadual.jsx"
import { useIsiJadual } from "./useIsiJadual.js"
import { useJadualSaya } from "./useJadualSaya.js"

const TAB = [
  { kunci: "hari", label: "Hari ini", ikon: Sun },
  { kunci: "jadual", label: "Jadual", ikon: ListChecks },
  { kunci: "rekod", label: "Rekod", ikon: ClipboardCheck },
]
const TAJUK = { hari: "Hari ini", jadual: "Jadual", rekod: "Rekod saya" }

/** Satu tugas: waktunya (yang sama digabungkan oleh `ikutHari`), tugas dalam warna dan ikon magnet, dan rakan bertugas. */
export function BarisTugas({ t, nama, tim }) {
  const { C } = useTheme()
  const rona = t.jenis !== "diganti" && ronaPegawai(nama, t.peranan, tim), [latar, teks] = rona ? C.rona[rona] : [C.bg, C.txt]
  return (
    <div style={{ padding: "13px 0", borderTop: `1px solid ${C.border}`, color: C.txt, overflowWrap: "anywhere" }}>
      <span style={{ display: "block", fontSize: 17, fontWeight: "700", lineHeight: 1.4, marginBottom: 6 }}>{t.waktu.length === 5 ? "Semua waktu" : t.waktu.join(", ")}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 12px", borderRadius: 12, background: latar, color: teks, border: `1px solid ${rona ? "transparent" : C.border}`, fontSize: 18, lineHeight: 1.35, fontWeight: "700" }}>{t.jenis !== "diganti" && <IkonPegawai jenis={jenisIkon(tim, nama, t.peranan) || t.peranan} saiz={26} />}<span>{ayatTugas(t)}</span></span>
      {ayatRakan(t) && <span style={{ display: "block", marginTop: 5, fontSize: 16, lineHeight: 1.4, color: C.txtMuted }}>{ayatRakan(t)}</span>}
    </div>
  )
}

function HariIni({ nama, saya, isi, kini, onTanda }) {
  const { C } = useTheme()
  const bulanIni = Object.values(isi).find(b => b.bulan === kini.iso.slice(0, 7))
  const semua = Object.values(isi).sort((a, b) => a.bulan.localeCompare(b.bulan)).flatMap(b => tugasSebulan(b.data, nama).map(t => ({ ...t, tim: timData(b.data) })))
  const ini = semua.filter(t => t.tarikh === kini.iso)
  const seterusnya = ikutHari(semua.filter(t => t.tarikh > kini.iso && t.jenis !== "diganti"))[0]
  const bertugas = ini.some(t => t.jenis !== "diganti")
  // Noja tiada giliran sendiri, jadi jadual yang dikunci awal tidak mempunyai tugas untuk dipaparkan sehingga bulannya bermula
  const siap = Object.values(isi).filter(b => b.bulan > kini.iso.slice(0, 7)).sort((a, b) => a.bulan.localeCompare(b.bulan))[0]
  if (!bulanIni && !seterusnya && siap) return <><SayaGanti nama={nama} isi={isi} onTanda={onTanda} /><KeadaanKosong ikon={CalendarDays} mesej={`Jadual ${labelDariBulan(siap.bulan).split(" ")[0]} sudah siap`} petunjuk={`Mulai ${formatTarikh(`${siap.bulan}-01`)}, butang "Saya ganti" akan muncul di sini. Jadual penuh ada dalam Papan.`} /></>
  if (!bulanIni && !seterusnya) return <><SayaGanti nama={nama} isi={isi} onTanda={onTanda} /><KeadaanKosong ikon={CalendarDays} mesej="Jadual belum tersedia" petunjuk={`Jadual ${labelDariBulan(kini.iso.slice(0, 7) < BULAN_MULA_RANCANGAN ? BULAN_MULA_RANCANGAN : kini.iso.slice(0, 7))} akan dipaparkan di sini selepas dimuktamadkan.`} /></>
  return <>
    <SayaGanti nama={nama} isi={isi} onTanda={onTanda} />
    {bulanIni && <section aria-label="Tugas hari ini">
      <TajukHari>{bertugas ? "Tugas anda hari ini" : "Anda tidak bertugas hari ini"}</TajukHari>
      {ini.length > 0 && <Kumpulan tonjol={bertugas}>{ikutHari(ini)[0].kumpulan.map(k => <BarisTugas key={k.id} t={k} nama={nama} tim={k.tim} />)}</Kumpulan>}
    </section>}
    {seterusnya && <section aria-label="Tugas seterusnya" style={{ marginTop: bulanIni ? 26 : 0 }}>
      <TajukHari>Seterusnya: {seterusnya.hari}, {formatTarikh(seterusnya.tarikh)}</TajukHari>
      <Kumpulan>{seterusnya.kumpulan.map(k => <BarisTugas key={k.id} t={k} nama={nama} tim={k.tim} />)}</Kumpulan>
    </section>}
    {!seterusnya && <p style={{ margin: "14px 2px 0", fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>{saya === "Noja" ? "Tiada waktu ganti selepas ini setakat jadual yang ada." : "Tiada tugas selepas ini dalam jadual yang ada."}</p>}
  </>
}

/** Tugas sendiri, seminggu pada satu masa; minggu semasa dibuka dahulu. */
function JadualSaya({ nama, bulan, kini }) {
  const { C } = useTheme()
  const minggu = mingguPaparan(bulan.data)
  const [ke, setKe] = useState(() => Math.max(0, minggu.findIndex(m => m.slots.some(s => s.tarikh === kini.iso))))
  const baris = tugasSebulan(bulan.data, nama), tim = timData(bulan.data)
  if (!baris.length) return <KeadaanKosong ikon={ListChecks} mesej="Tiada tugas bulan ini" petunjuk="Jika anda diminta menggantikan pegawai lain, waktunya akan dipaparkan di sini." />
  const jumlah = PERANAN.map(([p, l]) => [l, baris.filter(t => t.peranan === p && t.jenis !== "diganti").length]).filter(x => x[1])
  const tarikh = new Set((minggu[ke] || minggu[0]).slots.map(s => s.tarikh)), hari = ikutHari(baris.filter(t => tarikh.has(t.tarikh)))
  return <>
    <p style={{ margin: "0 2px 12px", fontSize: 16, lineHeight: 1.45, color: C.txt }}>{jumlah.map(([l, n]) => `${n} waktu ${l.toLowerCase()}`).join(" dan ") || "Tiada tugas"} bulan ini</p>
    <TabMinggu minggu={minggu} ke={ke} onKe={setKe} style={{ padding: 0 }} />
    {!hari.length && <p role="status" style={{ margin: "22px 2px 0", fontSize: 17, lineHeight: 1.45, color: C.txt }}>Anda tidak bertugas dalam minggu ini.</p>}
    {hari.map(h => (
      <section key={h.tarikh} style={{ marginTop: 20 }}>
        <TajukHari hariIni={h.tarikh === kini.iso}>{h.hari}, {formatTarikh(h.tarikh)}</TajukHari>
        <Kumpulan tonjol={h.tarikh === kini.iso}>{h.kumpulan.map(k => <BarisTugas key={k.id} t={k} nama={nama} tim={tim} />)}</Kumpulan>
      </section>
    ))}
  </>
}

/** Gambar papan sebulan, tekan untuk membesarkan. */
export function Papan({ bulan }) {
  const { C } = useTheme()
  const [papan, setPapan] = useState(null) // { bulan, poster } atau { bulan, gagal }
  const [buka, setBuka] = useState(false)
  useEffect(() => {
    let batal = false
    janaPapanPegawai({ bulan: bulan.bulan, data: bulan.data }).then(poster => { if (!batal) setPapan({ bulan, poster }) }, () => { if (!batal) setPapan({ bulan, gagal: true }) })
    return () => { batal = true }
  }, [bulan])
  const siap = papan?.bulan === bulan ? papan : null
  if (!siap) return <p role="status" style={{ fontSize: 16, color: C.txtMuted }}>Papan sedang disediakan…</p>
  if (siap.gagal) return <p role="alert" style={{ fontSize: 16, lineHeight: 1.45, color: C.danger }}>Papan tidak dapat dipaparkan. Semak sambungan internet, kemudian buka semula.</p>
  return <>
    <button type="button" onClick={() => setBuka(true)} aria-label="Besarkan papan" style={{ display: "block", width: "100%", padding: 0, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden", background: "white", cursor: "pointer" }}>
      <img src={siap.poster.dataUrl} alt={siap.poster.tajuk} style={{ display: "block", width: "100%" }} />
    </button>
    <Butang ikon={Maximize2} onClick={() => setBuka(true)} style={{ marginTop: 14 }}>Besarkan papan</Butang>
    {buka && <PratontonPoster poster={siap.poster} onTutup={() => setBuka(false)} />}
  </>
}

function RekodSaya({ nama, bulan, kini }) {
  const { C } = useTheme()
  const peranan = perananOrang(bulan.data, nama)
  const ganti = gantiBerkira(bulan.data, kini.iso).filter(x => x.asal === nama || x.pengganti === nama)
  const kecil = { display: "block", fontSize: 16, lineHeight: 1.45, color: C.txtMuted }
  const h2 = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "22px 0 8px" }
  // Hanya pegawai asal yang digalakkan memberi saguhati; penggantinya tidak diberi sebarang tuntutan
  const nota = x => x.kira === "belum" ? "Akan datang" : x.jenis === "saguhati" ? (x.asal === nama ? "Saguhati digalakkan" : "") : `${x.asal === nama ? "Anda" : x.asal} ${x.kira === "hadir" ? "sudah" : "belum"} ganti balik`
  return <>
    {peranan.map(([p, l]) => {
      const x = prestasi(bulan.data, p, kini.iso).find(y => y.nama === nama)
      return x && (
        <section key={p} aria-label={l}>
          <h2 style={h2}>{l}</h2>
          <Kumpulan><div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", color: C.txt }}>
            <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.5 }}>
              {x.waktu > 0 && <span style={{ display: "block", fontWeight: "700" }}>{x.hadir} daripada {x.waktu} waktu</span>}
              <span style={x.waktu > 0 ? kecil : { display: "block", fontWeight: "700" }}>Menggantikan {x.menggantikan} waktu</span>
            </span>
            {x.peratus !== null && <strong style={{ fontSize: 30, lineHeight: 1.1, fontWeight: "800" }}>{x.peratus}%</strong>}
          </div></Kumpulan>
        </section>
      )
    })}
    <h2 style={h2}>Penggantian</h2>
    {!ganti.length ? <p style={{ ...kecil, margin: "0 2px" }}>Tiada penggantian yang melibatkan anda bulan ini.</p> : (
      <Kumpulan>{ganti.map(x => (
        <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
          <LencanaWaktu besar waktu={x.waktu} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, overflowWrap: "anywhere" }}>
            <span style={{ display: "block", fontWeight: "700" }}>{x.asal === nama ? `${x.peranan} ${x.pengganti} ganti anda` : `Anda ganti ${x.peranan} ${x.asal}`}</span>
            <span style={kecil}>{x.hari}, {formatTarikh(x.tarikh)}</span>
            {nota(x) && <span style={kecil}>{nota(x)}</span>}
          </span>
        </div>
      ))}</Kumpulan>
    )}
    <p style={{ ...kecil, margin: "14px 2px 0" }}>Penggantian dikira setakat hari ini. Waktu yang sudah diganti balik dalam bulan yang sama dikira hadir.</p>
  </>
}

/** Pautan peribadi seorang imam, bilal atau noja: tugas sendiri, papan penuh dan rekod sendiri. Jadual yang sudah dikunci hanya boleh diubah melalui "Saya ganti"; Imam 1 dan Bilal 1 juga mengisi rancangan yang belum dikunci. */
export default function PortalSaya({ token, pin, nama }) {
  const { C } = useTheme()
  const { senarai, isi, id, setId, bulan, ralat, cuba, kini, tanda } = useJadualSaya(token, pin)
  const isian = useIsiJadual(token, pin), [mengisi, setMengisi] = useState(null) // bulan yang sedang diisi
  const [tab, setTab] = useState("hari"), [lihat, setLihat] = useState("saya") // Jadual: tugas sendiri atau papan penuh
  const { muat: muatIsian } = isian
  const tutupIsi = useCallback(() => { setMengisi(null); muatIsian(); cuba() }, [muatIsian, cuba])
  const tukar = t => { window.scrollTo(0, 0); setTab(t) }
  const sebelah = arah => TAB[TAB.findIndex(t => t.kunci === tab) + arah]
  const { bekas, landasan, jiran } = useLeretGelongsor({ kunci: tab, ada: arah => !!sebelah(arah), pindah: arah => tukar(sebelah(arah).kunci) })
  const terkini = Object.values(isi).sort((a, b) => a.bulan.localeCompare(b.bulan))[0]
  const jawatan = jawatanOrang(timData((bulan || terkini)?.data), nama)
  const sub = tab === "hari" ? `${nama} · ${hariDari(kini.iso)}, ${formatTarikh(kini.iso)}` : [nama, ...jawatan].join(" · ")
  const sedia = senarai && !ralat
  if (mengisi) return <IsiJadual bulan={mengisi} onSimpan={isian.simpan} onTutup={tutupIsi} />
  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column", background: C.bg, paddingBottom: RUANG_NAV, maxWidth: 600, margin: "0 auto", overflowX: "clip" }}>
      <div ref={bekas} style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div ref={landasan} style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
          <BarTajuk besar tajuk={TAJUK[tab]} sub={sub} />
          <div style={{ padding: "8px 20px 32px" }}>
            {tab === "hari" && <BarisSolat style={{ marginBottom: 20 }} />}
            {tab === "hari" && isian.senarai.map(b => <KadIsi key={b.id} bulan={b} onBuka={() => setMengisi(b)} />)}
            {ralat && <div role="alert" style={{ padding: 16, borderRadius: 16, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>{ralat}<div style={{ marginTop: 10 }}><Butang varian="bahayaHalus" onClick={cuba}>Cuba lagi</Butang></div></div>}
            {!senarai && !ralat && <SkeSenarai />}
            {sedia && tab === "hari" && <HariIni nama={nama} saya={jawatan[0]} isi={isi} kini={kini} onTanda={tanda} />}
            {sedia && tab !== "hari" && (!senarai.length ? <KeadaanKosong ikon={Users2} mesej="Belum ada jadual" petunjuk="Jadual akan dipaparkan di sini selepas dimuktamadkan." /> : <>
              <div style={{ marginBottom: 14 }}><PilihBulan senarai={senarai} nilai={id} onUbah={setId} /></div>
              {tab === "jadual" && <TabBaris besar label="Paparan jadual" aktif={lihat} onTukar={setLihat} tab={[{ kunci: "saya", label: "Tugas saya" }, { kunci: "papan", label: "Papan penuh" }]} style={{ margin: "0 0 16px" }} />}
              {!bulan ? <SkeSenarai /> : tab === "rekod" ? <RekodSaya nama={nama} bulan={bulan} kini={kini} /> : lihat === "saya" ? <JadualSaya key={id} nama={nama} bulan={bulan} kini={kini} /> : <Papan bulan={bulan} />}
            </>)}
          </div>
          {tab === "hari" && <PasangMinbar style={{ marginTop: -12, marginBottom: 16 }} />}
          {jiran && <PratontonTab gaya={{ ...jiran.gaya, top: jiran.atas, bottom: "auto", height: "100svh" }} tajuk={TAJUK[sebelah(jiran.arah).kunci]} sub={nama} />}
        </div>
      </div>
      <BottomNav besar aktif={tab} onTukar={tukar} senarai={TAB} label="Paparan pegawai" />
    </div>
  )
}

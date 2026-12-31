import { useCallback, useEffect, useRef, useState } from "react"
import { Check, PencilLine } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import { useLintang } from "../../hooks/useLintang.js"
import { useSkrinLebar } from "../../hooks/useSkrinLebar.js"
import { ayatSasaran, mingguPaparan, semuaSlot, senaraiBertindih } from "../../biro/pegawai.js"
import { tindihTidakDapat } from "../../biro/tidakDapat.js"
import { gabung, hariLengkap, ubahan } from "../../biro/isiJadual.js"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import BannerSimpan from "../../components/BannerSimpan.jsx"
import BarTajuk, { ButangTajuk } from "../../components/layout/BarTajuk.jsx"
import Butang from "../../components/ui/Butang.jsx"
import { Kumpulan, TajukHari } from "../../components/ui/Kumpulan.jsx"
import PapanIsi from "../pegawai/PapanIsi.jsx"
import TabMinggu from "../../components/TabMinggu.jsx"

const TUNGGU = 1200 // simpan sendiri selepas pengguna berhenti menekan
const sebut = peranan => peranan.join(" dan ")

/** Kad dalam Hari ini: bulan yang menunggu diisi. */
export function KadIsi({ bulan, onBuka }) {
  const { C } = useTheme()
  const { siap, jumlah } = hariLengkap(bulan.data, bulan.peranan), sudah = bulan.peranan.every(p => bulan.data.siap?.[p])
  return (
    <section aria-label={`Isi jadual ${bulan.label}`} style={{ marginBottom: 26 }}>
      <TajukHari>Jadual {bulan.label}</TajukHari>
      <Kumpulan tonjol={!sudah} style={{ padding: 14, color: C.txt }}>
        <p style={{ margin: "0 0 12px", fontSize: 17, lineHeight: 1.45 }}>{sudah ? `Bahagian ${sebut(bulan.peranan)} sudah siap dan kelihatan di pautan pegawai lain. Biro Pendidikan akan mengunci jadual apabila imam dan bilal lengkap.` : bulan.peranan.some(p => bulan.data.pernahSiap?.[p] && !bulan.data.siap?.[p]) ? `Bahagian ${sebut(bulan.peranan)} sedang dibetulkan dan tidak kelihatan kepada pegawai lain. Tandakan siap semula apabila selesai.` : `Bahagian ${sebut(bulan.peranan)}: ${siap} daripada ${jumlah} hari sudah diisi.`}</p>
        <Butang varian={sudah ? "sekunder" : "utama"} ikon={PencilLine} onClick={onBuka}>{sudah ? "Lihat atau ubah" : `Isi jadual ${sebut(bulan.peranan)}`}</Butang>
      </Kumpulan>
    </section>
  )
}

/** Papan untuk Imam 1 (imam) atau Bilal 1 (bilal). Susunan rakan dipaparkan tetapi tidak boleh diubah.
 *  Disimpan sendiri: hanya kotak yang berubah dihantar, dan kerja rakan yang terkini digabungkan ke dalam skrin. */
export default function IsiJadual({ bulan, onSimpan, onTutup }) {
  const { C } = useTheme()
  const { notis, sahkan } = useUi()
  const { peranan } = bulan, hanya = peranan.length === 1 ? peranan[0] : undefined
  const [data, setData] = useState(bulan.data)
  const [tersimpan, setTersimpan] = useState(bulan.data) // versi pelayan yang terakhir diterima
  const [tidakDapat, setTidakDapat] = useState(bulan.tidakDapat || [])
  const [lalu, setLalu] = useState([])
  const [mingguKe, setMingguKe] = useState(0)
  const [status, setStatus] = useState("ok") // ok | menyimpan | gagal
  const skrinLebar = useSkrinLebar(), lintang = useLintang(true)
  const kini = useRef(bulan.data), asas = useRef(bulan.data), giliran = useRef(Promise.resolve("ok"))
  const tetap = useCallback(d => { kini.current = d; setData(d) }, [])

  /** Hantar perubahan satu demi satu; pulangkan status pelayan. */
  const hantar = useCallback((siap = false) => {
    giliran.current = giliran.current.then(async () => {
      const dihantar = kini.current, isi = ubahan(asas.current, dihantar, peranan)
      if (!siap && !Object.keys(isi).length) return "ok"
      setStatus("menyimpan")
      const r = await onSimpan(bulan.id, isi, siap)
      if (r.bulan) {
        asas.current = r.bulan.data
        setTersimpan(r.bulan.data)
        setTidakDapat(r.bulan.tidakDapat || [])
        tetap(gabung(dihantar, kini.current, r.bulan.data))
      }
      setStatus(r.bulan ? "ok" : "gagal")
      if (r.status === "tidak_dapat" && !siap) notis("Ada pegawai yang baru menanda tidak dapat bertugas. Namanya tidak diletakkan pada waktu itu.")
      if (r.status === "dikunci" || r.status === "tidak_boleh") {
        notis(r.status === "dikunci" ? "Jadual ini sudah dikunci oleh Biro Pendidikan dan tidak boleh diubah lagi." : "Jadual ini tidak boleh diubah. Hubungi Biro Pendidikan.")
        onTutup()
      }
      return r.status
    })
    return giliran.current
  }, [bulan.id, peranan, onSimpan, onTutup, notis, tetap])

  const belum = Object.keys(ubahan(tersimpan, data, peranan)).length > 0
  useEffect(() => {
    if (!belum) return undefined
    const t = setTimeout(hantar, TUNGGU)
    return () => clearTimeout(t)
  }, [data, belum, hantar])
  // Telefon dikunci atau bertukar aplikasi: simpan serta-merta. Talian pulih: cuba semula.
  useEffect(() => {
    const sorok = () => { if (document.visibilityState === "hidden") hantar() }, pulih = () => hantar()
    document.addEventListener("visibilitychange", sorok); window.addEventListener("online", pulih)
    return () => { document.removeEventListener("visibilitychange", sorok); window.removeEventListener("online", pulih) }
  }, [hantar])

  async function tutup() {
    const s = await hantar()
    if (s === "gagal" && !(await sahkan({ tajuk: "Tutup tanpa simpan?", mesej: "Perubahan terakhir belum disimpan kerana sambungan internet bermasalah.", labelYa: "Tutup", bahaya: true }))) return
    if (s !== "dikunci" && s !== "tidak_boleh") onTutup()
  }
  useKembaliSistem(true, tutup)

  function isi(senarai, p) {
    const nama = new Map(senarai.map(x => [x.id, x.nama])), dulu = kini.current, baru = structuredClone(dulu)
    for (const s of semuaSlot(baru)) if (nama.has(s.id)) s[p] = nama.get(s.id)
    setLalu(l => [...l.slice(-49), dulu])
    tetap(baru)
  }
  // Undur bahagian sendiri sahaja: susunan rakan mungkin sudah berubah sejak itu
  function undur() {
    const dulu = new Map(semuaSlot(lalu[lalu.length - 1]).map(s => [s.id, s])), baru = structuredClone(kini.current)
    for (const s of semuaSlot(baru)) for (const p of peranan) s[p] = dulu.get(s.id)[p]
    setLalu(l => l.slice(0, -1))
    tetap(baru)
  }

  async function tandaSiap() {
    if (halangan.length) return notis("Tukar dahulu nama pegawai yang tidak dapat bertugas.")
    const tindih = senaraiBertindih(data), lebih = tindih.length - 5
    if (tindih.length && !(await sahkan({ tajuk: "Nama imam dan bilal sama", mesej: `${tindih.slice(0, 5).join("; ")}${lebih > 0 ? `; dan ${lebih} hari lagi` : ""}. Tandakan siap juga?`, labelYa: "Tandakan siap" }))) return
    const s = await hantar(true)
    if (s === "ok") notis("Ditanda siap. Pegawai lain kini boleh melihatnya.", "ok")
    else if (s === "tidak_dapat") notis("Ada pegawai yang tidak dapat bertugas pada waktunya. Semak semula, kemudian tandakan siap.")
    else if (s === "belum_lengkap") notis("Masih ada waktu yang belum diisi.")
  }

  const minggu = mingguPaparan(data), { siap, jumlah } = hariLengkap(data, peranan), penuh = siap === jumlah, sudah = !belum && peranan.every(p => data.siap?.[p])
  const tindih = senaraiBertindih(data), halangan = tindihTidakDapat(data, tidakDapat, peranan)
  return (
    <div data-tiada-leret style={{ height: "100svh", display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg, maxWidth: skrinLebar ? undefined : 600, margin: "0 auto" }}>
      <BarTajuk tajuk={bulan.label} onKembali={tutup} amaran={status === "gagal"} sub={status === "gagal" ? "Belum disimpan" : status === "menyimpan" || belum ? "Menyimpan…" : `Isi ${sebut(peranan)} · Disimpan`}
        kanan={!skrinLebar && <ButangTajuk aria-label="Pusing: isi melintang" onClick={lintang.masuk}>Pusing</ButangTajuk>} />
      <BannerSimpan status={status === "gagal" ? { jenis: "ralat" } : null} onCubaLagi={() => hantar()} />
      <PapanIsi portal hanya={hanya} data={data} tidakDapat={tidakDapat} mingguKe={mingguKe} onMinggu={setMingguKe} hariIni={sekarangMalaysia().iso} onIsi={isi} onUndur={undur} bolehUndur={lalu.length > 0} lintang={lintang}
        tabMinggu={<TabMinggu minggu={minggu} ke={mingguKe} onKe={setMingguKe} />}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <p style={{ flex: 1, margin: 0, fontSize: 14, lineHeight: 1.35, color: C.txtMuted }}><strong style={{ color: C.txt }}>{sudah ? "Sudah ditanda siap" : `${siap} daripada ${jumlah} hari siap`}</strong>{skrinLebar ? <><br />{ayatSasaran(data)}</> : !penuh && ` · ${ayatSasaran(data, true)}`}</p>
          {penuh && !sudah && <Butang saiz="sm" ikon={Check} penuh={false} disabled={status === "menyimpan"} onClick={tandaSiap} style={{ flexShrink: 0, fontSize: 15 }}>Tandakan siap</Butang>}
        </div>
        {halangan.length > 0 && <p role="status" style={{ margin: "8px 0 0", padding: "8px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 15, lineHeight: 1.45 }}>Perlu ditukar, tidak dapat bertugas: {halangan.slice(0, 5).join("; ")}{halangan.length > 5 && `; dan ${halangan.length - 5} hari lagi`}.</p>}
        {tindih.length > 0 && <p role="status" style={{ margin: "8px 0 0", padding: "8px 12px", borderRadius: 14, background: C.warningLt, color: C.warningTxt, fontSize: 15, lineHeight: 1.45 }}>Nama imam dan bilal sama: {tindih.slice(0, 5).join("; ")}{tindih.length > 5 && `; dan ${tindih.length - 5} hari lagi`}.</p>}
      </PapanIsi>
    </div>
  )
}

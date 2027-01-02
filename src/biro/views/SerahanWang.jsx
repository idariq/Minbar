import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown, ChevronUp } from "lucide-react"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import Butang from "../../components/ui/Butang.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import { isninAhad, kiraLejar, terimaanKosong } from "../lejar.js"
import { labelDariBulan } from "../kosong.js"
import { rm, tarikhPanjang } from "../ringkasan.js"
import { belumDiterima, cukupHingga, hariTarikh, hinggaLalai, kiraSerahan, liputiSerahan, masaSah, mulaCadangan, programPengerusi, slotSerahan, terapTambahan, terimaBawaan } from "../serahan.js"
import { getNamaProgram } from "../program.js"
import { sebutSlot } from "../slot.js"
import { formatTarikh, hariDari, tambahHari } from "../tarikh.js"
import { sekarangMalaysia } from "../waktuSolat.js"
import { supabase } from "../../supabase.js"
import KarouselHari from "./KarouselHari.jsx"
import TambahanWang from "./TambahanWang.jsx"

const KUNCI_LIHAT = "minbar_tambahan_dilihat"
const sudahLihat = () => { try { return JSON.parse(localStorage.getItem(KUNCI_LIHAT)) || [] } catch { return [] } }
const julatHari = (a, b) => (a === b ? formatTarikh(a) : `${formatTarikh(a)} hingga ${formatTarikh(b)}`)
/** Nama tambahan yang belum diterima wangnya; serahan lama tidak diketahui kuliahnya. */
const namaTambahan = x => (!x.slot ? "Tambahan kuliah" : x.slot.programRasmi ? getNamaProgram(x.slot) : x.slot.penceramah || getNamaProgram(x.slot))
const hariTambahan = x => julatHari(x.iso, x.hingga || x.iso)

const anjakBulan = (bulan, n) => { const d = new Date(+bulan.slice(0, 4), +bulan.slice(5) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` }
const akhirBulan = bulan => `${bulan}-${new Date(+bulan.slice(0, 4), +bulan.slice(5), 0).getDate()}`

/** Muat bulan sebelum dan selepas supaya serahan boleh merentas bulan. Jika gagal, serahan tetap boleh dibuat dalam bulan ini. */
async function muatJiran(bulanList, data, bulan) {
  const ambil = async b => {
    const r = (bulanList || []).find(x => x.bulan === b)
    if (!r) return null
    const had = new Promise(s => setTimeout(() => s({ error: true }), 6000))
    const { data: d, error } = await Promise.race([supabase.from("biro_bulan").select("data").eq("id", r.id).single(), had])
    return error || !d ? { gagal: true } : { bulan: b, data: d.data }
  }
  const depan = anjakBulan(bulan, 1), nama = labelDariBulan(depan)
  const [lepas, hadapan] = await Promise.all([terimaBawaan(data, bulan) ? ambil(anjakBulan(bulan, -1)) : null, ambil(depan)].map(x => Promise.resolve(x).catch(() => ({ gagal: true }))))
  const boleh = hadapan?.data && terimaBawaan(hadapan.data, depan)
  return {
    lalu: lepas?.data?.terimaan || [], hadapan: boleh ? hadapan : null,
    nota: boleh ? "" : !hadapan ? `Jadual ${nama} belum dijana.` : hadapan.gagal ? `Jadual ${nama} tidak dapat dimuatkan. Semak talian.` : `Untuk ${nama}, buka bulan itu dan rekod serahan di sana.`,
  }
}

/** Skrin serahan wang; bulan sebelah dimuatkan dahulu (tidak perlu jika hanya mengesahkan terimaan sedia ada). */
export default function SerahanWang(p) {
  const { C } = useTheme()
  const [jiran, setJiran] = useState(() => (p.terimaId ? { lalu: [], hadapan: null, nota: "" } : null))
  const [mula] = useState(p)
  useEffect(() => {
    if (mula.terimaId) return
    let hidup = true
    muatJiran(mula.bulanList, mula.data, mula.bulan).then(j => { if (hidup) setJiran(j) })
    return () => { hidup = false }
  }, [mula])
  if (jiran) return <Skrin {...p} jiran={jiran} />
  return <div role="dialog" aria-modal="true" aria-label="Serahan wang" style={{ position: "fixed", inset: 0, zIndex: 210, background: C.bg, color: C.txt }}>
    <BarTajuk tajuk="Serahan wang" sub={p.data.masjid || "Bendahari kepada Biro Pendidikan"} onKembali={p.onTutup} />
    <p role="status" style={{ textAlign: "center", padding: 32, fontSize: 17, fontWeight: "600" }}>Memuatkan jadual…</p>
  </div>
}

/** Skrin penuh untuk ditunjukkan kepada bendahari: jumlah dikira dari slot mula hingga hari yang ditekan, kemudian "Sahkan".
 *  `mulaId` = slot yang ditekan (pilihan). `terimaId` = terimaan sedia ada yang hanya perlu disahkan. */
function Skrin({ data, bulan, jiran, kemas, penceramahList = [], mulaId, terimaId, onTutup, statusSimpan, teksSimpan }) {
  const { C } = useTheme()
  const hariIni = sekarangMalaysia().iso
  const { hadapan, lalu, nota: notaHadapan } = jiran
  const senarai = slotSerahan(data, bulan, hadapan)
  const asal = (data.terimaan || []).find(t => t.id === terimaId)
  // Program yang ditambah selepas wang hari itu diserahkan: tanya dahulu wang ini untuk apa
  const [semuaBelum] = useState(() => belumDiterima(data, bulan, { hadapan, lalu }))
  const belum = !asal && semuaBelum.item.length && (!mulaId || semuaBelum.item.some(x => x.slot?.id === mulaId)) ? semuaBelum : null
  const [pilihan, setUntuk] = useState("tambahan")   // tambahan | seterusnya | semua
  const [mula, setMula] = useState(() => (belum ? null : mulaId) || mulaCadangan([...lalu, ...(data.terimaan || [])], hariIni.slice(0, 7) > bulan ? [] : senarai, hariIni))
  const [hingga, setHingga] = useState(() => hinggaLalai(senarai, mula))
  const [taip, setTaip] = useState(() => (asal || mula || belum ? null : ""))   // null = jumlah dikira; teks = jumlah lain
  const [id] = useState(() => terimaId || terimaanKosong().id)
  // Bulan hadapan dibuka awal: tarikh terima tetap hari ini; bulan lepas: hari terakhir bulan itu
  const [tarikh, setTarikh] = useState(() => asal?.tarikh || (hariIni.slice(0, 7) > bulan ? akhirBulan(bulan) : hariIni))
  const [tukarMula, setTukarMula] = useState(false)
  const [kiraBuka, setKiraBuka] = useState(false)
  const [diterima, setDiterima] = useState({ item: [], seterusnya: true })
  const [siap, setSiap] = useState(null)   // rekod yang baru disimpan
  const refAkar = useRef(null), refTatal = useRef(null), refTajuk = useRef(null)
  // Ruang kerja "Tambahan wang": null = skrin serahan; "" = senarai sebab
  const [ruang, setRuang] = useState(null)
  const pengerusi = programPengerusi(data, bulan, hariIni)
  const [lihat, setLihat] = useState(sudahLihat)
  const adaDot = pengerusi.some(x => x.dekat && !lihat.includes(x.slot.id))
  function bukaRuang() {
    const baru = [...new Set([...lihat, ...pengerusi.filter(x => x.dekat).map(x => x.slot.id)])].slice(-50)
    setLihat(baru); setRuang("")
    try { localStorage.setItem(KUNCI_LIHAT, JSON.stringify(baru)) } catch { /* mod peribadi: dot muncul semula kemudian */ }
  }
  const kembali = () => (siap || ruang === null ? onTutup() : setRuang(ruang ? "" : null))
  useKembaliSistem(true, kembali)
  const refTutup = useRef(kembali)
  useEffect(() => { refTutup.current = kembali })
  useEffect(() => { refTatal.current.scrollTop = 0 }, [ruang])
  useEffect(() => {
    const dahulu = document.activeElement
    const tekan = e => {
      if (refAkar.current.querySelector("[role=dialog]")) return // senarai pilihan sedang terbuka
      if (e.key === "Escape") return refTutup.current()
      if (e.key !== "Tab") return
      const f = [...refAkar.current.querySelectorAll("button:not(:disabled), input")]
      const i = f.indexOf(document.activeElement)
      if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus() }
    }
    document.addEventListener("keydown", tekan)
    return () => { document.removeEventListener("keydown", tekan); dahulu?.focus?.({ preventScroll: true }) }
  }, [])
  useEffect(() => { refTajuk.current?.focus({ preventScroll: true }) }, [siap])

  const untuk = belum ? pilihan : "seterusnya", tambahanSahaja = untuk === "tambahan"
  const iMula = tambahanSahaja ? -1 : senarai.findIndex(x => x.slot.id === mula)
  const kSeterusnya = kiraSerahan(data, bulan, mula, hingga, { hadapan, lalu })
  const k = (() => {
    const asas = tambahanSahaja ? { ...kSeterusnya, dalam: [], hari: [], kos: 0, bertindih: null } : kSeterusnya
    const idDalam = new Set(asas.dalam.map(x => x.slot.id)), ada = semuaBelum.item.filter(x => !idDalam.has(x.slot?.id))
    if (untuk === "seterusnya") return { ...asas, tambahan: [], tinggal: ada, kosTambahan: 0 }
    const kosTambahan = ada.reduce((a, x) => a + x.kos, 0)
    const ganti = tambahanSahaja ? belum.ganti : Math.min(belum.ganti, asas.ganti)
    return { ...asas, tambahan: ada, tinggal: [], kosTambahan, ganti, jumlah: asas.kos + kosTambahan + ganti, bakiBebas: Math.max(0, belum.kos - belum.kurang) }
  })()
  const jumlah = asal ? Number(asal.jumlah) || 0 : taip === null ? k.jumlah : Number(taip) || 0
  const lain = taip !== null
  const akhir = lain ? cukupHingga(tambahanSahaja ? [] : senarai, mula, jumlah - k.ganti - k.kosTambahan) : null
  const isoMula = iMula < 0 ? "" : senarai[iMula].iso
  const had = akhirBulan(hadapan?.bulan || bulan)
  // Kos setiap hari; pada hari mula hanya kuliah dari slot mula dikira
  const kosHari = {}
  senarai.forEach((x, i) => { if (tukarMula || i >= iMula) kosHari[x.iso] = (kosHari[x.iso] || 0) + x.kos })
  // Dari minggu hari mula (atau awal bulan apabila menukar hari mula) hingga hujung bulan seterusnya jika ada
  const minggu = []
  for (let m = isninAhad(tukarMula ? `${bulan}-01` : isoMula || `${bulan}-01`).isnin; m <= had; m = tambahHari(m, 7)) minggu.push(m)

  function pilihHari(iso) {
    if (!tukarMula) return setHingga(iso)
    const baru = senarai.find(x => x.iso === iso).slot.id
    setMula(baru); setHingga(hinggaLalai(senarai, baru)); setTukarMula(false)
  }
  function simpan(sah) {
    const disahkan = sah ? new Date().toISOString() : undefined
    const tutupPada = lain ? akhir?.iso : hingga
    const dalam = !lain ? k.dalam : akhir ? senarai.slice(iMula, senarai.findIndex(x => x.slot.id === akhir.slot.id) + 1) : []
    const ganti = Math.min(jumlah, k.ganti), sisa = Math.max(0, k.kosTambahan - (jumlah - ganti))
    const diterima = k.tambahan.length && jumlah > ganti ? k.tambahan : []
    const julat = iMula >= 0 && tutupPada ? { mula: senarai[iMula].iso, hingga: tutupPada }
      : diterima.length ? { mula: diterima[0].iso, hingga: diterima.map(x => x.hingga || x.iso).sort().at(-1) } : null
    const rekod = asal ? { ...asal, disahkan } : { ...terimaanKosong(tarikh), id, jumlah, ...(julat ? { ...julat, liputi: liputiSerahan({ dalam, senarai, mula: julat.mula, item: diterima, tinggal: k.tinggal, ganti, sisa }) } : {}), ...(sah ? { disahkan } : {}) }
    setDiterima({ item: diterima, seterusnya: dalam.length > 0 })
    kemas(d => { d.terimaan = [...(d.terimaan || []).filter(t => t.id !== rekod.id), rekod].sort((x, y) => (x.tarikh || "").localeCompare(y.tarikh || "")) })
    setSiap(rekod)
  }

  function simpanTambahan(t, sah) {
    const butir = { ...t, rekod: { ...terimaanKosong(tarikh), id, ...t.rekod, ...(sah ? { disahkan: new Date().toISOString() } : {}) } }
    kemas(d => { terapTambahan(d, bulan, butir, { hadapan, lalu }) })
    setDiterima({ item: [], seterusnya: false })
    setSiap(butir.rekod)
  }

  const kad = { background: C.rona.hijau[0], border: "4px solid white", borderRadius: 26, padding: "16px 18px 18px", textAlign: "center", boxShadow: "0 6px 16px rgba(15,35,64,0.22)" }
  const besar = { fontSize: 54, fontWeight: "800", letterSpacing: "-0.03em", lineHeight: 1.15, fontVariantNumeric: "tabular-nums", color: C.rona.hijau[1] }
  const nota = { margin: "12px 0 0", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  const butang = { minHeight: 54, borderRadius: 18, fontSize: 17 }
  const baris = (kiri, kanan, tebal, panjang) => (
    <div key={kiri} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", fontSize: tebal ? 18 : 16, fontWeight: tebal ? "800" : "500", lineHeight: 1.35, borderTop: `1px solid ${C.border}`, color: C.txt }}>
      <span>{kiri}</span><span style={{ fontWeight: tebal ? "800" : "700", textAlign: "right", whiteSpace: panjang ? "normal" : "nowrap", fontVariantNumeric: "tabular-nums" }}>{kanan}</span>
    </div>
  )
  const pautan = { minHeight: 46, minWidth: 46, border: "none", background: "none", padding: 0, color: C.navyTxt, fontSize: 15, fontWeight: "700", fontFamily: "inherit", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }
  const teksMula = iMula < 0 ? "" : [hariTarikh(isoMula), senarai[iMula].slot.waktu !== hariDari(isoMula) && senarai[iMula].slot.waktu].filter(Boolean).join(", ")

  const lejar = siap ? kiraLejar(data, bulan) : null
  return (
    <div ref={refAkar} role="dialog" aria-modal="true" aria-label="Serahan wang" style={{ position: "fixed", inset: 0, zIndex: 210, background: C.bg, color: C.txt, display: "flex", flexDirection: "column" }}>
      <BarTajuk tajuk={ruang === null || siap ? "Serahan wang" : "Tambahan wang"} sub={data.masjid || "Bendahari kepada Biro Pendidikan"} onKembali={kembali} />
      <div ref={refTatal} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 20px 24px" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          {!siap && ruang !== null ? <TambahanWang {...{ data, bulan, hariIni, pengerusi, penceramahList }} jenis={ruang} onJenis={setRuang} onSimpan={simpanTambahan} /> : siap ? (
            <section style={{ ...kad, padding: "26px 20px" }}>
              {siap.disahkan && <span aria-hidden="true" style={{ width: 92, height: 92, margin: "0 auto 12px", borderRadius: "50%", border: "7px solid white", background: C.hijauPadat, color: "white", display: "grid", placeItems: "center", boxShadow: "0 4px 8px rgba(15,35,64,0.25)" }}><Check size={52} strokeWidth={3.5} /></span>}
              <h2 ref={refTajuk} tabIndex={-1} style={{ fontSize: 25, fontWeight: "800", lineHeight: 1.3, outline: "none" }}>{siap.disahkan ? "Sudah disahkan" : "Sudah direkod"}</h2>
              <div style={besar}>{rm(siap.jumlah)}</div>
              <div style={{ fontSize: 16, fontWeight: "600", lineHeight: 1.5 }}>{siap.disahkan ? `Bendahari, ${masaSah(siap.disahkan)}` : "Belum disahkan oleh bendahari"}</div>
            </section>
          ) : (
            <section style={kad}>
              <h2 ref={refTajuk} tabIndex={-1} style={{ fontSize: 17, fontWeight: "700", outline: "none" }}>Jumlah diserahkan</h2>
              <div aria-live="polite" style={besar}>{rm(jumlah)}</div>
              <div style={{ fontSize: 16, fontWeight: "600" }}>{hariDari(tarikh) && `${hariDari(tarikh)}, `}{tarikhPanjang(tarikh)}</div>
            </section>
          )}

          {!siap && ruang !== null ? null : siap ? (<>
            <Kumpulan style={{ marginTop: 16 }}>
              {baris(lejar.bersih < 0 ? "Tuntutan yang masih ada" : "Duit di tangan sekarang", rm(Math.abs(lejar.bersih)), true)}
              {siap.tambahan && baris("Untuk", siap.nota, false, true)}
              {diterima.item.map(x => baris(`Untuk ${namaTambahan(x)}`, hariTambahan(x)))}
              {siap.hingga && diterima.seterusnya && baris("Untuk kuliah", julatHari(siap.mula, siap.hingga))}
            </Kumpulan>
            {siap.hingga > akhirBulan(bulan) && <p style={nota}>Bahagian untuk {labelDariBulan(hadapan.bulan)} dibawa ke bulan itu secara automatik.</p>}
            <p role="status" style={{ ...nota, textAlign: "center", ...(statusSimpan ? { color: C.warningTxt, fontWeight: "700" } : {}) }}>{statusSimpan ? "Belum tersimpan. Tekan Selesai, kemudian cuba simpan semula." : teksSimpan}</p>
            <Butang onClick={onTutup} style={{ ...butang, marginTop: 16 }}>Selesai</Butang>
          </>) : (<>
            {belum && (
              <section style={{ margin: "16px -6px 0", padding: "14px 14px 16px", borderRadius: 20, background: C.card, border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
                <h3 id="untuk-apa" style={{ fontSize: 18, fontWeight: "800", lineHeight: 1.3 }}>Wang ini untuk apa?</h3>
                <p style={{ fontSize: 15, lineHeight: 1.4, color: C.txtMuted, margin: "2px 0 12px" }}>Wang untuk {belum.item.map(x => namaTambahan(x)).join(", ")} belum diterima.</p>
                <div role="group" aria-labelledby="untuk-apa" style={{ display: "grid", gap: 8 }}>
                  {(mula ? ["tambahan", "seterusnya", "semua"] : ["tambahan"]).map(v => {
                    const aktif = untuk === v, seterusnya = kSeterusnya.kos + (v === "semua" ? 0 : kSeterusnya.ganti), ada = belum.item.filter(x => !kSeterusnya.dalam.some(d => d.slot.id === x.slot?.id))
                    const [nama, hari, wang] = v === "tambahan" ? [belum.item.length === 1 ? `${namaTambahan(belum.item[0])} sahaja` : "Tambahan ini sahaja", belum.item.map(hariTambahan).join(", "), belum.kos + belum.ganti]
                      : v === "seterusnya" ? ["Kuliah seterusnya", julatHari(senarai.find(x => x.slot.id === mula).iso, hingga), seterusnya]
                      : ["Kedua-duanya", "", seterusnya + ada.reduce((a, x) => a + x.kos, 0) + Math.min(belum.ganti, kSeterusnya.ganti)]
                    return (
                      <button key={v} type="button" aria-pressed={aktif} onClick={() => { setUntuk(v); setTukarMula(false); setTaip(null) }}
                        style={{ minHeight: 60, padding: "10px 14px", borderRadius: 16, border: `2px solid ${aktif ? C.hijauPadat : C.border}`, background: aktif ? C.rona.hijau[0] : C.card, color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
                        <span aria-hidden="true" style={{ flexShrink: 0, width: 26, height: 26, borderRadius: "50%", display: "grid", placeItems: "center", border: `2px solid ${aktif ? C.hijauPadat : C.txtMuted}`, background: aktif ? C.hijauPadat : "transparent", color: "white" }}>{aktif && <Check size={17} strokeWidth={3.5} />}</span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.3 }}>{nama}</span>
                          {hari && <span style={{ display: "block", fontSize: 14, lineHeight: 1.4, color: C.txtMuted }}>{hari}</span>}
                        </span>
                        <span style={{ fontSize: 17, fontWeight: "800", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{rm(wang)}</span>
                      </button>
                    )
                  })}
                </div>
              </section>
            )}
            {!asal && iMula >= 0 && !lain && (
              <section style={{ margin: "16px -6px 0", padding: "14px 8px 8px", borderRadius: 20, background: C.card, border: `1px solid ${C.border}`, boxShadow: C.shadow }}>
                <div style={{ padding: "0 8px 10px" }}>
                  <h3 style={{ fontSize: 18, fontWeight: "800", lineHeight: 1.3 }}>{tukarMula ? "Mula hari mana?" : "Hingga hari mana?"}</h3>
                  <p style={{ fontSize: 15, lineHeight: 1.4, color: C.txtMuted, marginTop: 2 }}>{tukarMula ? "Tekan hari pertama wang ini digunakan." : `Mula ${teksMula}. Tekan hari terakhir.`}</p>
                </div>
                <KarouselHari key={`${tukarMula}${mula}`} minggu={minggu} tunjuk={isoMula} nota={notaHadapan} mula={isoMula} hingga={tukarMula ? "" : hingga} kos={kosHari} onPilih={pilihHari}
                  boleh={iso => iso >= `${bulan}-01` && iso <= had && (tukarMula ? !!kosHari[iso] : iso >= isoMula)} />
                <div style={{ padding: "4px 8px 0" }}>
                  <button type="button" onClick={() => setTukarMula(v => !v)} style={pautan}>{tukarMula ? "Batal" : "Tukar hari mula"}</button>
                </div>
              </section>
            )}
            {!asal && lain && (
              <div style={{ marginTop: 16 }}>
                <Medan label="Berapa bendahari beri? (RM)" inputMode="numeric" value={taip} onChange={e => setTaip(e.target.value.replace(/\D/g, "").slice(0, 6))} jarak={0} style={{ minHeight: 64, fontSize: 28, fontWeight: 800, borderRadius: 18 }} />
                {iMula >= 0 && <p style={{ ...nota, marginTop: 8 }}>Mula {teksMula}.</p>}
                {jumlah > 0 && k.tambahan.length > 0 && jumlah < k.ganti + k.kosTambahan && <p aria-live="polite" style={{ ...nota, fontSize: 16, fontWeight: "600", color: C.txt }}>Masih kurang RM {k.ganti + k.kosTambahan - jumlah} untuk {k.tambahan.map(namaTambahan).join(", ")}.</p>}
                {jumlah > 0 && iMula >= 0 && (!k.tambahan.length || jumlah >= k.ganti + k.kosTambahan) && <p aria-live="polite" style={{ ...nota, fontSize: 16, fontWeight: "600", color: C.txt }}>
                  {k.ganti > 0 && `RM ${Math.min(jumlah, k.ganti)} ganti wang sendiri. `}
                  {akhir ? `Cukup hingga ${sebutSlot(akhir.slot, hariTarikh(akhir.iso), penceramahList)}.` : jumlah < k.ganti ? `Masih kurang RM ${k.ganti - jumlah} untuk ganti.` : "Tiada lebihan untuk kuliah seterusnya."}
                </p>}
              </div>
            )}
            {!asal && !lain && (<>
              {k.ganti > 0 && <p style={{ ...nota, fontSize: 16, fontWeight: "600", color: C.txt }}>Termasuk RM {k.ganti} ganti wang sendiri.</p>}
              <button type="button" aria-expanded={kiraBuka} onClick={() => setKiraBuka(v => !v)} style={{ ...pautan, marginTop: 4 }}>Lihat kiraan {kiraBuka ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}</button>
              {kiraBuka && <Kumpulan>
                {k.tambahan.map(x => baris(`${namaTambahan(x)} (${hariTambahan(x)})`, rm(x.kos)))}
                {k.hari.map(h => baris(`${hariTarikh(h.iso)} (${h.bil} kuliah)`, rm(h.kos)))}
                {k.ganti > 0 && baris("Ganti wang sendiri", rm(k.ganti))}
                {baris("Jumlah", rm(k.jumlah), true)}
              </Kumpulan>}
            </>)}
            {k.bertindih && !asal && <p style={{ ...nota, color: C.warningTxt, fontWeight: "700" }}>Serahan {formatTarikh(k.bertindih.tarikh)} (RM {k.bertindih.jumlah}) sudah meliputi hingga {hariTarikh(k.bertindih.hingga)}. Semak tarikh mula.</p>}
            {k.bakiBebas > 0 && !asal && <p style={nota}>Masih ada RM {k.bakiBebas} di tangan daripada serahan sebelum ini. Tidak ditolak daripada jumlah di atas.</p>}
            <Butang disabled={!jumlah || !tarikh || tukarMula} onClick={() => simpan(true)} style={{ minHeight: 70, borderRadius: 20, fontSize: 22, fontWeight: "800", marginTop: 18, background: C.hijauPadat }}>Sahkan {rm(jumlah)}</Butang>
            {!asal && <>
              {(iMula >= 0 || k.tambahan.length > 0) && <Butang varian="sekunder" onClick={() => { setTaip(lain ? null : ""); setTukarMula(false) }} style={{ ...butang, marginTop: 12, background: C.card, color: C.navyTxt }}>{lain ? "Guna jumlah yang dikira" : "Jumlah lain"}</Butang>}
              <Butang varian="hantu" onClick={bukaRuang} style={{ ...butang, marginTop: 8, fontSize: 16, color: C.navyTxt }}>
                Tambahan wang{adaDot && <span role="img" aria-label="Ada cadangan" style={{ display: "inline-block", width: 10, height: 10, marginLeft: 8, borderRadius: "50%", background: C.rona.jingga[1] }} />}
              </Butang>
              <div style={{ marginTop: 14 }}><Medan label="Tarikh terima" type="date" value={tarikh} onChange={e => setTarikh(e.target.value)} jarak={0} /></div>
              <Butang varian="hantu" disabled={!jumlah || !tarikh || tukarMula} onClick={() => simpan(false)} style={{ ...butang, marginTop: 6, fontSize: 16, color: C.navyTxt }}>Bendahari tiada, rekod dahulu</Butang>
            </>}
          </>)}
        </div>
      </div>
    </div>
  )
}

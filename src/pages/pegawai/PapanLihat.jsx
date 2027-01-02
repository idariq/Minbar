import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Download, Maximize2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { hariDi, janaPapanPegawai, letakHari, ukuran } from "../../biro/jana/papanPegawai.js"
import { PERANAN, diganti, orangBergilir, semuaSlot } from "../../biro/pegawai.js"
import { WARNA_PAPAN } from "../../biro/magnet.js"
import { waktuTugas } from "../../biro/waktuSolat.js"
import { useKini } from "../../hooks/useKini.js"
import BarisNama from "./BarisNama.jsx"
import ButiranHari from "./ButiranHari.jsx"
import MuatJadual from "./MuatJadual.jsx"

const LEKAT = -12 // tepi kosong gambar disorok semasa ditatal, supaya lajur waktu rapat ke tepi skrin
const TEMPOH_PETUNJUK = 3500 // ms
const TINGGI = 770, TINGGI_SATU = 664 // nama dalam papan kekal boleh dibaca; selebihnya ditatal. Satu bahagian: tulisannya lebih besar dalam gambar, jadi lebih banyak hari kelihatan

/** Sebaris di bawah papan, tidak ikut tatal: nama yang boleh ditekan (BarisNama, juga petunjuk warna), contoh bingkai "Pengganti" jika ruangnya ada, butang muat turun dan butang untuk membesarkan papan.
 *  `hujung` (1 | -1) = petunjuk menukar tab menggantikan nama-nama ini sebentar, supaya tiada nama dalam papan yang tertutup. */
function PetunjukWarna({ data, hanya, hujung, fokus, onFokus, onBesarkan, onMuat }) {
  const { C } = useTheme()
  const ganti = semuaSlot(data).some(s => PERANAN.some(([p]) => (!hanya || p === hanya) && diganti(s, p)))
  return (
    <div style={{ position: "relative", flexShrink: 0, containerType: "inline-size", background: hujung ? C.rona.biru[0] : C.card, transition: "background .2s", borderTop: `1px solid ${C.border}` }}>
    <div style={{ display: "flex", alignItems: "center", gap: 3, padding: "4px 5px" }}>
      <div role="group" aria-label="Petunjuk warna. Tekan nama untuk menonjolkan tugasnya" style={{ visibility: hujung ? "hidden" : "visible", flex: 1, minWidth: 0, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 3, color: C.txt }}>
        <BarisNama kira orang={orangBergilir(data, hanya)} {...{ data, fokus, onFokus }} />
        {ganti && <span className="papan-ganti" style={{ alignItems: "center", gap: 5, marginLeft: 10, fontSize: 14, fontWeight: "600", whiteSpace: "nowrap" }}><span aria-hidden="true" style={{ boxSizing: "border-box", width: 26, height: 16, borderRadius: 5, border: `1.5px dashed ${WARNA_PAPAN.tinta}`, background: WARNA_PAPAN.hari }} />Pengganti</span>}
      </div>
      {[[Download, "Muat turun jadual", onMuat], [Maximize2, "Besarkan jadual", onBesarkan]].map(([Ikon, label, klik]) => (
        <button key={label} type="button" aria-label={label} onClick={klik} style={{ flexShrink: 0, width: 40, height: 44, padding: 0, border: "none", borderRadius: 12, background: C.navy, color: "white", display: "grid", placeItems: "center", cursor: "pointer" }}><Ikon size={20} aria-hidden="true" /></button>
      ))}
    </div>
    <div role="status" style={{ position: "absolute", inset: "0 92px 0 6px", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, pointerEvents: "none", color: C.navyTxt, fontSize: 16, lineHeight: 1.3, fontWeight: "700", textAlign: "center" }}>
      {hujung < 0 && <ChevronLeft size={24} aria-hidden="true" style={{ flexShrink: 0 }} />}
      {hujung !== 0 && <span>Leret sekali lagi untuk tukar tab</span>}
      {hujung > 0 && <ChevronRight size={24} aria-hidden="true" style={{ flexShrink: 0 }} />}
    </div>
    </div>
  )
}

/** Papan sebulan untuk dilihat, dibuka pada hari ini. Lajur waktu dan nama hari kekal kelihatan semasa papan digerakkan. Leret menggerakkan papan; di hujung papan, petunjuk "Leret sekali lagi" muncul sebentar dan leret berikutnya menukar tab. `fokus`, `onFokus(nama | null)` = nama yang ditonjolkan, dikongsi dengan papan penuh. `onBesarkan` = buka papan penuh melalui butang di sebelah petunjuk warna, bukan dengan menekan papan. Tekan satu hari = `butiran(tarikh, tutup)`, atau ButiranHari (`ubah` dihantar kepadanya).
 *  `hanya` = satu bahagian sahaja (beri `key` baharu apabila ia bertukar). Mengisi baki tinggi induknya (lajur flex). `mula` = tarikh yang terus dibuka. `sempit` = kekal selebar telefon pada skrin lebar (pautan peribadi). */
export default function PapanLihat({ data, bulan, hariIni, hanya, fokus: pilihan, onFokus, sempit, butiran, ubah, mula = null, onBesarkan }) {
  const { C } = useTheme()
  const [hasil, setHasil] = useState(null) // null = sedang disediakan | { url } | { gagal }
  const [hari, setHari] = useState(mula) // tarikh yang butirannya dibuka
  const [muat, setMuat] = useState(false)
  const [hujung, setHujung] = useState(0) // 1 | -1 = petunjuk menukar tab sedang kelihatan di sebelah itu
  const fokus = orangBergilir(data, hanya).some(o => o.nama === pilihan) ? pilihan : undefined // bulan lain: nama itu mungkin tiada
  const waktuKini = waktuTugas(useKini()) // papan dilukis semula apabila waktu bertukar
  const dibukaPada = useRef("") // supaya lukisan semula tidak mengalihkan papan yang sedang dilihat
  const bekas = useRef(null), url = hasil?.url
  const tinggi = hanya ? TINGGI_SATU : TINGGI, U = ukuran(hanya), SKALA = tinggi / U.T

  useEffect(() => {
    let batal = false
    janaPapanPegawai({ bulan, data, hariIni, waktuKini, hanya, fokus }).then(p => !batal && setHasil({ url: p.dataUrl }), () => !batal && setHasil({ gagal: true }))
    return () => { batal = true }
  }, [bulan, data, hariIni, waktuKini, hanya, fokus])
  useEffect(() => {
    const hari = letakHari(bulan, hariIni, hanya), el = bekas.current
    if (!hari) dibukaPada.current = "" // kembali ke bulan ini: dibuka pada hari ini semula
    if (!url || !hari || !el || dibukaPada.current === hariIni) return
    dibukaPada.current = hariIni
    const u = ukuran(hanya), skala = (hanya ? TINGGI_SATU : TINGGI) / u.T
    el.scrollLeft = (hari.x - u.kiri / 2) * skala - el.clientWidth / 2
    el.scrollTop = (hari.y - (u.kepala + u.atas) / 2) * skala - el.clientHeight / 2
  }, [url, bulan, hariIni, hanya])

  useEffect(() => {
    const el = bekas.current
    if (!url || !el) return undefined
    let masa
    const tunjuk = e => { clearTimeout(masa); setHujung(e.detail); masa = setTimeout(() => setHujung(0), TEMPOH_PETUNJUK) }
    el.addEventListener("leret-hujung", tunjuk)
    return () => { clearTimeout(masa); el.removeEventListener("leret-hujung", tunjuk) }
  }, [url])

  if (!url) return <p role={hasil?.gagal ? "alert" : "status"} style={{ flex: 1, margin: 0, padding: "40px 28px", textAlign: "center", fontSize: 16, lineHeight: 1.5, color: C.txtMuted }}>{hasil?.gagal ? "Jadual tidak dapat dipaparkan. Semak sambungan internet, kemudian buka semula." : "Menyediakan jadual…"}</p>
  const keping = (x, y, l, t) => ({ position: "absolute", left: x * SKALA, top: (y - U.kepala) * SKALA, width: l * SKALA, height: t * SKALA, overflow: "hidden", background: "white" })
  const gambar = (x, y) => ({ position: "absolute", left: -x * SKALA, top: -y * SKALA, height: tinggi, maxWidth: "none", display: "block" })
  const { L, kiri, kepala, atas, bawah } = U, tamat = bawah + 12 // kaki gambar digantikan oleh PetunjukWarna
  function tekan(e) {
    const g = e.currentTarget.getBoundingClientRect(), b = bekas.current.getBoundingClientRect()
    if (e.clientX - b.left < kiri * SKALA + LEKAT || e.clientY - b.top < (atas - kepala) * SKALA) return // lajur waktu dan baris hari yang melekat
    setHari(hariDi(bulan, (e.clientX - g.left) / (L * SKALA), ((e.clientY - g.top) / SKALA + kepala) / U.T, hanya))
  }
  return <>
    <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", padding: "2px 0 0 2px", background: "white", borderTop: `1px solid ${C.border}` }}>
      {/* Tepi putih nipis menutup baki satu piksel apabila kedudukan tatal bukan nombor bulat */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none", borderTop: "4px solid white", borderLeft: "4px solid white" }} />
      <div ref={bekas} data-leret-hujung={hujung || ""} className={sempit ? undefined : "papan-lihat"} role="region" aria-label="Jadual sebulan. Tekan satu hari untuk butirannya" tabIndex={0} onKeyDown={e => { if (e.key === "Enter") setHari(hariIni.startsWith(bulan) ? hariIni : `${bulan}-01`) }} style={{ flex: 1, minWidth: 0, overflow: "auto", overscrollBehavior: "contain", background: "white" }}>
        <div onClick={tekan} style={{ cursor: "pointer", position: "relative", width: L * SKALA, height: (tamat - kepala) * SKALA, margin: "0 auto" }}>
          {/* Salinan lajur waktu dan baris hari yang melekat pada tepi */}
          <div aria-hidden="true" style={{ position: "sticky", top: 0, height: 0, zIndex: 2, pointerEvents: "none" }}>
            <div style={keping(0, kepala, L, atas - kepala)}><img src={url} alt="" style={gambar(0, kepala)} /></div>
            <div style={{ position: "sticky", left: LEKAT, width: 0, height: 0 }}><div style={keping(0, kepala, kiri, atas - kepala)} /></div>
          </div>
          <div aria-hidden="true" style={{ position: "sticky", left: LEKAT, width: 0, height: 0, zIndex: 1, pointerEvents: "none" }}>
            <div style={keping(0, atas, kiri, bawah - atas)}><img src={url} alt="" style={gambar(0, atas)} /></div>
          </div>
          <div style={keping(0, kepala, L, tamat - kepala)}>
            <img src={url} alt={`Jadual ${hanya || "imam dan bilal"} sebulan`} style={gambar(0, kepala)} />
          </div>
        </div>
      </div>
    </div>
    <PetunjukWarna data={data} hanya={hanya} hujung={hujung} fokus={fokus} onFokus={onFokus} onBesarkan={onBesarkan} onMuat={() => setMuat(true)} />
    {hari && (butiran ? butiran(hari, () => setHari(null)) : <ButiranHari tarikh={hari} data={data} ubah={ubah} onTutup={() => setHari(null)} />)}
    {muat && <MuatJadual butiran={{ bulan, data, hanya }} onTutup={() => setMuat(false)} />}
  </>
}

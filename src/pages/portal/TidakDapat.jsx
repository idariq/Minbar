import { useState } from "react"
import { CalendarX2, Send } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { PESAN_LIHAT, lihatSahaja } from "../../pasang.js"
import { labelDariBulan } from "../../biro/kosong.js"
import { NAMA_WAKTU } from "../../biro/pegawai.js"
import { hariDari, tarikhPenuh } from "../../biro/tarikh.js"
import { adaTambahan, mesejTidakDapat, perluMaklum, perluMenanda, ringkasTanda, sebutWaktu, tekanTarikh } from "../../biro/tidakDapat.js"
import { Baris, PilihSatu } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan, TajukHari } from "../../components/ui/Kumpulan.jsx"

const RALAT = {
  lihat: PESAN_LIHAT,
  tutup: "Jadual bulan ini sudah siap, jadi tandaan tidak boleh diubah lagi. Hubungi orang yang menyusun jadual.",
  tidak_boleh: "Tandaan ini tidak boleh disimpan. Beritahu Biro Pendidikan.",
  gagal: "Belum disimpan. Semak sambungan internet, kemudian cuba lagi.",
}
const SINGKAT = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]

function Senarai({ tanda }) {
  return <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 4, fontSize: 16, lineHeight: 1.45 }}>
    {ringkasTanda(tanda).map(x => <li key={x.waktu}><strong>{x.waktu}:</strong> {x.tarikh}</li>)}
  </ul>
}

/** Kad dalam Hari ini, bagi setiap bulan yang masih boleh ditanda. Tiada bagi Imam 1 dan Bilal 1 yang menyusun jadual sendiri. */
export default function KadTidakDapat({ nama, sapaan, senarai, hariIni, onSimpan }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [buka, setBuka] = useState(null)
  return <>
    {senarai.filter(b => perluMenanda(b, nama)).map(b => {
      const ada = Object.keys(b.tanda).length > 0, label = labelDariBulan(b.bulan)
      return (
        <section key={b.bulan} aria-label={`Tidak dapat bertugas ${label}`} style={{ marginTop: 26 }}>
          <TajukHari>Tidak dapat bertugas, {label}</TajukHari>
          <Kumpulan style={{ padding: 14, color: C.txt }}>
            {ada ? <Senarai tanda={b.tanda} /> : <p style={{ margin: 0, fontSize: 17, lineHeight: 1.45 }}>Ada tarikh yang anda tidak dapat bertugas? Tandakan sebelum jadual siap disusun.</p>}
            <Butang varian="sekunder" ikon={CalendarX2} onClick={() => (lihatSahaja ? notis(PESAN_LIHAT, "info") : setBuka(b))} style={{ marginTop: 12 }}>{ada ? "Ubah tandaan" : "Tandakan tarikh"}</Butang>
          </Kumpulan>
        </section>
      )
    })}
    {buka && <TandaTarikh bulan={buka} nama={nama} sapaan={sapaan} hariIni={hariIni} onSimpan={onSimpan} onTutup={() => setBuka(null)} />}
  </>
}

/** Pilih waktu, kemudian tekan tarikh dalam kalendar. Tandaan baharu disimpan selepas ditanya sama ada Imam 1 / Bilal 1 sudah dimaklumkan. */
function TandaTarikh({ bulan, nama, sapaan, hariIni, onSimpan, onTutup }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const label = labelDariBulan(bulan.bulan), ketua = perluMaklum(bulan, nama).join(" dan ")
  const [tanda, setTanda] = useState(bulan.tanda)
  const [cara, setCara] = useState("penuh"), [pilih, setPilih] = useState([]) // waktu yang dipilih bagi cara "waktu"
  const [tanya, setTanya] = useState(false), [sibuk, setSibuk] = useState(false), [ralat, setRalat] = useState("")
  const waktu = cara === "penuh" ? NAMA_WAKTU : pilih
  const [thn, bln] = bulan.bulan.split("-").map(Number), hari = new Date(thn, bln, 0).getDate(), awal = new Date(thn, bln - 1, 1).getDay()
  const berubah = JSON.stringify(Object.entries(tanda).sort()) !== JSON.stringify(Object.entries(bulan.tanda).sort())

  async function simpan() {
    setSibuk(true); setRalat("")
    const { status, kena } = await onSimpan(bulan.bulan, tanda)
    setSibuk(false)
    if (status === "ok") { notis("Tandaan disimpan.", "ok"); return onTutup() }
    const [t, w] = (kena || "").split(" ")
    setRalat(status === "sudah_siap" && t ? `Nama anda sudah ada pada ${tarikhPenuh(t)} (${w}) dalam jadual yang sudah siap, jadi tandaan belum disimpan. Berbincang dengan ${ketua || "Biro Pendidikan"}, atau buang tarikh itu daripada tandaan.` : RALAT[status] || RALAT.gagal)
  }
  const kotakRalat = ralat && <p role="alert" style={{ margin: 0, padding: "10px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.45 }}>{ralat}</p>

  if (tanya) return (
    <Helaian atas={label} tajuk={`Sudah maklumkan kepada ${ketua}?`} sub={`${ketua} menyusun jadual ini. Jika belum, maklumkan dahulu.`} onTutup={onTutup}>
      <div style={{ padding: "12px 14px", borderRadius: 18, border: `1px solid ${C.border}`, background: C.bg }}><Senarai tanda={tanda} /></div>
      <Butang varian="sekunder" ikon={Send} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mesejTidakDapat(sapaan, label, tanda))}`, "_blank", "noopener")}>Belum, hantar WhatsApp</Butang>
      {kotakRalat}
      <div style={{ display: "flex", gap: 10 }}>
        <Butang varian="sekunder" disabled={sibuk} onClick={() => { setTanya(false); setRalat("") }} style={{ flex: "0 1 36%" }}>Kembali</Butang>
        <Butang disabled={sibuk} onClick={simpan}>{sibuk ? "Menyimpan…" : "Sudah, simpan"}</Butang>
      </div>
    </Helaian>
  )

  return (
    <Helaian atas={label} tajuk="Tidak dapat bertugas" onTutup={onTutup}>
      <PilihSatu label="Yang tidak dapat" pilihan={[["penuh", "Sehari penuh"], ["waktu", "Waktu tertentu"]]} nilai={cara} onUbah={setCara} />
      {cara === "waktu" && <div role="group" aria-label="Waktu" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {NAMA_WAKTU.map(w => {
          const ada = pilih.includes(w)
          return <button key={w} type="button" aria-pressed={ada} onClick={() => setPilih(ada ? pilih.filter(x => x !== w) : [...pilih, w])} style={{ minHeight: 48, padding: "0 14px", borderRadius: 14, border: `1.5px solid ${ada ? C.navy : C.medanTepi}`, background: ada ? C.navy : C.card, color: ada ? "white" : C.txt, fontFamily: "inherit", fontSize: 16, fontWeight: "700", cursor: "pointer" }}>{w}</button>
        })}
      </div>}
      <Baris label="Tekan tarikh" petunjuk={waktu.length ? "Tekan sekali lagi untuk membuang tandaan." : "Pilih waktu dahulu."}>
        <div role="group" aria-label={`Tarikh ${label}`} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 2, marginInline: -10 }}>
          {SINGKAT.map(h => <span key={h} aria-hidden="true" style={{ textAlign: "center", fontSize: 13, fontWeight: "600", color: C.txtMuted }}>{h}</span>)}
          {Array.from({ length: hari }, (_, i) => {
            const t = `${bulan.bulan}-${String(i + 1).padStart(2, "0")}`, ada = tanda[t], lalu = t <= hariIni
            return (
              <button key={t} type="button" disabled={lalu} aria-pressed={!!ada} aria-label={`${hariDari(t)}, ${tarikhPenuh(t)}${ada ? `: ${sebutWaktu(ada).toLowerCase()}` : ""}`}
                onClick={() => (ada || waktu.length ? setTanda(tekanTarikh(tanda, t, waktu)) : notis("Pilih waktu dahulu, kemudian tekan tarikh."))}
                style={{ ...(i === 0 && { gridColumnStart: awal + 1 }), minWidth: 0, height: 48, padding: 0, borderRadius: 12, border: `1.5px solid ${ada ? C.danger : C.border}`, background: ada ? (ada.length === 5 ? C.danger : C.dangerLt) : C.card, color: ada ? (ada.length === 5 ? "white" : C.danger) : C.txt, opacity: lalu ? 0.45 : 1, fontFamily: "inherit", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", lineHeight: 1.1 }}>
                <span style={{ fontSize: 17, fontWeight: "700" }}>{i + 1}</span>
                {ada && ada.length < 5 && <span style={{ fontSize: 13, fontWeight: "600", letterSpacing: "-0.04em", whiteSpace: "nowrap" }}>{ada.length === 1 ? ada[0] === "Maghrib" ? "Magh" : ada[0] : `${ada.length} wkt`}</span>}
              </button>
            )
          })}
        </div>
      </Baris>
      {Object.keys(tanda).length > 0 && <div role="status" style={{ padding: "12px 14px", borderRadius: 18, border: `1px solid ${C.border}`, background: C.bg }}><Senarai tanda={tanda} /></div>}
      {kotakRalat}
      <Butang disabled={!berubah || sibuk} onClick={() => (ketua && adaTambahan(bulan.tanda, tanda) ? setTanya(true) : simpan())}>{sibuk ? "Menyimpan…" : "Simpan"}</Butang>
    </Helaian>
  )
}

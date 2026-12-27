import { useEffect, useState } from "react"
import { Check, ChevronRight, History, UserCheck } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { keadaanWaktu, slotLalu } from "../../biro/gantiSendiri.js"
import { formatTarikh, hariDari } from "../../biro/tarikh.js"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Kumpulan, LencanaWaktu, TajukHari } from "../../components/ui/Kumpulan.jsx"

const RALAT = {
  sudah_diganti: "Waktu ini baru sahaja ditanda oleh orang lain.",
  luar_masa: "Waktu ini tidak boleh ditanda. Hanya waktu hari ini dan semalam.",
  tidak_boleh: "Waktu ini tidak boleh ditanda. Beritahu Biro Pendidikan jika perlu dibetulkan.",
  belum_sedia: "Butang ini belum sedia digunakan. Beritahu Biro Pendidikan.",
  gagal: "Belum disimpan. Semak sambungan internet, kemudian cuba lagi.",
}

/** Kad di atas pautan peribadi: waktu semasa dengan imam dan bilalnya, dan satu tekan "Saya ganti". */
export default function SayaGanti({ nama, isi, onTanda }) {
  const { C } = useTheme()
  const [kini, setKini] = useState(() => sekarangMalaysia())
  const [pilih, setPilih] = useState(null) // { id, semasa } dari "Waktu lain"; tamat apabila waktu semasa bertukar
  const [buka, setBuka] = useState(false)
  const [sibuk, setSibuk] = useState("")
  const [ralat, setRalat] = useState("")
  // Kad tidak boleh tertinggal pada waktu lama: jam disemak berkala dan sebaik aplikasi dibuka semula
  useEffect(() => {
    const t = setInterval(() => setKini(sekarangMalaysia()), 10000)
    const kembali = () => { if (document.visibilityState === "visible") { setKini(sekarangMalaysia()); setPilih(null); setRalat("") } }
    document.addEventListener("visibilitychange", kembali)
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", kembali) }
  }, [])

  const semua = slotLalu(Object.values(isi), kini)
  const idSemasa = semua[0]?.slot.id
  const x = (pilih?.semasa === idSemasa && semua.find(y => y.slot.id === pilih.id)) || semua[0]
  if (!x) return null
  const keadaan = keadaanWaktu(x, nama), semasa = x === semua[0]

  async function tanda(peranan, batal) {
    setSibuk(peranan); setRalat("")
    const status = await onTanda({ bulan: x.bulan.id, slot: x.slot.id, peranan, batal })
    setSibuk("")
    if (status === "ok") setPilih({ id: x.slot.id, semasa: idSemasa }) // kekal pada waktu ini supaya Batal mudah dicari
    else setRalat(RALAT[status] || RALAT.gagal)
  }
  const tukar = id => { setPilih(id ? { id, semasa: idSemasa } : null); setRalat(""); setBuka(false) }

  return (
    <section aria-label="Saya ganti" style={{ marginBottom: 26 }}>
      <TajukHari>{x.waktu} {x.bila}</TajukHari>
      <Kumpulan tonjol={semasa} style={{ padding: "14px 14px 8px", color: C.txt }}>
        <div style={{ fontSize: 15, lineHeight: 1.4, color: C.txtMuted }}>{hariDari(x.tarikh)}, {formatTarikh(x.tarikh)}</div>
        {keadaan.map(k => (
          <div key={k.peranan} style={{ marginTop: 10 }}>
            {k.batal ? (
              <div role="status" style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 8px 8px 12px", borderRadius: 16, background: C.rona.hijau[0], color: C.rona.hijau[1] }}>
                <Check size={22} strokeWidth={3} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: 0, fontSize: 17, lineHeight: 1.35, fontWeight: "700", overflowWrap: "anywhere" }}>Anda ganti {k.label} {k.asal}</span>
                <Butang varian="sekunder" saiz="sm" penuh={false} disabled={!!sibuk} onClick={() => tanda(k.peranan, true)} aria-label={`Batal ganti ${k.label} ${k.asal}`} style={{ fontSize: 16, color: "inherit", borderColor: "currentColor" }}>Batal</Butang>
              </div>
            ) : <>
              <div style={{ fontSize: 18, lineHeight: 1.4, fontWeight: "700", overflowWrap: "anywhere" }}>
                {k.label} {k.asal}
                {k.ganti ? <span style={{ fontWeight: "500", color: C.txtMuted }}> diganti {k.kini === nama ? "anda" : k.kini}</span> : k.kini === nama && <span style={{ fontWeight: "500", color: C.txtMuted }}> (anda)</span>}
              </div>
              {k.boleh && <Butang ikon={UserCheck} disabled={!!sibuk} onClick={() => tanda(k.peranan, false)} style={{ marginTop: 6 }}>{sibuk === k.peranan ? "Menyimpan…" : `Saya ganti ${k.label} ${k.asal}`}</Butang>}
            </>}
          </div>
        ))}
        {ralat && <p role="alert" style={{ margin: "12px 0 0", padding: "10px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.4 }}>{ralat}</p>}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", marginTop: 6 }}>
          {!semasa && <Butang varian="hantu" penuh={false} onClick={() => tukar("")}>Waktu semasa</Butang>}
          {semua.length > 1 && <Butang varian="hantu" ikon={History} penuh={false} onClick={() => setBuka(true)}>Waktu lain</Butang>}
        </div>
      </Kumpulan>
      {buka && (
        <Helaian tajuk="Waktu lain" sub="Terlupa menanda? Pilih waktu hari ini atau semalam." onTutup={() => setBuka(false)}>
          <div>{semua.map((y, i) => (
            <button key={y.slot.id} type="button" onClick={() => tukar(i ? y.slot.id : "")} style={{ width: "100%", minHeight: 60, display: "flex", alignItems: "center", gap: 12, padding: "9px 0", border: "none", borderTop: i ? `1px solid ${C.border}` : "none", background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
              <LencanaWaktu waktu={y.waktu} />
              <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, overflowWrap: "anywhere" }}>
                <span style={{ display: "block", fontWeight: "700" }}>Imam {y.slot.imam}, Bilal {y.slot.bilal}</span>
                <span style={{ display: "block", fontSize: 15, color: C.txtMuted }}>{y.bila === "semalam" ? "Semalam" : "Hari ini"}, {formatTarikh(y.tarikh)}</span>
              </span>
              <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
            </button>
          ))}</div>
        </Helaian>
      )}
    </section>
  )
}

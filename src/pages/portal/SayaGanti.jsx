import { useEffect, useState } from "react"
import { Check, ChevronRight, History, UserCheck } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { senaraiGanti } from "../../biro/pegawai.js"
import { bolehUrus, tambahUrusan } from "../../biro/urusGanti.js"
import { RALAT_URUS } from "../pegawai/ralatUrus.js"
import { keadaanWaktu, slotLalu } from "../../biro/gantiSendiri.js"
import { tarikhPenuh, hariDari } from "../../biro/tarikh.js"
import { PESAN_LIHAT } from "../../pasang.js"
import { useKini } from "../../hooks/useKini.js"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import KeadaanKosong from "../../components/ui/KeadaanKosong.jsx"
import { Kumpulan, LencanaWaktu, TajukHari } from "../../components/ui/Kumpulan.jsx"

const RALAT = {
  lihat: PESAN_LIHAT,
  sudah_diganti: "Waktu ini baru sahaja ditanda oleh orang lain.",
  luar_masa: "Waktu ini tidak boleh ditanda. Hanya waktu hari ini dan semalam.",
  tidak_boleh: "Waktu ini tidak boleh ditanda. Beritahu Biro Pendidikan jika perlu dibetulkan.",
  belum_sedia: "Butang ini belum sedia digunakan. Beritahu Biro Pendidikan.",
  gagal: "Belum disimpan. Semak sambungan internet, kemudian cuba lagi.",
}

/** Jadual → Ubah (noja dan pengerusi: Ganti): waktu semasa dan satu tekan "Saya ganti". Mengganti jarang berlaku, jadi ia tidak diletakkan dalam Hari ini. */
export default function SayaGanti({ nama, isi, onTanda, onUrus }) {
  const { C } = useTheme()
  const kini = useKini()
  const [pilih, setPilih] = useState(null) // { id, semasa } dari "Terlupa tanda?"; tamat apabila waktu semasa bertukar
  const [buka, setBuka] = useState(false)
  const [sibuk, setSibuk] = useState("")
  const [ralat, setRalat] = useState("")
  // Kad tidak boleh tertinggal pada waktu lama: kembali kepada waktu semasa sebaik aplikasi dibuka semula
  useEffect(() => {
    const kembali = () => { if (document.visibilityState === "visible") { setPilih(null); setRalat("") } }
    document.addEventListener("visibilitychange", kembali)
    return () => document.removeEventListener("visibilitychange", kembali)
  }, [])

  const semua = slotLalu(Object.values(isi), kini)
  const idSemasa = semua[0]?.slot.id
  const x = (pilih?.semasa === idSemasa && semua.find(y => y.slot.id === pilih.id)) || semua[0]
  if (!x) return <KeadaanKosong ikon={UserCheck} mesej="Belum ada waktu untuk ditanda" petunjuk="Waktu solat semasa akan dipaparkan di sini selepas jadualnya dikunci dan bulannya bermula." />
  const keadaan = keadaanWaktu(x, nama).sort((a, b) => (b.jenis === "tugas") - (a.jenis === "tugas")), semasa = x === semua[0]
  const boleh = keadaan.filter(k => k.jenis === "boleh")
  // Waktu lepas yang boleh ditanda atau dibatalkan oleh orang ini sahaja
  const terlupa = semua.slice(1).map(y => ({ ...y, tanda: keadaanWaktu(y, nama).filter(k => k.jenis === "boleh" || k.batal) })).filter(y => y.tanda.length)
  // Penggantian yang menyelesaikan hutang ganti balik, atau yang diberi saguhati, tidak perlu ditanya
  const tanya = onUrus ? tambahUrusan(senaraiGanti(x.bulan.data)).filter(g => g.slot === x.slot.id && g.pengganti === nama && bolehUrus(g)) : []
  const ayat = { marginTop: 8, fontSize: 18, lineHeight: 1.4, fontWeight: "700", overflowWrap: "anywhere" }

  async function tanda(peranan, batal) {
    setSibuk(peranan); setRalat("")
    const status = await onTanda({ bulan: x.bulan.id, slot: x.slot.id, peranan, batal })
    setSibuk("")
    if (status === "ok") setPilih({ id: x.slot.id, semasa: idSemasa }) // kekal pada waktu ini supaya Batal mudah dicari
    else setRalat(RALAT[status] || RALAT.gagal)
  }
  async function jawab(peranan, cara) {
    setSibuk(peranan); setRalat("")
    const status = await onUrus({ bulan: x.bulan.id, slot: x.slot.id, peranan, cara })
    setSibuk("")
    if (status !== "ok") setRalat(RALAT_URUS[status] || RALAT_URUS.gagal)
  }
  const tukar = id => { setPilih(id ? { id, semasa: idSemasa } : null); setRalat(""); setBuka(false) }

  return (
    <section aria-label="Saya ganti">
      <TajukHari>Ganti pegawai lain</TajukHari>
      <Kumpulan style={{ padding: "14px 14px 8px", color: C.txt }}>
        <div style={{ fontSize: 18, lineHeight: 1.4, fontWeight: "700" }}>{x.waktu} {x.bila}</div>
        <div style={{ fontSize: 16, lineHeight: 1.4, color: C.txtMuted }}>{hariDari(x.tarikh)}, {tarikhPenuh(x.tarikh)}</div>
        {!keadaan.length && <div style={ayat}>Imam {x.slot.imam}, Bilal {x.slot.bilal}</div>}
        {keadaan.filter(k => k.jenis !== "boleh").map(k => k.jenis === "saya" ? (
          <div key={k.peranan} role="status" style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 60, boxSizing: "border-box", marginTop: 10, padding: "8px 8px 8px 12px", borderRadius: 16, background: C.rona.hijau[0], color: C.rona.hijau[1] }}>
            <Check size={22} strokeWidth={3} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0, fontSize: 17, lineHeight: 1.35, fontWeight: "700", overflowWrap: "anywhere" }}>Anda ganti {k.label} {k.asal}</span>
            {k.batal && <Butang varian="sekunder" saiz="sm" penuh={false} disabled={!!sibuk} onClick={() => tanda(k.peranan, true)} aria-label={`Batal ganti ${k.label} ${k.asal}`} style={{ fontSize: 16, color: "inherit", borderColor: "currentColor" }}>Batal</Butang>}
          </div>
        ) : <div key={k.peranan} style={ayat}>{k.jenis === "tugas" ? `Anda bertugas sebagai ${k.peranan}` : `${k.kini} ganti ${k.label} ${k.asal}`}</div>)}
        {tanya.map(g => g.cara ? (
          <p key={g.id} role="status" style={{ margin: "8px 0 0", fontSize: 16, lineHeight: 1.45, overflowWrap: "anywhere" }}>{g.cara === "tiba" ? `Tidak dimaklumkan awal. ${g.asal} wajib ganti balik.` : "Dimaklumkan awal."} Boleh diubah dalam tab Rekod.</p>
        ) : (
          <div key={g.id} role="group" aria-label="Dimaklumkan awal?" style={{ marginTop: 12 }}>
            <p style={{ margin: "0 0 8px", fontSize: 17, lineHeight: 1.4, fontWeight: "700", overflowWrap: "anywhere" }}>Adakah {g.asal} maklumkan kepada anda lebih awal?</p>
            <div style={{ display: "flex", gap: 10 }}>
              <Butang varian="sekunder" disabled={!!sibuk} onClick={() => jawab(g.p, "awal")}>Ya, awal</Butang>
              <Butang varian="sekunder" disabled={!!sibuk} onClick={() => jawab(g.p, "tiba")}>Tidak</Butang>
            </div>
          </div>
        ))}
        {boleh.length > 0 && <p style={{ margin: "8px 0 0", fontSize: 17, lineHeight: 1.4, overflowWrap: "anywhere" }}>Tekan hanya jika anda menggantikan {boleh.map(k => `${k.label} ${k.asal}`).join(" atau ")}.</p>}
        {boleh.map(k => (
          <Butang key={k.peranan} ikon={UserCheck} disabled={!!sibuk} onClick={() => tanda(k.peranan, false)} style={{ marginTop: 10, minHeight: 54, fontSize: 17 }}>{sibuk === k.peranan ? "Menyimpan…" : `Saya ganti ${k.label} ${k.asal}`}</Butang>
        ))}
        {ralat && <p role="alert" style={{ margin: "12px 0 0", padding: "10px 12px", borderRadius: 14, background: C.dangerLt, color: C.danger, fontSize: 16, lineHeight: 1.4 }}>{ralat}</p>}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", marginTop: 6 }}>
          {!semasa && <Butang varian="hantu" penuh={false} onClick={() => tukar("")}>Waktu semasa</Butang>}
          {terlupa.length > 0 && <Butang varian="hantu" ikon={History} penuh={false} onClick={() => setBuka(true)}>Terlupa tanda?</Butang>}
        </div>
      </Kumpulan>
      {buka && (
        <Helaian tajuk="Terlupa tanda?" sub="Pilih waktu yang anda ganti." onTutup={() => setBuka(false)}>
          <div>{terlupa.map((y, i) => (
            <button key={y.slot.id} type="button" onClick={() => tukar(y.slot.id)} style={{ width: "100%", minHeight: 60, display: "flex", alignItems: "center", gap: 12, padding: "9px 0", border: "none", borderTop: i ? `1px solid ${C.border}` : "none", background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
              <LencanaWaktu besar waktu={y.waktu} />
              <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, overflowWrap: "anywhere" }}>
                {y.tanda.map(k => <span key={k.peranan} style={{ display: "block", fontWeight: "700" }}>{k.batal ? "Anda ganti " : ""}{k.label} {k.asal}</span>)}
                <span style={{ display: "block", fontSize: 16, color: C.txtMuted }}>{y.bila === "semalam" ? "Semalam" : "Hari ini"}, {tarikhPenuh(y.tarikh)}</span>
              </span>
              <ChevronRight size={20} color={C.txtMuted} aria-hidden="true" />
            </button>
          ))}</div>
        </Helaian>
      )}
    </section>
  )
}

import { useState } from "react"
import { Check, UserCheck } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { senaraiGanti } from "../../biro/pegawai.js"
import { bolehUrus, tambahUrusan } from "../../biro/urusGanti.js"
import { RALAT_URUS } from "../pegawai/ralatUrus.js"
import { keadaanWaktu } from "../../biro/gantiSendiri.js"
import { tarikhPenuh, hariDari } from "../../biro/tarikh.js"
import { PESAN_LIHAT } from "../../pasang.js"
import Butang from "../../components/ui/Butang.jsx"

const RALAT = {
  lihat: PESAN_LIHAT,
  sudah_diganti: "Waktu ini baru sahaja ditanda oleh orang lain.",
  luar_masa: "Waktu ini tidak boleh ditanda. Hanya waktu hari ini dan semalam.",
  tidak_boleh: "Waktu ini tidak boleh ditanda. Beritahu Biro Pendidikan jika perlu dibetulkan.",
  belum_sedia: "Butang ini belum sedia digunakan. Beritahu Biro Pendidikan.",
  gagal: "Belum disimpan. Semak sambungan internet, kemudian cuba lagi.",
}

/** Isi kad "Saya ganti" bagi satu waktu `x` (daripada slotLalu): siapa bertugas, butang Saya ganti / Batal dan soalan "maklumkan lebih awal?". `onSiap` = selepas ditanda atau dibatalkan. */
export default function KadGanti({ x, nama, onTanda, onUrus, onSiap }) {
  const { C } = useTheme()
  const [sibuk, setSibuk] = useState(""), [ralat, setRalat] = useState("")
  const keadaan = keadaanWaktu(x, nama).sort((a, b) => (b.jenis === "tugas") - (a.jenis === "tugas"))
  const boleh = keadaan.filter(k => k.jenis === "boleh")
  // Penggantian yang menyelesaikan hutang ganti balik, atau yang diberi saguhati, tidak perlu ditanya
  const tanya = onUrus ? tambahUrusan(senaraiGanti(x.bulan.data)).filter(g => g.slot === x.slot.id && g.pengganti === nama && bolehUrus(g)) : []
  const ayat = { marginTop: 8, fontSize: 18, lineHeight: 1.4, fontWeight: "700", overflowWrap: "anywhere" }

  async function tanda(peranan, batal) {
    setSibuk(peranan); setRalat("")
    const status = await onTanda({ bulan: x.bulan.id, slot: x.slot.id, peranan, batal })
    setSibuk("")
    if (status === "ok") onSiap?.()
    else setRalat(RALAT[status] || RALAT.gagal)
  }
  async function jawab(peranan, cara) {
    setSibuk(peranan); setRalat("")
    const status = await onUrus({ bulan: x.bulan.id, slot: x.slot.id, peranan, cara })
    setSibuk("")
    if (status !== "ok") setRalat(RALAT_URUS[status] || RALAT_URUS.gagal)
  }
  return <>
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
  </>
}

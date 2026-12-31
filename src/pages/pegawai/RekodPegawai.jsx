import { FileText } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { PERANAN, prestasi, senaraiGanti } from "../../biro/pegawai.js"
import { masaSah } from "../../biro/serahan.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import Butang from "../../components/ui/Butang.jsx"
import { Kumpulan, LencanaWaktu } from "../../components/ui/Kumpulan.jsx"
import { PilNama } from "./NamaPegawai.jsx"
import SenaraiTukar from "./SenaraiTukar.jsx"

/** Peratus hadir setiap pegawai dan senarai penggantian sebulan. `kini` = { iso, minit }. Tanpa `onLaporan` = lihat sahaja (portal pengerusi). */
export default function RekodPegawai({ data, kini, menjana, onLaporan, onBukaRancangan, onBatalTukar, sibuk }) {
  const { C } = useTheme()
  const tukar = senaraiGanti(data)
  const tajuk = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "20px 0 8px" }
  const kecil = { fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  return <>
    {PERANAN.map(([p, l]) => (
      <section key={p}>
        <h2 style={tajuk}>Kehadiran {l.toLowerCase()}</h2>
        <Kumpulan>{prestasi(data, p, kini).map(x => (
          <div key={x.nama} style={{ minHeight: 60, display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
            <PilNama nama={x.nama} peranan={l} tim={data.tim} style={{ flex: "0 0 104px" }} />
            <span style={{ flex: 1, minWidth: 0, ...kecil }}>
              {x.waktu > 0 && <span style={{ display: "block" }}>{x.tiba ? `${x.hadir} daripada ${x.tiba} waktu` : "Belum bermula"}</span>}
              {x.waktu > x.tiba && <span style={{ display: "block" }}>Sebulan: {x.waktu} waktu</span>}
              {x.menggantikan > 0 && <span style={{ display: "block" }}>Menggantikan {x.menggantikan} waktu</span>}
            </span>
            {x.peratus !== null && <strong style={{ fontSize: 19, fontWeight: "800" }}>{x.peratus}%</strong>}
          </div>
        ))}</Kumpulan>
      </section>
    ))}
    <p style={{ ...kecil, margin: "12px 2px 0" }}>Dikira setakat waktu solat yang sudah masuk. Waktu yang sudah diganti balik dalam bulan yang sama dikira hadir.</p>
    <h2 style={tajuk}>Rekod penggantian</h2>
    {tukar.length === 0 ? <p style={{ ...kecil, margin: "0 2px" }}>Belum ada penggantian.</p> : (
      <Kumpulan>{tukar.map(x => (
        <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
          <LencanaWaktu waktu={x.waktu} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, overflowWrap: "anywhere" }}>
            <span style={{ display: "block", fontWeight: "700" }}>{x.pengganti} ganti {x.peranan} {x.asal}</span>
            <span style={{ display: "block", ...kecil }}>{x.hari}, {tarikhPenuh(x.tarikh)}</span>
            <span style={{ display: "block", ...kecil }}>{x.jenis === "ganti" ? "Ganti waktu" : "Saguhati digalakkan"}</span>
            {x.tanda && <span style={{ display: "block", ...kecil }}>Ditanda sendiri {masaSah(x.tanda.pada, tarikhPenuh)}</span>}
          </span>
        </div>
      ))}</Kumpulan>
    )}
    {data.tukaran?.length > 0 && <>
      <h2 style={{ ...tajuk, marginBottom: 0 }}>Tukar tugas</h2>
      <SenaraiTukar data={data} sibuk={sibuk} onBatal={onBatalTukar} />
      <p style={{ ...kecil, margin: "12px 2px 0" }}>Tukar tugas tidak menjejaskan kehadiran.</p>
    </>}
    {onLaporan && <Butang ikon={FileText} disabled={menjana} onClick={onLaporan} style={{ marginTop: 26 }}>{menjana ? "Sedang disediakan…" : "Laporan PDF"}</Butang>}
    {onBukaRancangan && <Butang varian="sekunder" onClick={onBukaRancangan} style={{ marginTop: 10 }}>Buka semula rancangan</Butang>}
  </>
}

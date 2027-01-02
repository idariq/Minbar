import { useState } from "react"
import { FileText, History } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { ayatMaklum, ayatMakluman, ayatUrusan, belumMaklum } from "../../biro/urusGanti.js"
import { PERANAN, gantiBerkira, namaPengganti, prestasi } from "../../biro/pegawai.js"
import { masaSah } from "../../biro/serahan.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import { timData } from "../../biro/timPegawai.js"
import Butang from "../../components/ui/Butang.jsx"
import { Kumpulan, LencanaWaktu } from "../../components/ui/Kumpulan.jsx"
import { PilNama } from "./NamaPegawai.jsx"
import SenaraiTukar from "./SenaraiTukar.jsx"
import UrusGanti, { BakiGanti } from "./UrusGanti.jsx"

/** Peratus hadir setiap pegawai dan senarai penggantian sebulan. `kini` = { iso, minit }. `onUrus(x, cara)` membetulkan "dimaklumkan awal". Tanpa `onUrus` = lihat sahaja (portal pengerusi). */
export default function RekodPegawai({ data, kini, menjana, onLaporan, onBukaRancangan, onBatalTukar, onUrus, onLog, sibuk }) {
  const { C } = useTheme()
  const tukar = gantiBerkira(data, kini), [ubah, setUbah] = useState(null)
  const tajuk = { fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "20px 0 8px" }
  const kecil = { fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  return <>
    {PERANAN.map(([p, l]) => (
      <section key={p}>
        <h2 style={tajuk}>Kehadiran {l.toLowerCase()}</h2>
        <Kumpulan>{prestasi(data, p, kini).map(x => (
          <div key={x.nama} style={{ minHeight: 60, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px", padding: "9px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
            <PilNama nama={x.nama} peranan={l} tim={data.tim} style={{ flex: "0 0 104px" }} />
            <span style={{ flex: 1, minWidth: 0, ...kecil }}>
              {x.waktu > 0 && <span style={{ display: "block" }}>{x.hadir} daripada {x.waktu} waktu</span>}
              {x.tidak > 0 && <span style={{ display: "block" }}>Tidak hadir {x.tidak} waktu</span>}
              {x.menggantikan > 0 && <span style={{ display: "block" }}>Menggantikan {x.menggantikan} waktu</span>}
            </span>
            {x.peratus !== null && <strong style={{ fontSize: 19, fontWeight: "800" }}>{x.peratus}%</strong>}
            {ayatMakluman(x.makluman) && <span style={{ flex: "1 0 100%", ...kecil }}>{ayatMakluman(x.makluman)}</span>}
          </div>
        ))}</Kumpulan>
      </section>
    ))}
    <p style={{ ...kecil, margin: "12px 2px 0" }}>Peratus dikira daripada giliran sebulan, jadi ia naik setiap kali pegawai bertugas. Waktu solat yang belum masuk tidak dikira tidak hadir. Waktu yang sudah diganti balik dalam bulan yang sama dikira hadir. Waktu yang dibayar tetap dikira tidak hadir. Makluman awal dicatat berasingan dan tidak mengubah peratus.</p>
    <BakiGanti senarai={tukar} />
    <h2 style={tajuk}>Rekod penggantian</h2>
    {tukar.length === 0 ? <p style={{ ...kecil, margin: "0 2px" }}>Belum ada penggantian.</p> : (
      <Kumpulan>{tukar.map(x => (
        <div key={x.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: `1px solid ${C.border}`, color: C.txt }}>
          <LencanaWaktu waktu={x.waktu} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.4, overflowWrap: "anywhere" }}>
            <span style={{ display: "block", fontWeight: "700" }}>{namaPengganti(x.pengganti, timData(data))} {x.janji ? "sepatutnya menggantikan" : "ganti"} {x.peranan} {x.asal}</span>
            <span style={{ display: "block", ...kecil }}>{x.hari}, {tarikhPenuh(x.tarikh)}</span>
            {(x.janji || x.patut) && <span style={{ display: "block", ...kecil }}>{x.janji ? `Tidak hadir, digantikan oleh ${namaPengganti(x.janji, timData(data))}` : x.patut}</span>}
            <span style={{ display: "block", ...kecil }}>{x.kira === "belum" ? "Akan datang" : ayatUrusan(x)}</span>
            {ayatMaklum(x) && <span style={{ display: "block", ...kecil }}>{ayatMaklum(x)}</span>}
            {belumMaklum(x) && <span style={{ display: "block", ...kecil }}>Belum dijawab: dimaklumkan awal?</span>}
            {x.tanda && <span style={{ display: "block", ...kecil }}>Ditanda sendiri {masaSah(x.tanda.pada, tarikhPenuh)}</span>}
          </span>
          {onUrus && !x.balasan && <Butang varian="sekunder" saiz="sm" penuh={false} disabled={sibuk} aria-label={`Ubah: ${x.waktu}, ${tarikhPenuh(x.tarikh)}`} onClick={() => setUbah(x)} style={{ flexShrink: 0, fontSize: 15 }}>Ubah</Butang>}
        </div>
      ))}</Kumpulan>
    )}
    {data.tukaran?.length > 0 && <>
      <h2 style={{ ...tajuk, marginBottom: 0 }}>Tukar tugas</h2>
      <SenaraiTukar data={data} sibuk={sibuk} onBatal={onBatalTukar} />
      <p style={{ ...kecil, margin: "12px 2px 0" }}>Tukar tugas tidak menjejaskan kehadiran.</p>
    </>}
    {ubah && <UrusGanti x={ubah} onSimpan={cara => onUrus(ubah, cara)} onTutup={() => setUbah(null)} />}
    {onLaporan && <Butang ikon={FileText} disabled={menjana} onClick={onLaporan} style={{ marginTop: 26 }}>{menjana ? "Sedang disediakan…" : "Laporan pegawai"}</Butang>}
    {onLog && <Butang varian="sekunder" ikon={History} onClick={onLog} style={{ marginTop: 10 }}>Log perubahan</Butang>}
    {onBukaRancangan && <Butang varian="sekunder" onClick={onBukaRancangan} style={{ marginTop: 10 }}>Buka semula rancangan</Butang>}
  </>
}

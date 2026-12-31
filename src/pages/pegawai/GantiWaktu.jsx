import { UserX } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { PERANAN, diganti, gantiAuto, jenisGanti, pilihanGanti } from "../../biro/pegawai.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { PilihNama } from "./NamaPegawai.jsx"

/** Merekod pengganti bagi satu waktu. Nama dalam Jadual Asal kekal disimpan. */
export default function GantiWaktu({ slot, tim, onGanti, onTutup }) {
  const { C } = useTheme()
  return (
    <Helaian atas={`${slot.hari}, ${tarikhPenuh(slot.tarikh)}`} tajuk={slot.waktu} sub="Pengganti dipilih terus dan boleh ditukar." onTutup={onTutup}>
      {PERANAN.map(([p, l]) => {
        const asal = slot[`${p}Asal`], ganti = diganti(slot, p), auto = gantiAuto(slot, p, tim)
        return (
          <section key={p} aria-label={l}>
            <h3 style={{ fontSize: 16, lineHeight: 1.4, fontWeight: "700", margin: "0 0 8px" }}>{l}: {asal}{ganti && ` diganti ${slot[p]}`}</h3>
            {!ganti && auto && <Butang varian="sekunder" ikon={UserX} onClick={() => onGanti(p, auto)}>{asal} tidak hadir</Butang>}
            {(ganti || !auto) && <PilihNama peranan={p} tim={tim} label={`Pengganti ${l.toLowerCase()}`} senarai={pilihanGanti(slot, p, tim)} nilai={ganti ? slot[p] : ""} onPilih={n => onGanti(p, n || asal)} />}
            {ganti && <>
              <p role="status" style={{ margin: "10px 0", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }}>
                {jenisGanti(slot[p], tim) === "ganti" ? `${asal} wajib ganti balik satu waktu ${slot[p]} dalam bulan ini. Jika ${asal} maklumkan awal, pilih ganti balik atau bayar dalam tab Rekod.` : `${asal} digalakkan memberi saguhati kepada ${slot[p]}: elaun sebulan ÷ 50 waktu.`}
              </p>
              <Butang varian="sekunder" onClick={() => onGanti(p, asal)}>Kembali kepada {asal}</Butang>
            </>}
          </section>
        )
      })}
      <Butang onClick={onTutup}>Siap</Butang>
    </Helaian>
  )
}

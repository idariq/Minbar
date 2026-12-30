import KadRingkasan from "./KadRingkasan.jsx"

/** Ringkasan bulan lejar tunai untuk bendahari. `lejar` = hasil kiraLejar; `pdf` = { onClick, loading } (pilihan). */
export default function RingkasanLejar({ lejar, dilapor, jumlah, pdf }) {
  const berhutang = lejar.tuntutanAkhir > 0
  return (
    <KadRingkasan {...{ dilapor, jumlah, pdf }} kurang={berhutang || lejar.bakiAkhir < 0}
      label={berhutang ? "Tuntutan kepada bendahari" : "Duit di tangan"} nilai={berhutang ? lejar.tuntutanAkhir : lejar.bakiAkhir}
      nota={berhutang ? `Saguhati didahulukan dengan wang sendiri. Duit di tangan RM ${lejar.bakiAkhir}.` : null}
      kira={[
        [lejar.bukaan < 0 ? "Tuntutan dari bulan lalu" : "Baki dari bulan lalu", lejar.bukaan],
        ["Diterima daripada bendahari", lejar.totalTerima],
        ["Saguhati dan sarapan", -lejar.totalDibayar],
        [lejar.bersih < 0 ? "Tuntutan sekarang" : "Duit di tangan sekarang", lejar.bersih, true],
        ...(lejar.totalDahulu > 0 ? [["Pernah didahulukan (wang sendiri)", lejar.totalDahulu]] : []),
        ...(lejar.totalGanti > 0 ? [["Sudah diganti bendahari", lejar.totalGanti]] : []),
      ]} />
  )
}

import KadRingkasan from "./KadRingkasan.jsx"

/** Ringkasan bulan agihan (sebelum lejar tunai) untuk bendahari. `pdf` = { onClick, loading } (pilihan). */
export default function RingkasanKewangan({ baki, bakiLaluTotal, totalAgihan, totalDibayar, totalGanjak, dilapor, jumlah, pdf }) {
  return (
    <KadRingkasan {...{ dilapor, jumlah, pdf }} label="Baki akhir" nilai={baki}
      kira={[
        ["Baki dari bulan lalu", bakiLaluTotal],
        ["Agihan bendahari", totalAgihan],
        ["Dibayar kepada penceramah", -totalDibayar],
        ["Baki akhir", baki, true],
        ...(totalGanjak > 0 ? [["Ditangguh, akan dianjak", totalGanjak]] : []),
      ]} />
  )
}

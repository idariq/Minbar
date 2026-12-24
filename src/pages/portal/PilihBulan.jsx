import Lungsur from "../../components/ui/Lungsur.jsx"

export default function PilihBulan({ senarai, nilai, onUbah, label = "Pilih bulan" }) {
  return (
    <Lungsur label={label} tajuk={label} nilai={nilai || ""} onUbah={onUbah}
      pilihan={senarai.map(b => ({ nilai: b.id, label: b.label }))}
      style={{ minHeight: 52, fontSize: 17, fontWeight: "700", borderRadius: 16 }} />
  )
}

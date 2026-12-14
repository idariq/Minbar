import Lungsur from "../../components/ui/Lungsur.jsx"

export default function PilihBulan({ senarai, nilai, onUbah, label = "Pilih bulan" }) {
  return (
    <Lungsur label={label} tajuk={label} nilai={nilai || ""} onUbah={onUbah}
      pilihan={senarai.map(b => ({ nilai: b.id, label: b.label }))}
      style={{ minHeight: 48, fontSize: 14, fontWeight: "700", borderRadius: 12, borderWidth: 1.5 }} />
  )
}

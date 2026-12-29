import { useTheme } from "../context/ThemeContext.jsx"

// Hari berturut-turut digabungkan, cth. "1–2, 31"
function julat(m) {
  if (m.julat) return m.julat
  const kumpulan = []
  for (const t of new Set(m.slots.map(s => +(s.tarikh || "").slice(8)).filter(Boolean))) {
    const akhir = kumpulan[kumpulan.length - 1]
    if (akhir && akhir[1] === t - 1) akhir[1] = t
    else kumpulan.push([t, t])
  }
  return kumpulan.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(", ") || m.label
}

/** Minggu 1 hingga 5 dengan julat tarikhnya, sama dalam Kuliah dan Pegawai. `minggu` = hasil mingguPaparan, atau [{ ke, julat }]. `ke` = indeks yang dibuka. */
export default function TabMinggu({ minggu, ke, onKe, style }) {
  const { C } = useTheme()
  return (
    <div role="tablist" aria-label="Tarikh" style={{ display: "flex", gap: 6, padding: "4px 20px 8px", flexShrink: 0, ...style }}>
      {minggu.map((m, i) => (
        <button key={m.ke} type="button" role="tab" aria-label={`Minggu ${m.ke}, ${julat(m)}`} aria-selected={i === ke} onClick={() => onKe(i)} style={{ flex: 1, minWidth: 0, minHeight: 54, padding: 0, lineHeight: 1.25, whiteSpace: "nowrap", letterSpacing: "-0.02em", borderRadius: 16, border: `1px solid ${i === ke ? C.navy : C.border}`, background: i === ke ? C.navy : C.card, color: i === ke ? "white" : C.txt, fontSize: 17, fontWeight: "800", fontFamily: "inherit", cursor: "pointer" }}>M{m.ke}<span style={{ display: "block", fontSize: 13, fontWeight: "600" }}>{julat(m)}</span></button>
      ))}
    </div>
  )
}

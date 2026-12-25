import Pemandangan from "./Pemandangan.jsx"

/** Kepala skrin sebelum masuk (log masuk, PIN portal): pemandangan masjid dengan logo dan nama aplikasi. */
export default function KepalaMinbar({ sub }) {
  return (
    <Pemandangan suriaY={118}>
      <div style={{ position: "absolute", left: 20, right: 20, top: 22, display: "flex", alignItems: "center", gap: 12 }}>
        <img src="/logo-masjid.jpg" alt="" style={{ width: 52, height: 52, borderRadius: "50%", border: "2px solid white", objectFit: "cover", flexShrink: 0 }} onError={e => { e.target.style.display = "none" }} />
        <div>
          <h1 style={{ fontSize: 28, fontWeight: "800", lineHeight: 1.15, letterSpacing: "-0.02em" }}>Minbar</h1>
          <p style={{ fontSize: 15, fontWeight: "500", lineHeight: 1.35, marginTop: 2 }}>{sub}</p>
        </div>
      </div>
    </Pemandangan>
  )
}

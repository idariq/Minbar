import { useTheme } from "../context/ThemeContext.jsx"

/** Sepanduk amaran bila simpan gagal / berlaku konflik edit. `status` = { jenis, mesej } daripada simpanBulan(). */
export default function BannerSimpan({ status, onCubaLagi, onMuatSemula, onTimpa }) {
  const { C } = useTheme()
  if (!status) return null
  const konflik = status.jenis === "konflik"
  const btn = { padding: "8px 14px", borderRadius: 14, fontSize: 15, fontFamily: "inherit", fontWeight: "700", cursor: "pointer", minHeight: 46 }
  return (
    <div role="alert" style={{ background: C.dangerLt, color: C.danger, borderBottom: `1px solid ${C.danger}55`, padding: "12px 20px", fontSize: 15, lineHeight: 1.5 }}>
      <div style={{ fontWeight: "700", marginBottom: 2 }}>
        {konflik ? "Bulan ini sudah dikemas kini oleh orang lain" : "Perubahan gagal disimpan"}
      </div>
      <div style={{ marginBottom: 8 }}>
        {konflik
          ? "Perubahan anda BELUM disimpan. Pilih: muat semula versi terkini (perubahan anda dibuang), atau timpa dengan versi anda."
          : `${status.mesej || "Sambungan bermasalah."} Perubahan anda masih ada pada skrin — jangan tutup halaman.`}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {konflik ? (
          <>
            <button type="button" onClick={onMuatSemula} style={{ ...btn, border: `1px solid ${C.danger}`, background: "transparent", color: C.danger }}>Muat semula (buang perubahan saya)</button>
            <button type="button" onClick={onTimpa} style={{ ...btn, border: "none", background: C.danger, color: "white" }}>Timpa dengan versi saya</button>
          </>
        ) : (
          <button type="button" onClick={onCubaLagi} style={{ ...btn, border: "none", background: C.danger, color: "white" }}>Cuba lagi</button>
        )}
      </div>
    </div>
  )
}

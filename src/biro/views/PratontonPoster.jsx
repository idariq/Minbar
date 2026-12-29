import { useEffect, useRef, useState } from "react"
import { Download, MessageCircle, Share2, X } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { LatarLangit } from "../../components/ui/Langit.jsx"
import { useUi } from "../../context/UiContext.jsx"

/** Data URL (base64) → fail, segerak supaya menu kongsi masih dikira hasil ketukan pengguna. */
function keFail({ dataUrl, filename }) {
  const bait = Uint8Array.from(atob(dataUrl.split(",")[1]), c => c.charCodeAt(0))
  return new File([bait], filename, { type: dataUrl.slice(5, dataUrl.indexOf(";")) })
}
const bolehKongsi = () => !!navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] })

/** Pratonton skrin penuh poster / jadual mingguan / kad penceramah: poster dan jadual dikongsi sebagai gambar melalui menu kongsi telefon
 *  `poster.pdf` = { url, namaFail }: muat turun memberi PDF, bukan gambar.
 *  `tindakan` = { label, ikon, onTekan }: butang tambahan di atas gambar.
 *  `atas` / `bawah` = kawalan tambahan di atas dan di bawah gambar; `onLeret(±1)` = gambar dileret ke kiri atau kanan; `sibuk` = gambar sedang disediakan.
 *  Gambar melintang (`poster.lebar`) dibuka setinggi skrin dan dileret ke sisi; tekan gambar untuk melihat semuanya.
 *  (muat turun sahaja jika peranti tidak menyokongnya); kad dihantar terus kepada penceramah melalui WhatsApp. */
export default function PratontonPoster({ poster, onTutup, tindakan, atas, bawah, onLeret, sibuk }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [penuh, setPenuh] = useState(false)
  const sentuh = useRef(null)
  // PDF dilepaskan daripada ingatan seminit selepas ditutup, supaya muat turun sempat selesai
  const urlPdf = poster?.pdf?.url
  useEffect(() => (urlPdf ? () => setTimeout(() => URL.revokeObjectURL(urlPdf), 60000) : undefined), [urlPdf])
  if (!poster) return null
  const butang = { flex: 1, minHeight: 52, borderRadius: 16, border: "none", fontSize: 16, fontWeight: "700", fontFamily: "inherit", textDecoration: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, boxShadow: "0 3px 10px rgba(0,0,0,0.3)" }

  async function kongsiPoster() {
    try {
      await navigator.share({ files: [keFail(poster)] })
    } catch (e) {
      if (e?.name !== "AbortError") notis("Gambar tidak dapat dikongsi. Tekan Muat turun, kemudian lampirkan gambar itu.")   // AbortError = pengguna menutup menu
    }
  }

  function hantarKad() {
    const { namaPenceramah: np, noTel, bulanLabel, takwimLabel, dataUrl, filename } = poster
    const sapaan = np.includes("Ustazah") ? "Ustazah" : "Ustaz"
    const jenis = (takwimLabel || "Takwim Kuliah").replace("Takwim ", "").toLowerCase()
    const mesej = `Assalamualaikum ${sapaan}, berikut disertakan takwim ${jenis} bulan ${bulanLabel} sebagai rujukan. Jika terdapat sebarang perubahan, mohon maklumkan kepada saya lebih awal. Terima kasih ${sapaan}.`
    const no = (noTel || "").replace(/[^0-9]/g, "").replace(/^0/, "60")
    if (!no) { notis("Sila tambah nombor telefon penceramah ini dalam Tetapan."); return }
    window.open(`https://wa.me/${no}?text=${encodeURIComponent(mesej)}`, "_blank")
    // Gambar dimuat turun sekali supaya boleh dilampirkan dalam perbualan
    const a = document.createElement("a"); a.href = dataUrl; a.download = filename
    document.body.appendChild(a); a.click(); document.body.removeChild(a)
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={poster.tajuk || (poster.isKad ? "Kad penceramah" : "Poster")} style={{ position: "fixed", inset: 0, zIndex: 10000, background: C.navyDk, color: "white", display: "flex", flexDirection: "column" }}>
      <LatarLangit />
      <div style={{ position: "relative", display: "flex", justifyContent: tindakan || atas ? "space-between" : "flex-end", alignItems: "center", padding: `8px 12px ${tindakan || atas ? 10 : 4}px 20px`, flexShrink: 0 }}>
        {atas}
        {tindakan && <button type="button" onClick={tindakan.onTekan} style={{ ...butang, flex: "none", minHeight: 48, padding: "0 18px", background: "white", color: C.navy }}><tindakan.ikon size={20} aria-hidden="true" /> {tindakan.label}</button>}
        <button type="button" aria-label="Tutup" onClick={onTutup} style={{ width: 48, height: 48, border: "none", background: "none", color: "white", cursor: "pointer", display: "grid", placeItems: "center" }}><X size={26} aria-hidden="true" /></button>
      </div>
      {poster.lebar && !penuh ? (
        <div role="region" aria-label="Leret untuk melihat hari lain" tabIndex={0} style={{ position: "relative", flex: 1, minHeight: 0, overflowX: "auto", overflowY: "hidden", padding: "0 16px" }}>
          <button type="button" aria-label="Lihat keseluruhan gambar" onClick={() => setPenuh(true)} style={{ height: "100%", padding: 0, border: "none", background: "none", cursor: "zoom-out", display: "block" }}>
            <img src={poster.dataUrl} alt={poster.filename} style={{ height: "100%", maxWidth: "none", boxSizing: "border-box", border: "4px solid white", borderRadius: 16, display: "block" }} />
          </button>
        </div>
      ) : <div aria-busy={sibuk || undefined} onClick={poster.lebar ? () => setPenuh(false) : undefined}
        onTouchStart={onLeret && (e => { sentuh.current = e.touches.length === 1 ? e.touches[0].clientX : null })}
        onTouchEnd={onLeret && (e => { const d = sentuh.current === null ? 0 : e.changedTouches[0].clientX - sentuh.current; sentuh.current = null; if (Math.abs(d) > 50) onLeret(d < 0 ? 1 : -1) })} style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 16px" }}>
        {!poster.dataUrl ? <p role="status" style={{ fontSize: 17, textAlign: "center", lineHeight: 1.5, maxWidth: 320 }}>{poster.mesej || "Menyediakan poster…"}</p>
          : <img src={poster.dataUrl} alt={poster.filename} style={{ opacity: sibuk ? 0.55 : 1, transition: "opacity .15s", maxWidth: "100%", maxHeight: "100%", objectFit: "contain", boxSizing: "border-box", border: "4px solid white", borderRadius: 16, boxShadow: "0 8px 22px rgba(0,0,0,0.4)", display: "block" }} />}
      </div>}
      {bawah}
      {poster.lebar && <p style={{ position: "relative", margin: "10px 20px 0", padding: "8px 14px", borderRadius: 14, background: C.navyDk, textAlign: "center", fontSize: 15, lineHeight: 1.4 }}>{penuh ? "Tekan gambar untuk besarkan." : "Leret ke sisi untuk hari lain. Tekan gambar untuk lihat semua."}</p>}
      <div style={{ position: "relative", width: "100%", maxWidth: 600, margin: "0 auto", display: "flex", gap: 10, padding: "14px 20px calc(16px + env(safe-area-inset-bottom))", flexShrink: 0 }}>
        <a href={urlPdf || poster.dataUrl} download={poster.pdf?.namaFail || poster.filename} onClick={e => { if (!poster.dataUrl || sibuk) e.preventDefault(); else if (!poster.kekal) onTutup() }} aria-disabled={!poster.dataUrl || sibuk || undefined} style={{ ...butang, background: "white", color: C.navy, opacity: poster.dataUrl ? 1 : 0.6 }}><Download size={20} aria-hidden="true" /> {urlPdf ? "Simpan PDF" : "Muat turun"}</a>
        {poster.isKad && <button type="button" onClick={hantarKad} style={{ ...butang, background: C.hijauPadat, color: "white" }}><MessageCircle size={20} aria-hidden="true" /> WhatsApp</button>}
        {!poster.isKad && bolehKongsi() && <button type="button" onClick={kongsiPoster} disabled={!poster.dataUrl || sibuk} style={{ ...butang, opacity: poster.dataUrl ? 1 : 0.6, background: C.hijauPadat, color: "white" }}><Share2 size={20} aria-hidden="true" /> Kongsi</button>}
      </div>
    </div>
  )
}

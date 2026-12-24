import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"

/** Pratonton skrin penuh poster / kad penceramah: muat turun, dan kongsi WhatsApp (kad sahaja). */
export default function PratontonPoster({ poster, onTutup }) {
  const { C } = useTheme()
  const { notis } = useUi()
  if (!poster) return null
  return (
      <div
        onClick={() => onTutup()}
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", zIndex: 10000,
                 display: "flex", flexDirection: "column", alignItems: "center",
                 justifyContent: "center", gap: 16 }}
      >
        <img
          src={poster.dataUrl}
          alt="Preview Poster"
          onClick={e => e.stopPropagation()}
          style={{ maxWidth: "92vw", maxHeight: "78vh", borderRadius: 8,
                   boxShadow: "0 8px 40px rgba(0,0,0,0.6)", display: "block" }}
        />
        <div onClick={e => e.stopPropagation()} style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", maxWidth: "92vw", textAlign: "center", wordBreak: "break-all" }}>
          {poster.filename}
        </div>
        <div onClick={e => e.stopPropagation()} style={{ display: "flex", gap: 12 }}>
          <button
            onClick={() => onTutup()}
            style={{ padding: "10px 28px", borderRadius: 8, border: "1.5px solid #6b7280",
                     background: C.slate, color: "#fff", cursor: "pointer",
                     fontSize: 14, fontWeight: 600 }}
          >
            Tutup
          </button>
          <a
            href={poster.dataUrl}
            download={poster.filename}
            onClick={() => onTutup()}
            style={{ padding: "10px 28px", borderRadius: 8, border: "none",
                     background: C.purpleDk, color: "#fff", cursor: "pointer",
                     fontSize: 14, fontWeight: 700, textDecoration: "none",
                     display: "flex", alignItems: "center", gap: 6 }}
          >
            ⬇ Muat Turun
          </a>
          {poster.isKad && (
            <button
              onClick={() => {
                const { namaPenceramah: np, noTel, bulanLabel, takwimLabel: tl, dataUrl, filename: fn } = poster
                const sapaanPrefix = np.includes("Ustazah") ? "Ustazah" : "Ustaz"
                const jenisTakwim = (tl || "TAKWIM KULIAH").replace("TAKWIM ", "").toLowerCase()
                const mesej = `Assalamualaikum ${sapaanPrefix}, berikut disertakan takwim ${jenisTakwim} bulan ${bulanLabel} sebagai rujukan. Jika terdapat sebarang perubahan, mohon maklumkan kepada saya lebih awal. Terima kasih ${sapaanPrefix}.`
                const no = (noTel || "").replace(/[^0-9]/g, "").replace(/^0/, "60")
                if (!no) { notis("Sila tambah no. telefon dalam profil penceramah."); return }
                // Buka chat ustaz terus dengan teks pre-filled
                window.open(`https://wa.me/${no}?text=${encodeURIComponent(mesej)}`, "_blank")
                // Auto-download image supaya boleh dilampirkan dalam chat
                const a = document.createElement("a"); a.href = dataUrl; a.download = fn
                document.body.appendChild(a); a.click(); document.body.removeChild(a)
              }}
              style={{ padding: "10px 20px", borderRadius: 8, border: "none",
                       background: C.wa, color: "#fff", cursor: "pointer",
                       fontSize: 14, fontWeight: 700 }}
            >
              📲 Kongsi
            </button>
          )}
        </div>
      </div>
  )
}

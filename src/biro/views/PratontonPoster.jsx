import { useEffect, useRef } from "react"
import { Download, MessageCircle, Share2, X } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { LatarLangit } from "../../components/ui/Langit.jsx"
import { muatTurun, namaUnik } from "../../muatTurun.js"
import { useUi } from "../../context/UiContext.jsx"

/** Data URL (base64) → fail, segerak supaya menu kongsi masih dikira hasil ketukan pengguna. */
function keFail({ dataUrl, filename }) {
  const bait = Uint8Array.from(atob(dataUrl.split(",")[1]), c => c.charCodeAt(0))
  return new File([bait], filename, { type: dataUrl.slice(5, dataUrl.indexOf(";")) })
}
const bolehKongsi = () => !!navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] })

/** Pratonton skrin penuh poster / Jadual A2 / kad penceramah: poster dan jadual dikongsi sebagai gambar melalui menu kongsi telefon
 *  `poster.pdf` = { url, namaFail }: PDF untuk dicetak, di samping muat turun gambar.
 *  `poster.bulan` = nama bulan, ditulis besar di atas gambar supaya kad bulan lain tidak terhantar.
 *  `atas` / `bawah` = kawalan tambahan di atas dan di bawah gambar; `onLeret(±1)` = gambar dileret ke kiri atau kanan; `sibuk` = gambar sedang disediakan.
 *  Gambar melintang (`poster.lebar`) memenuhi lebar skrin dan ruang antara butang, dan dileret ke sisi untuk hari lain.
 *  `poster.lekat` = { kiri, atas, bawah } (pecahan gambar): lajur kiri yang kekal nampak semasa dileret, cth. waktu solat pada papan; `poster.nisbah` = lebar / tinggi gambar.
 *  `onTekan(x, y)` = gambar melintang ditekan pada pecahan lebar dan tinggi itu; `children` = tetingkap di atas pratonton ini.
 *  `poster.paparan` = gambar untuk skrin sahaja (cth. bertanda hari ini), dibuka pada `poster.tengah` (pecahan lebar); yang dimuat turun dan dikongsi tetap `dataUrl`.
 *  Tanpa `atas` dan `poster.bulan`, ia bermula dari tepi atas skrin dan butang Tutup terapung di sudut kanannya; `poster.potongKaki` = pecahan bawah gambar yang tidak dipaparkan.
 *  `tanpaButang` = tiada muat turun dan kongsi di bawah, supaya gambar memenuhi skrin; `sudut` = { ikon, label, klik }: butang kecil di sebelah Tutup.
 *  (muat turun sahaja jika peranti tidak menyokongnya); kad dihantar terus kepada penceramah melalui WhatsApp.
 *  `poster.tanpaNombor` = jika nombornya tiada, WhatsApp meminta pengguna memilih kenalan (imam jemputan biasanya tiada dalam Rujukan). */
export default function PratontonPoster({ poster, onTutup, atas, bawah, onLeret, onTekan, sibuk, tanpaButang, sudut, children }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const sentuh = useRef(null), tatal = useRef(null)
  const tengah = poster?.tengah, kiri = poster?.lekat?.kiri
  useEffect(() => {
    const el = tatal.current
    if (el && tengah) el.scrollLeft = (tengah - kiri / 2) * el.scrollWidth - el.clientWidth / 2
  }, [tengah, kiri]) // tidak dialihkan apabila gambar yang sama dilukis semula
  // PDF dilepaskan daripada ingatan seminit selepas ditutup, supaya muat turun sempat selesai
  const urlPdf = poster?.pdf?.url
  useEffect(() => (urlPdf ? () => setTimeout(() => URL.revokeObjectURL(urlPdf), 60000) : undefined), [urlPdf])
  if (!poster) return null
  const penuh = poster.lebar && !atas && !poster.bulan
  const butang = { flex: 1, minHeight: 52, borderRadius: 16, border: "none", fontSize: 16, fontWeight: "700", fontFamily: "inherit", textDecoration: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, boxShadow: "0 3px 10px rgba(0,0,0,0.3)" }

  const muat = (href, nama, label, sebut) => <a href={href} download={nama} aria-label={sebut} onClick={e => { if (!poster.dataUrl || sibuk) return e.preventDefault(); e.currentTarget.download = namaUnik(nama); if (!poster.kekal) onTutup() }} aria-disabled={!poster.dataUrl || sibuk || undefined} style={{ ...butang, background: "white", color: C.navy, opacity: poster.dataUrl ? 1 : 0.6 }}><Download size={20} aria-hidden="true" /> {label}</a>

  function tekan(e) {
    const g = e.currentTarget.getBoundingClientRect()
    if (e.clientX - tatal.current.getBoundingClientRect().left < poster.lekat.kiri * g.width) return // lajur yang melekat, bukan hari di belakangnya
    onTekan((e.clientX - g.left) / g.width, (e.clientY - g.top) / g.height)
  }

  async function kongsiPoster() {
    try {
      await navigator.share({ files: [keFail(poster)] })
    } catch (e) {
      if (e?.name !== "AbortError") notis("Gambar tidak dapat dikongsi. Tekan Muat turun, kemudian lampirkan gambar itu.")   // AbortError = pengguna menutup menu
    }
  }

  function hantarKad() {
    const { noTel, mesej, dataUrl, filename } = poster
    const no = (noTel || "").replace(/[^0-9]/g, "").replace(/^0/, "60")
    if (!no && !poster.tanpaNombor) { notis("Sila tambah nombor telefon penceramah ini dalam Tetapan."); return }
    window.open(`https://wa.me/${no}?text=${encodeURIComponent(mesej)}`, "_blank")
    // Gambar dimuat turun sekali supaya boleh dilampirkan dalam perbualan
    muatTurun(dataUrl, filename)
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={poster.tajuk || (poster.isKad ? "Kad penceramah" : "Poster")} style={{ position: "fixed", inset: 0, zIndex: 10000, background: C.navyDk, color: "white", display: "flex", flexDirection: "column" }}>
      <LatarLangit />
      <div style={{ ...(penuh ? { position: "absolute", top: 0, right: 0, zIndex: 1 } : { position: "relative" }), display: "flex", justifyContent: atas || poster.bulan ? "space-between" : "flex-end", alignItems: "center", padding: penuh ? "4px 6px" : poster.lebar ? "2px 8px 2px 20px" : `8px 12px ${atas || poster.bulan ? 10 : 4}px 20px`, flexShrink: 0 }}>
        {atas || (poster.bulan && <p style={{ margin: 0, padding: "7px 18px", borderRadius: 25, background: "rgba(8,18,32,0.72)", fontSize: 22, lineHeight: 1.3, fontWeight: "800", letterSpacing: "-0.02em" }}>{poster.bulan}</p>)}
        {sudut && <button type="button" aria-label={sudut.label} onClick={sudut.klik} style={{ width: 44, height: 44, marginRight: 6, borderRadius: "50%", border: "none", background: "rgba(8,18,32,0.82)", color: "white", cursor: "pointer", display: "grid", placeItems: "center" }}><sudut.ikon size={22} aria-hidden="true" /></button>}
        <button type="button" aria-label="Tutup" onClick={onTutup} style={{ width: penuh ? 44 : 48, height: penuh ? 44 : 48, borderRadius: "50%", border: "none", background: penuh ? "rgba(8,18,32,0.82)" : "none", color: "white", cursor: "pointer", display: "grid", placeItems: "center" }}><X size={26} aria-hidden="true" /></button>
      </div>
      {poster.lebar ? (
        <div ref={tatal} role="region" aria-label={`${poster.tajuk || "Gambar"}. Leret ke sisi untuk hari lain`} tabIndex={0} style={{ position: "relative", flex: 1, minHeight: 0, overflowX: "auto", overflowY: "hidden", overscrollBehaviorX: "contain", display: "flex", background: "white" }}>
          {!poster.lekat ? <img src={poster.dataUrl} alt={poster.filename} style={{ height: "100%", maxWidth: "none", flexShrink: 0, margin: "0 auto", display: "block" }} /> : <div onClick={onTekan && tekan} style={{ cursor: onTekan && "pointer", position: "relative", height: `${100 / (1 - poster.potongKaki)}%`, aspectRatio: poster.nisbah, flexShrink: 0, margin: "0 auto" }}>
            <div aria-hidden="true" data-lekat="" style={{ position: "sticky", left: 0, zIndex: 1, width: `${poster.lekat.kiri * 100}%`, height: "100%", overflow: "hidden", pointerEvents: "none", clipPath: `inset(${poster.lekat.atas * 100}% 0 ${poster.lekat.bawah * 100}% 0)` }}>
              <img src={poster.paparan || poster.dataUrl} alt="" style={{ position: "absolute", left: 0, top: 0, height: "100%", maxWidth: "none", display: "block" }} />
            </div>
            <img src={poster.paparan || poster.dataUrl} alt={poster.filename} style={{ position: "absolute", left: 0, top: 0, height: "100%", maxWidth: "none", display: "block" }} />
          </div>}
        </div>
      ) : <div aria-busy={sibuk || undefined}
        onTouchStart={onLeret && (e => { sentuh.current = e.touches.length === 1 ? e.touches[0].clientX : null })}
        onTouchEnd={onLeret && (e => { const d = sentuh.current === null ? 0 : e.changedTouches[0].clientX - sentuh.current; sentuh.current = null; if (Math.abs(d) > 50) onLeret(d < 0 ? 1 : -1) })} style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 16px" }}>
        {!poster.dataUrl ? <p role="status" style={{ fontSize: 17, textAlign: "center", lineHeight: 1.5, maxWidth: 320 }}>{poster.mesej || "Menyediakan poster…"}</p>
          : <img src={poster.dataUrl} alt={poster.filename} style={{ opacity: sibuk ? 0.55 : 1, transition: "opacity .15s", maxWidth: "100%", maxHeight: "100%", objectFit: "contain", boxSizing: "border-box", border: "4px solid white", borderRadius: 16, boxShadow: "0 8px 22px rgba(0,0,0,0.4)", display: "block" }} />}
      </div>}
      {bawah}
      {tanpaButang ? <div style={{ flexShrink: 0, height: "env(safe-area-inset-bottom)" }} /> : <div style={{ position: "relative", width: "100%", maxWidth: 600, margin: "0 auto", display: "flex", gap: 10, padding: `${poster.lebar ? 10 : 14}px 20px calc(${poster.lebar ? 10 : 16}px + env(safe-area-inset-bottom))`, flexShrink: 0 }}>
        {muat(poster.dataUrl, poster.filename, urlPdf ? "Gambar" : "Muat turun", urlPdf && "Simpan gambar")}
        {urlPdf && muat(urlPdf, poster.pdf.namaFail, "PDF", "Simpan PDF")}
        {poster.isKad && <button type="button" onClick={hantarKad} style={{ ...butang, background: C.hijauPadat, color: "white" }}><MessageCircle size={20} aria-hidden="true" /> WhatsApp</button>}
        {!poster.isKad && bolehKongsi() && <button type="button" onClick={kongsiPoster} disabled={!poster.dataUrl || sibuk} style={{ ...butang, opacity: poster.dataUrl ? 1 : 0.6, background: C.hijauPadat, color: "white" }}><Share2 size={20} aria-hidden="true" /> Kongsi</button>}
      </div>}
      {children}
    </div>
  )
}

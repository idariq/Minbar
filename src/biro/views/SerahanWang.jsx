import { useEffect, useRef, useState } from "react"
import { Check, Minus, Plus } from "lucide-react"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import Butang from "../../components/ui/Butang.jsx"
import { Kumpulan } from "../../components/ui/Kumpulan.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import { kiraLejar, terimaanKosong } from "../lejar.js"
import { rm, tarikhPanjang } from "../ringkasan.js"
import { cukupHingga, hinggaLalai, kiraSerahan, masaSah, mulaCadangan, slotSerahan } from "../serahan.js"
import { formatTarikh, hariDari } from "../tarikh.js"
import { sekarangMalaysia } from "../waktuSolat.js"

const hariTarikh = iso => `${hariDari(iso)}, ${formatTarikh(iso)}`

/** Skrin penuh untuk ditunjukkan kepada bendahari: jumlah dikira dari slot mula hingga tarikh dipilih, kemudian "Sahkan".
 *  `mulaId` = slot yang ditekan (pilihan). `terimaId` = terimaan sedia ada yang hanya perlu disahkan. */
export default function SerahanWang({ data, bulan, kemas, mulaId, terimaId, onTutup, statusSimpan, teksSimpan }) {
  const { C } = useTheme()
  const hariIni = sekarangMalaysia().iso
  const senarai = slotSerahan(data, bulan)
  const asal = (data.terimaan || []).find(t => t.id === terimaId)
  const [mula, setMula] = useState(() => mulaId || mulaCadangan(data, senarai, hariIni))
  const [hingga, setHingga] = useState(() => hinggaLalai(senarai, mula))
  const [taip, setTaip] = useState(() => (asal || mula ? null : ""))   // null = jumlah dikira; teks = jumlah lain
  const [id] = useState(() => terimaId || terimaanKosong().id)
  // Bulan hadapan dibuka awal: tarikh terima tetap hari ini; bulan lepas: hari terakhir bulan itu
  const [tarikh, setTarikh] = useState(() => asal?.tarikh || (hariIni.slice(0, 7) > bulan ? `${bulan}-${new Date(+bulan.slice(0, 4), +bulan.slice(5), 0).getDate()}` : hariIni))
  const [siap, setSiap] = useState(null)   // rekod yang baru disimpan
  const refAkar = useRef(null), refTajuk = useRef(null)
  useKembaliSistem(true, onTutup)
  const refTutup = useRef(onTutup)
  useEffect(() => { refTutup.current = onTutup })
  useEffect(() => {
    const dahulu = document.activeElement
    const tekan = e => {
      if (e.key === "Escape") return refTutup.current()
      if (e.key !== "Tab") return
      const f = [...refAkar.current.querySelectorAll("button:not(:disabled), input")]
      const i = f.indexOf(document.activeElement)
      if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus() }
    }
    document.addEventListener("keydown", tekan)
    return () => { document.removeEventListener("keydown", tekan); dahulu?.focus?.({ preventScroll: true }) }
  }, [])
  useEffect(() => { refTajuk.current?.focus({ preventScroll: true }) }, [siap])

  const iMula = senarai.findIndex(x => x.slot.id === mula)
  const k = kiraSerahan(data, bulan, mula, hingga)
  const jumlah = asal ? Number(asal.jumlah) || 0 : taip === null ? k.jumlah : Number(taip) || 0
  const lain = taip !== null
  const akhir = lain ? cukupHingga(senarai, mula, jumlah - k.ganti) : null
  const hariAda = iMula < 0 ? [] : [...new Set(senarai.slice(iMula).map(x => x.iso))]
  const iHingga = hariAda.indexOf(hingga)

  function ubahMula(n) {
    const x = senarai[iMula + n]
    setMula(x.slot.id)
    if (x.iso > hingga) setHingga(x.iso)
  }
  function simpan(sah) {
    const disahkan = sah ? new Date().toISOString() : undefined
    const tutupPada = lain ? akhir?.iso : hingga
    const rekod = asal ? { ...asal, disahkan } : { ...terimaanKosong(tarikh), id, jumlah, ...(iMula >= 0 && tutupPada ? { mula: senarai[iMula].iso, hingga: tutupPada } : {}), ...(sah ? { disahkan } : {}) }
    kemas(d => { d.terimaan = [...(d.terimaan || []).filter(t => t.id !== rekod.id), rekod].sort((x, y) => (x.tarikh || "").localeCompare(y.tarikh || "")) })
    setSiap(rekod)
  }

  const kad = { background: C.rona.hijau[0], border: "4px solid white", borderRadius: 26, padding: "16px 18px 18px", textAlign: "center", boxShadow: "0 6px 16px rgba(15,35,64,0.22)" }
  const besar = { fontSize: 54, fontWeight: "800", letterSpacing: "-0.03em", lineHeight: 1.15, fontVariantNumeric: "tabular-nums", color: C.rona.hijau[1] }
  const nota = { margin: "12px 0 0", fontSize: 15, lineHeight: 1.45, color: C.txtMuted }
  const butang = { minHeight: 54, borderRadius: 18, fontSize: 17 }
  const baris = (kiri, kanan, tebal) => (
    <div key={kiri} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", fontSize: tebal ? 18 : 16, fontWeight: tebal ? "800" : "500", lineHeight: 1.35, borderTop: `1px solid ${C.border}`, color: C.txt }}>
      <span>{kiri}</span><span style={{ fontWeight: tebal ? "800" : "700", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{kanan}</span>
    </div>
  )
  const langkah = (label, teks, sub, kurang, tambah) => (
    <div role="group" aria-label={label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0" }}>
      {[[Minus, kurang, "awal"], null, [Plus, tambah, "lewat"]].map((x, i) => x ? (
        <button key={i} type="button" disabled={!x[1]} onClick={x[1] || undefined} aria-label={`${label} lebih ${x[2]}`}
          style={{ width: 52, height: 52, borderRadius: 26, border: `1.5px solid ${C.medanTepi}`, background: C.card, color: C.navyTxt, display: "grid", placeItems: "center", flexShrink: 0, cursor: x[1] ? "pointer" : "default", opacity: x[1] ? 1 : 0.35 }}>
          {(I => <I size={24} aria-hidden="true" />)(x[0])}
        </button>
      ) : (
        <div key={i} aria-live="polite" style={{ flex: 1, minWidth: 0, textAlign: "center", lineHeight: 1.3 }}>
          <div style={{ fontSize: 14, fontWeight: "600", color: C.txtMuted }}>{label}</div>
          <div style={{ fontSize: 18, fontWeight: "800", color: C.txt }}>{teks}</div>
          {sub && <div style={{ fontSize: 14, color: C.txtMuted }}>{sub}</div>}
        </div>
      ))}
    </div>
  )

  const lejar = siap ? kiraLejar(data, bulan) : null
  return (
    <div ref={refAkar} role="dialog" aria-modal="true" aria-label="Serahan wang" style={{ position: "fixed", inset: 0, zIndex: 210, background: C.bg, color: C.txt, display: "flex", flexDirection: "column" }}>
      <BarTajuk tajuk="Serahan wang" sub={data.masjid || "Bendahari kepada Biro Pendidikan"} onKembali={onTutup} />
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 20px 24px" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          {siap ? (
            <section style={{ ...kad, padding: "26px 20px" }}>
              {siap.disahkan && <span aria-hidden="true" style={{ width: 92, height: 92, margin: "0 auto 12px", borderRadius: "50%", border: "7px solid white", background: C.hijauPadat, color: "white", display: "grid", placeItems: "center", boxShadow: "0 4px 8px rgba(15,35,64,0.25)" }}><Check size={52} strokeWidth={3.5} /></span>}
              <h2 ref={refTajuk} tabIndex={-1} style={{ fontSize: 25, fontWeight: "800", lineHeight: 1.3, outline: "none" }}>{siap.disahkan ? "Sudah disahkan" : "Sudah direkod"}</h2>
              <div style={besar}>{rm(siap.jumlah)}</div>
              <div style={{ fontSize: 16, fontWeight: "600", lineHeight: 1.5 }}>{siap.disahkan ? `Bendahari, ${masaSah(siap.disahkan)}` : "Belum disahkan oleh bendahari"}</div>
            </section>
          ) : (
            <section style={kad}>
              <h2 ref={refTajuk} tabIndex={-1} style={{ fontSize: 17, fontWeight: "700", outline: "none" }}>Jumlah diserahkan</h2>
              <div aria-live="polite" style={besar}>{rm(jumlah)}</div>
              <div style={{ fontSize: 16, fontWeight: "600" }}>{hariDari(tarikh) && `${hariDari(tarikh)}, `}{tarikhPanjang(tarikh)}</div>
            </section>
          )}

          {siap ? (<>
            <Kumpulan style={{ marginTop: 16 }}>
              {baris(lejar.bersih < 0 ? "Tuntutan yang masih ada" : "Duit di tangan sekarang", rm(Math.abs(lejar.bersih)), true)}
              {siap.hingga && baris("Untuk kuliah", siap.mula === siap.hingga ? formatTarikh(siap.mula) : `${formatTarikh(siap.mula)} hingga ${formatTarikh(siap.hingga)}`)}
            </Kumpulan>
            <p role="status" style={{ ...nota, textAlign: "center", ...(statusSimpan ? { color: C.warningTxt, fontWeight: "700" } : {}) }}>{statusSimpan ? "Belum tersimpan. Tekan Selesai, kemudian cuba simpan semula." : teksSimpan}</p>
            <Butang onClick={onTutup} style={{ ...butang, marginTop: 16 }}>Selesai</Butang>
          </>) : (<>
            {!asal && iMula >= 0 && (
              <Kumpulan style={{ marginTop: 16 }}>
                {langkah("Mula", hariTarikh(senarai[iMula].iso), senarai[iMula].slot.waktu !== hariDari(senarai[iMula].iso) && senarai[iMula].slot.waktu, iMula > 0 && (() => ubahMula(-1)), iMula < senarai.length - 1 && (() => ubahMula(1)))}
                {!lain && <div style={{ borderTop: `1px solid ${C.border}` }}>{langkah("Hingga", hariTarikh(hingga), null, iHingga > 0 && (() => setHingga(hariAda[iHingga - 1])), iHingga < hariAda.length - 1 && (() => setHingga(hariAda[iHingga + 1])))}</div>}
              </Kumpulan>
            )}
            {!asal && lain && (
              <div style={{ marginTop: 16 }}>
                <Medan label="Berapa bendahari beri? (RM)" inputMode="numeric" value={taip} onChange={e => setTaip(e.target.value.replace(/\D/g, "").slice(0, 6))} jarak={0} style={{ minHeight: 64, fontSize: 28, fontWeight: 800, borderRadius: 18 }} />
                {jumlah > 0 && iMula >= 0 && <p aria-live="polite" style={{ ...nota, fontSize: 16, fontWeight: "600", color: C.txt }}>
                  {k.ganti > 0 && `RM ${Math.min(jumlah, k.ganti)} ganti wang sendiri. `}
                  {akhir ? `Cukup hingga ${hariTarikh(akhir.iso)}, ${akhir.slot.waktu}.` : jumlah < k.ganti ? `Masih kurang RM ${k.ganti - jumlah} untuk ganti.` : "Tiada lebihan untuk kuliah seterusnya."}
                </p>}
              </div>
            )}
            {!asal && !lain && (
              <Kumpulan style={{ marginTop: 14 }}>
                <h3 style={{ fontSize: 16, fontWeight: "800", padding: "8px 0" }}>Untuk kuliah ini</h3>
                {k.hari.map(h => baris(`${hariTarikh(h.iso)} (${h.bil} kuliah)`, rm(h.kos)))}
                {k.ganti > 0 && baris("Ganti wang sendiri", rm(k.ganti))}
                {baris("Jumlah", rm(k.jumlah), true)}
              </Kumpulan>
            )}
            {k.bertindih && !asal && <p style={{ ...nota, color: C.warningTxt, fontWeight: "700" }}>Serahan {formatTarikh(k.bertindih.tarikh)} (RM {k.bertindih.jumlah}) sudah meliputi hingga {hariTarikh(k.bertindih.hingga)}. Semak tarikh mula.</p>}
            {k.bakiBebas > 0 && !asal && <p style={nota}>Masih ada RM {k.bakiBebas} di tangan daripada serahan sebelum ini. Tidak ditolak daripada jumlah di atas.</p>}
            <Butang disabled={!jumlah || !tarikh} onClick={() => simpan(true)} style={{ minHeight: 70, borderRadius: 20, fontSize: 22, fontWeight: "800", marginTop: 18, background: C.hijauPadat }}>Sahkan {rm(jumlah)}</Butang>
            {!asal && <>
              {iMula >= 0 && <Butang varian="sekunder" onClick={() => setTaip(lain ? null : "")} style={{ ...butang, marginTop: 12, background: C.card, color: C.navyTxt }}>{lain ? "Guna jumlah yang dikira" : "Jumlah lain"}</Butang>}
              <div style={{ marginTop: 18 }}><Medan label="Tarikh terima" type="date" value={tarikh} onChange={e => setTarikh(e.target.value)} jarak={0} /></div>
              <Butang varian="hantu" disabled={!jumlah || !tarikh} onClick={() => simpan(false)} style={{ ...butang, marginTop: 6, fontSize: 16, color: C.navyTxt }}>Bendahari tiada, rekod dahulu</Butang>
            </>}
          </>)}
        </div>
      </div>
    </div>
  )
}

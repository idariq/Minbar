import { useTheme } from "../context/ThemeContext.jsx"
import { WAKTU_RONA } from "../constants/theme.js"
import { useLeretGelongsor } from "../hooks/useLeret.js"
import { hariDari, mingguBulan, tambahHari, tarikhPenuh } from "../biro/tarikh.js"
import TabMinggu from "./TabMinggu.jsx"

const PENDEK = { Ahad: "Ahd", Isnin: "Isn", Selasa: "Sel", Rabu: "Rab", Khamis: "Kha", Jumaat: "Jum", Sabtu: "Sab" }

/** Pilih minggu dan hari dalam jadual kuliah, sama dalam aplikasi dan pautan. `hari` = ISO yang dipilih; `pada(iso)` = [{ slot }] pada hari itu;
 *  `sebelah(arah)` = rekod bulan bersebelahan; `onBulan(rekod, { posisi })` membuka bulan itu; `rekodIni` = rekod bulan semasa (pilihan). */
export default function PilihHari({ bulan, hari, hariIni, pada, onHari, sebelah, onBulan, rekodIni }) {
  const { C } = useTheme()
  const { ke, dari } = mingguBulan(hari)
  const dalamBulan = iso => iso.startsWith(bulan)
  const minggu = [0, 1, 2, 3, 4, 5, 6].map(n => tambahHari(dari, n))
  const hariMinggu = minggu.filter(dalamBulan)
  const adaSebelum = hariMinggu.some(h => h < hari && pada(h).length)
  const bolehUndur = ke > 1 || !!sebelah(-1)
  const bolehMaju = dalamBulan(tambahHari(dari, 7)) || !!sebelah(1)
  /** Hari yang dipilih apabila berpindah ke minggu sebelah; undefined jika minggu itu di luar bulan ini. */
  function hariSebelah(arah) {
    const pilihan = [0, 1, 2, 3, 4, 5, 6].map(n => tambahHari(dari, arah * 7 + n)).filter(dalamBulan)
    return pilihan.includes(hariIni) ? hariIni : pilihan[0]
  }
  const akhirBulan = new Date(+bulan.slice(0, 4), +bulan.slice(5), 0).getDate()
  const semuaMinggu = Array.from({ length: Math.ceil(akhirBulan / 7) }, (_, i) => ({ ke: i + 1, julat: [...new Set([i * 7 + 1, Math.min(i * 7 + 7, akhirBulan)])].join("–") }))
  const keMinggu = i => { if (i !== ke - 1) onHari(hariSebelah(i - ke + 1)) }
  function pindah(arah) {
    const h = hariSebelah(arah)
    if (h) return onHari(h)
    const rekod = sebelah(arah)
    return rekod ? onBulan(rekod, { posisi: arah < 0 ? "akhir" : undefined }) : false
  }
  // Leret pada jalur hari = tukar minggu
  const { bekas, landasan, jiran } = useLeretGelongsor({ kunci: dari, ada: arah => (arah < 0 ? bolehUndur : bolehMaju), pindah, sela: 24 })
  const keHariIni = () => (dalamBulan(hariIni) ? onHari(hariIni) : onBulan(rekodIni))

  const pautan = { minHeight: 44, border: "none", background: "none", padding: 0, color: C.navyTxt, fontSize: 15, fontWeight: "700", fontFamily: "inherit", cursor: "pointer" }
  const jalurHari = (hari7, dipilih) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
      {hari7.map(iso => {
        const ada = dalamBulan(iso), pilih = iso === dipilih, kini = iso === hariIni, hariItu = ada ? pada(iso) : [], bil = hariItu.length
        return (
          <button key={iso} type="button" disabled={!ada} onClick={() => onHari(iso)} aria-pressed={pilih}
            aria-label={`${hariDari(iso)} ${tarikhPenuh(iso)}${kini ? ", hari ini" : ""}, ${bil} kuliah`}
            style={{ height: 72, padding: 0, borderRadius: 16, border: `2px solid ${kini ? C.gold : pilih ? C.navy : C.border}`, background: pilih ? C.navy : C.card, color: pilih ? "white" : C.txt, opacity: ada ? 1 : 0.35, fontFamily: "inherit", cursor: ada ? "pointer" : "default", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }}>
            <span style={{ fontSize: 13, fontWeight: "600", lineHeight: 1.2 }}>{PENDEK[hariDari(iso)]}</span>
            <span style={{ fontSize: 18, fontWeight: "800", lineHeight: 1.2 }}>{+iso.slice(8)}</span>
            <span aria-hidden="true" style={{ height: 7, display: "flex", gap: 3 }}>{hariItu.slice(0, 3).map(x => <span key={x.slot.id} style={{ width: 7, height: 7, borderRadius: 4, background: pilih ? "white" : C.titik[WAKTU_RONA[x.slot.waktu]] || C.txtMuted }} />)}</span>
          </button>
        )
      })}
    </div>
  )
  return (
    <>
      <div ref={bekas}>
      <TabMinggu minggu={semuaMinggu} ke={ke - 1} onKe={keMinggu} style={{ padding: 0 }} />

      <div style={{ overflowX: "clip", margin: "10px -20px 8px", padding: "0 20px" }}>
        <div ref={landasan} style={{ position: "relative" }}>
          {jalurHari(minggu, hari)}
          {jiran && <div inert aria-hidden="true" style={jiran.gaya}>{hariSebelah(jiran.arah) ? jalurHari(minggu.map(iso => tambahHari(iso, jiran.arah * 7)), hariSebelah(jiran.arah))
            : <div style={{ height: "100%", display: "grid", placeItems: "center", borderRadius: 16, background: C.card, border: `1px solid ${C.border}`, color: C.txt, fontSize: 18, fontWeight: "800" }}>{sebelah(jiran.arah)?.label}</div>}</div>}
        </div>
      </div>
      </div>

      {(adaSebelum || !hariMinggu.includes(hariIni)) && (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          {adaSebelum ? <button type="button" onClick={() => onHari(hariMinggu[0])} style={pautan}>Lihat dari {hariDari(hariMinggu[0])}</button> : <span />}
          {!hariMinggu.includes(hariIni) && rekodIni && <button type="button" onClick={keHariIni} style={pautan}>Ke hari ini</button>}
        </div>
      )}
    </>
  )
}

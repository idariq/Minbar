import { useState } from "react"
import { Copy, Image, Trash2, Upload, X } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { Baris, Tanda } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Muka from "./Muka.jsx"
import { WAKTU_OPTS } from "../konstanta.js"
import { muatNaikGambar } from "../muatNaik.js"
import { bertindih, cadanganNama, denganTetamu, saguhatiPengerusi, teksProgram, tetamuSlot } from "../programBesar.js"
import { cariPenceramahDalam } from "../slot.js"
import { hariDari, tarikhKeISO } from "../tarikh.js"

/** Borang satu program besar: penceramah jemputan dan poster disimpan dalam program itu sahaja.
 *  `baharu` dan `onSiap` sama dengan BorangSlot; `onUbah` menerima patch, atau fungsi (slot terkini → patch). */
export default function BorangProgram({ slot, bulan, baharu, data, masaLalai, penceramahList, onUbah, onSiap, onTutup, onPadam, onBiasa, onPoster, posterSedia }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [kadarBiro, setKadarBiro] = useState(0) // jumlah sebelum bertukar kepada Pengerusi, jika tersalah tekan
  const [memuat, setMemuat] = useState("") // "poster" atau id penceramah yang gambarnya sedang dimuat naik
  const [adaSarapan] = useState(slot.sarapan > 0) // hanya kuliah yang dijadikan program besar
  const medan = { width: "100%", minHeight: 50, padding: "10px 14px", borderRadius: 14, border: `1px solid ${C.medanTepi}`, background: C.medan, color: C.txt, fontSize: 16, fontFamily: "inherit", boxSizing: "border-box" }
  const dua = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }
  const pautan = { minHeight: 44, display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 15, fontWeight: "700", color: C.navyTxt }
  const tajuk = { fontSize: 17, fontWeight: "700", color: C.txt, margin: "0 0 10px" }
  const seksyen = { borderTop: `1px solid ${C.border}`, paddingTop: 16 }
  const iso = tarikhKeISO(slot.tarikh, bulan), tetamu = tetamuSlot(slot)
  const kuliahSama = bertindih(data, slot, bulan)
  const namaList = penceramahList.map(p => p.nama)

  const ubahTetamu = fn => onUbah(s => denganTetamu(fn(tetamuSlot(s)))) // daripada slot terkini: muat naik gambar mungkin siap selepas perubahan lain
  const orang = nama => ({ nama: nama.trim(), idPenceramah: cariPenceramahDalam(penceramahList, nama)?.id || "" })

  async function muatNaik(ev, kunci, laluan, pilihan, siap) {
    const fail = ev.target.files[0]
    ev.target.value = "" // fail yang sama boleh dipilih semula
    if (!fail || memuat) return
    setMemuat(kunci)
    try { siap(await muatNaikGambar(fail, `program/${slot.id}-${laluan}`, pilihan)) } catch (e) { notis(e.message) } finally { setMemuat("") }
  }
  const pilihFail = (label, teks, kunci, onPilih) => (
    <label style={{ ...pautan, opacity: memuat ? 0.6 : 1 }}>
      <Upload size={20} aria-hidden="true" />{memuat === kunci ? "Memuat naik…" : teks}
      <input type="file" accept="image/*" aria-label={label} className="sr-only" onChange={onPilih} disabled={!!memuat} />
    </label>
  )
  const terus = saguhatiPengerusi(slot)
  function pemberi(pengerusi) {
    if (pengerusi === terus) return
    if (pengerusi) setKadarBiro(Number(slot.kadar) || 0)
    onUbah({ saguhatiPengerusi: pengerusi, kadar: pengerusi ? 0 : kadarBiro })
  }
  async function salin() {
    try { await navigator.clipboard.writeText(teksProgram(slot, { iso, masa: slot.masaKustom || masaLalai, masjid: data.masjid })); notis("Maklumat disalin. Tampal dalam WhatsApp.", "ok") }
    catch { notis("Maklumat tidak dapat disalin.") }
  }
  const nombor = (label, kunci) => (
    <Baris label={label}>
      <input aria-label={label} type="number" inputMode="numeric" min={0} value={slot[kunci] ?? 0} onFocus={e => e.target.select()} onChange={e => onUbah({ [kunci]: Number(e.target.value) || 0 })} style={medan} />
    </Baris>
  )

  return (
    <Helaian tajuk="Program besar" sub={baharu ? null : "Perubahan disimpan secara automatik"} onTutup={onTutup}>
      <Baris label="Nama program">
        <Lungsur bebas penuh label="Nama program" tajuk="Pilih atau taip nama" kosong="Pilih atau taip nama" nilai={slot.jenisProgram || ""} onUbah={v => onUbah({ jenisProgram: v.trim() })} pilihan={cadanganNama(iso)} style={medan} />
      </Baris>
      <div style={dua}>
        <Baris label="Tarikh">
          <input aria-label="Tarikh program" type="date" value={iso} min={`${bulan}-01`} max={`${bulan}-${new Date(+bulan.slice(0, 4), +bulan.slice(5), 0).getDate()}`}
            onChange={e => { const v = e.target.value; onUbah({ tarikh: v, ...(v ? { hari: hariDari(v) } : {}) }) }} style={medan} />
        </Baris>
        <Baris label="Waktu"><Lungsur label="Waktu" nilai={slot.waktu} onUbah={v => onUbah({ waktu: v })} pilihan={WAKTU_OPTS} style={medan} /></Baris>
      </div>
      {kuliahSama && (
        <div role="note" style={{ padding: 14, borderRadius: 16, background: C.warningLt, color: C.warningTxt, fontSize: 15, fontWeight: "600", lineHeight: 1.45 }}>
          {kuliahSama} juga ada pada waktu ini. Tangguhkan kuliah itu jika program ini menggantikannya.
        </div>
      )}
      <Baris label="Masa">
        <input aria-label="Masa" value={slot.masaKustom || ""} onChange={e => onUbah({ masaKustom: e.target.value })} placeholder={masaLalai || "cth: 7.00 malam hingga selesai"} style={medan} />
      </Baris>
      <Baris label="Tajuk atau tema">
        <input aria-label="Tajuk atau tema" value={slot.pengisian || ""} onChange={e => onUbah({ pengisian: e.target.value })} placeholder="Jika ada" style={medan} />
      </Baris>

      <section style={seksyen}>
        <h3 style={tajuk}>Penceramah</h3>
        {tetamu.map(t => {
          const diSenarai = cariPenceramahDalam(penceramahList, t.nama)?.gambar_url, url = t.gambar || diSenarai
          return (
            <div key={t.id} style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
              <Muka nama={t.nama} url={url} saiz={52} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <Lungsur bebas penuh label="Nama penceramah" tajuk="Pilih atau taip nama" nilai={t.nama} pilihan={namaList} style={medan}
                  onUbah={v => ubahTetamu(s => (v.trim() ? s.map(x => (x.id === t.id ? { ...x, ...orang(v) } : x)) : s.filter(x => x.id !== t.id)))} />
                {pilihFail(`Gambar ${t.nama}`, url ? "Tukar gambar" : "Muat naik gambar", t.id, e => muatNaik(e, t.id, t.id, { maks: 1000, lutsinar: true }, gambar => ubahTetamu(s => s.map(x => (x.id === t.id ? { ...x, gambar } : x)))))}
              </div>
              <button type="button" aria-label={`Buang ${t.nama}`} onClick={() => ubahTetamu(s => s.filter(x => x.id !== t.id))} style={{ width: 44, height: 50, marginRight: -10, border: "none", background: "none", color: C.danger, cursor: "pointer", display: "grid", placeItems: "center" }}><X size={22} aria-hidden="true" /></button>
            </div>
          )
        })}
        <Lungsur bebas label="Tambah penceramah" tajuk="Pilih atau taip nama" kosong={tetamu.length ? "+ Tambah seorang lagi" : "Pilih atau taip nama"} nilai="" pilihan={namaList.filter(n => !tetamu.some(t => t.nama === n))} style={medan}
          onUbah={v => v.trim() && ubahTetamu(s => [...s, { id: crypto.randomUUID(), gambar: "", ...orang(v) }])} />
        <div style={{ fontSize: 13, color: C.txtMuted, marginTop: 4, lineHeight: 1.4 }}>Nama baharu disimpan dalam program ini sahaja.</div>
      </section>

      <Baris label="Saguhati diberi oleh" petunjuk={terus ? "Pengerusi memberi terus kepada penceramah. Tiada saguhati ditolak daripada baki Biro." : null}>
        <div role="group" aria-label="Saguhati diberi oleh" style={{ display: "flex", gap: 5, padding: 5, borderRadius: 19, background: C.bg, border: `1px solid ${C.border}` }}>
          {[[false, "Biro"], [true, "Pengerusi"]].map(([nilai, label]) => (
            <button key={label} type="button" aria-pressed={terus === nilai} onClick={() => pemberi(nilai)} style={{ flex: 1, minHeight: 46, borderRadius: 14, border: "none", cursor: "pointer", fontSize: 15, fontWeight: "700", fontFamily: "inherit", background: terus === nilai ? C.navy : "transparent", color: terus === nilai ? "white" : C.txt }}>{label}</button>
          ))}
        </div>
      </Baris>
      {(!terus || adaSarapan) && (
        <div style={dua}>
          {!terus && nombor("Saguhati (RM)", "kadar")}
          {adaSarapan && nombor("Sarapan (RM)", "sarapan")}
        </div>
      )}
      <Baris label="Nota ringkas" petunjuk="Dipaparkan di jadual dan portal.">
        <input aria-label="Nota ringkas" value={slot.notaProgram || ""} onChange={e => onUbah({ notaProgram: e.target.value })} placeholder="cth: Jamuan selepas Maghrib" style={medan} />
      </Baris>
      <Baris label="Atur cara" petunjuk="Untuk pereka poster sahaja.">
        <textarea aria-label="Atur cara" rows={3} value={slot.aturCara || ""} onChange={e => onUbah({ aturCara: e.target.value })} placeholder={"cth:\n7.15 malam: Solat Maghrib\n7.45 malam: Ceramah"} style={{ ...medan, resize: "vertical", lineHeight: 1.45 }} />
      </Baris>

      <section style={seksyen}>
        <h3 style={tajuk}>Poster</h3>
        {onPoster && !slot.posterUrl && <Butang ikon={Image} onClick={onPoster} disabled={!posterSedia} style={{ marginBottom: 10 }}>{posterSedia ? "Lihat poster" : "Menjana…"}</Butang>}
        <div style={{ fontSize: 14, lineHeight: 1.45, color: C.txtMuted, marginBottom: 10 }}>{slot.posterUrl ? "Poster yang dimuat naik digunakan." : baharu ? "Minbar menyediakan poster selepas program ditambah, dan boleh diubah. Jika ada poster sendiri, muat naik di sini." : "Jika ada poster sendiri, muat naik di sini untuk menggantikannya."}</div>
        <Butang varian="sekunder" ikon={Copy} onClick={salin} style={{ color: C.navyTxt, fontSize: 15 }}>Salin maklumat untuk pereka</Butang>
        {slot.posterUrl && <img src={slot.posterUrl} alt="Poster program" style={{ display: "block", maxWidth: "100%", maxHeight: 280, margin: "14px auto 0", borderRadius: 12, border: `1px solid ${C.border}` }} />}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0 16px", marginTop: 8 }}>
          {pilihFail("Poster siap", slot.posterUrl ? "Tukar poster" : "Muat naik poster siap", "poster", e => muatNaik(e, "poster", "poster", { maks: 2400 }, posterUrl => onUbah({ posterUrl })))}
          {slot.posterUrl && <button type="button" onClick={() => onUbah({ posterUrl: "" })} style={{ ...pautan, border: "none", background: "none", padding: 0, fontFamily: "inherit", color: C.danger }}><Trash2 size={18} aria-hidden="true" /> Buang poster</button>}
        </div>
      </section>

      {!baharu && (
        <div style={seksyen}>
          {(slot.sebenar || slot.status) && (!terus || slot.sarapan > 0) && <Tanda label={terus ? "Sarapan sudah dibayar" : "Saguhati sudah diberikan"} nilai={slot.sebenar} onUbah={v => onUbah({ sebenar: v })} />}
          <Tanda label="Tangguhkan dalam jadual (dipaparkan sebagai ditangguhkan)" nilai={slot.ditangguhJadual} onUbah={v => onUbah({ ditangguhJadual: v })} />
          {slot.ditangguhJadual && (
            <Baris label="Sebab ditangguhkan"><input aria-label="Sebab ditangguhkan" value={slot.ganti || ""} onChange={e => onUbah({ ganti: e.target.value })} placeholder="Jika perlu" style={medan} /></Baris>
          )}
        </div>
      )}
      <Butang onClick={onSiap} disabled={!!memuat || (baharu && !slot.jenisProgram)} style={{ minHeight: 52, borderRadius: 16, fontSize: 16 }}>{memuat ? "Memuat naik…" : baharu ? "Tambah ke jadual" : "Siap"}</Butang>
      {onBiasa && <Butang varian="hantu" onClick={onBiasa} style={{ color: C.navyTxt, fontSize: 15 }}>Tukar kepada kuliah biasa</Butang>}
      {onPadam && <Butang varian="hantu" ikon={Trash2} onClick={onPadam} style={{ color: C.danger, fontSize: 15 }}>Padam program</Butang>}
    </Helaian>
  )
}

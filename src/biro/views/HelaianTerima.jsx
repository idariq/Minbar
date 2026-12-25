import { useState } from "react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { cadanganTerimaan, kiraLejar, terimaanKosong } from "../lejar.js"
import { teksSah } from "../serahan.js"
import { formatTarikh } from "../tarikh.js"

const besar = { minHeight: 68, fontSize: 30, fontWeight: 800, borderRadius: 18 }
const biasa = { minHeight: 50, fontSize: 16, borderRadius: 14 }
const siap = { minHeight: 52, borderRadius: 16, fontSize: 16 }
const angka = v => v.replace(/\D/g, "").slice(0, 6)

/** Rekod wang yang diberi bendahari. `asal` = terimaan yang disunting (null = baharu). */
export function HelaianTerima({ data, bulan, asal, hariIni, kemas, sahkan, onSahkan, onTutup }) {
  const { C } = useTheme()
  const [b, setB] = useState(() => (asal ? { ...asal, jumlah: String(asal.jumlah), nota: asal.nota || "" } : { ...terimaanKosong(hariIni), jumlah: "" }))
  const jumlah = Number(b.jumlah) || 0
  const lain = (data.terimaan || []).filter(t => t.id !== b.id)
  // Cadangan hanya mengira kuliah bulan ini: potong minggu yang merentas bulan
  const mula = `${bulan}-01`, akhir = `${bulan}-${new Date(+bulan.slice(0, 4), +bulan.slice(5), 0).getDate()}`
  const kesan = jumlah > 0 && b.tarikh ? kiraLejar({ ...data, terimaan: [...lain, { ...b, jumlah }] }, bulan).perTerima[b.id] : null

  // Jumlah atau tarikh berubah → pengesahan bendahari dan julat kuliah terbatal
  const berubah = !asal || jumlah !== Number(asal.jumlah) || b.tarikh !== asal.tarikh
  const kekal = asal && !berubah ? asal : {}

  function simpan() {
    kemas(d => {
      d.terimaan = [...(d.terimaan || []).filter(t => t.id !== b.id), { ...kekal, id: b.id, tarikh: b.tarikh, jumlah, nota: b.nota.trim() }]
        .sort((x, y) => (x.tarikh || "").localeCompare(y.tarikh || ""))
    })
    onTutup()
  }
  async function padam() {
    if (!(await sahkan({ tajuk: "Padam terimaan ini?", mesej: `RM ${asal.jumlah} pada ${formatTarikh(asal.tarikh)} akan dibuang dan baki dikira semula.`, labelYa: "Padam", bahaya: true }))) return
    kemas(d => { d.terimaan = (d.terimaan || []).filter(t => t.id !== b.id) })
    onTutup()
  }

  return (
    <Helaian tajuk={asal ? "Ubah terimaan" : "Terima wang"} onTutup={onTutup}>
      <Medan label="Berapa bendahari beri? (RM)" inputMode="numeric" value={b.jumlah} onChange={e => setB({ ...b, jumlah: angka(e.target.value) })} jarak={0} style={besar} />
      {cadanganTerimaan(data, bulan, b.tarikh).map(c => (
        <Butang key={c.isnin} varian="sekunder" onClick={() => setB({ ...b, jumlah: String(c.jumlah) })} style={{ ...siap, fontSize: 15 }}>
          {c.label} ({formatTarikh(c.isnin < mula ? mula : c.isnin)} – {formatTarikh(c.ahad > akhir ? akhir : c.ahad)}) RM {c.jumlah}
        </Butang>
      ))}
      <Medan label="Tarikh terima" type="date" value={b.tarikh} onChange={e => setB({ ...b, tarikh: e.target.value })} jarak={0} style={biasa} />
      <Medan label="Nota (jika perlu)" value={b.nota} onChange={e => setB({ ...b, nota: e.target.value })} jarak={0} style={biasa} />
      {kesan && (
        <p aria-live="polite" style={{ margin: 0, fontSize: 16, lineHeight: 1.5, fontWeight: "600", color: C.txt }}>
          {kesan.ganti > 0 && <>RM {kesan.ganti} menggantikan wang anda sendiri.<br /></>}
          RM {kesan.masuk} masuk ke duit di tangan.
        </p>
      )}
      {asal?.disahkan && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, fontWeight: "600", color: berubah ? C.warningTxt : C.greenTxt }}>{berubah ? "Jumlah atau tarikh berubah. Bendahari perlu sahkan semula." : `${teksSah(asal)}.`}</p>}
      {asal && !asal.disahkan && !berubah && <Butang varian="sekunder" onClick={() => onSahkan(asal.id)} style={siap}>Tunjuk kepada bendahari untuk sahkan</Butang>}
      <Butang disabled={!jumlah || !b.tarikh} onClick={simpan} style={siap}>Simpan</Butang>
      {asal && <Butang varian="hantu" onClick={padam} style={{ color: C.danger, fontSize: 15 }}>Padam terimaan</Butang>}
    </Helaian>
  )
}

/** Tetapkan baki yang dibawa dari bulan lalu (positif = duit di tangan, negatif = tuntutan). */
export function HelaianBukaan({ data, kemas, onTutup }) {
  const { C } = useTheme()
  const asal = Number(data.lejar?.bukaan) || 0
  const [jenis, setJenis] = useState(asal < 0 ? -1 : 1)
  const [nilai, setNilai] = useState(String(Math.abs(asal)))
  function simpan() {
    const bukaan = jenis * (Number(nilai) || 0) || 0
    if (bukaan !== asal) kemas(d => { d.lejar = { ...(d.lejar || {}), bukaan, bukaanManual: true } })
    onTutup()
  }
  return (
    <Helaian tajuk="Dibawa dari bulan lalu" sub="Diisi secara automatik. Ubah hanya jika tidak tepat." onTutup={onTutup}>
      <div role="group" aria-label="Jenis baki" style={{ display: "flex", gap: 5, padding: 5, borderRadius: 19, background: C.bg, border: `1px solid ${C.border}` }}>
        {[[1, "Duit di tangan"], [-1, "Tuntutan"]].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={jenis === k} onClick={() => setJenis(k)} style={{ flex: 1, minHeight: 50, borderRadius: 14, border: "none", cursor: "pointer", fontSize: 16, fontWeight: "700", fontFamily: "inherit", background: jenis === k ? C.navy : "transparent", color: jenis === k ? "white" : C.txt }}>{l}</button>
        ))}
      </div>
      <Medan label="Jumlah (RM)" inputMode="numeric" value={nilai} onChange={e => setNilai(angka(e.target.value))} jarak={0} style={besar}
        petunjuk={jenis < 0 ? "Wang anda sendiri yang belum diganti bendahari." : "Wang bendahari yang masih ada pada anda."} />
      <Butang onClick={simpan} style={siap}>Simpan</Butang>
    </Helaian>
  )
}

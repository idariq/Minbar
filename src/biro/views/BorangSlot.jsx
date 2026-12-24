import { useId } from "react"
import { Trash2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import { DEFAULT_PROGRAM, PROGRAM_OPTS, WAKTU_OPTS } from "../konstanta.js"
import { kitabTeks } from "../program.js"
import { hariDari, tarikhKeISO } from "../tarikh.js"
import { bolehSarapan, bolehTasbih, ubahanProgram } from "../templat.js"

const teksPengisian = x => [x.pengisian, kitabTeks(x)].filter(Boolean).join(" – ")

function Baris({ label, petunjuk, children }) {
  const { C } = useTheme()
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 14, fontWeight: "700", color: C.txt, marginBottom: 5 }}>{label}</div>
      {children}
      {petunjuk && <div style={{ fontSize: 13, color: C.txtMuted, marginTop: 4, lineHeight: 1.4 }}>{petunjuk}</div>}
    </div>
  )
}

function Tanda({ label, nilai, onUbah }) {
  const { C } = useTheme()
  const id = useId()
  return (
    <label htmlFor={id} style={{ minHeight: 48, display: "flex", alignItems: "center", gap: 12, fontSize: 15, lineHeight: 1.35, color: C.txt, cursor: "pointer" }}>
      <input id={id} type="checkbox" checked={!!nilai} onChange={e => onUbah(e.target.checked)} style={{ width: 24, height: 24, flexShrink: 0, accentColor: C.navy }} />
      {label}
    </label>
  )
}

/** Borang butiran satu kuliah. `onUbah(patch)` dipanggil setiap perubahan (kuliah sedia ada disimpan automatik).
 *  `baharu` = draf: hanya ditambah ke jadual bila `onSiap` ditekan. */
export default function BorangSlot({ slot, bulan, baharu, masaLalai, masaTemplat, modLejar, penceramahList, cariPenceramah, onUbah, onTambahPenceramah, onSiap, onTutup, onPadam }) {
  const { C } = useTheme()
  const medan = { width: "100%", minHeight: 50, padding: "10px 14px", borderRadius: 14, border: `1px solid ${C.border}`, background: C.bg, color: C.txt, fontSize: 16, fontFamily: "inherit", boxSizing: "border-box" }
  const dua = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }
  const profil = cariPenceramah(slot.penceramah)
  const pilihanPengisian = slot.programRasmi ? [] : (profil?.pengisian_list || []).filter(teksPengisian)

  function pilihPenceramah(nama) {
    if (nama === "__baru__") return onTambahPenceramah()
    const p = cariPenceramah(nama)
    const senarai = (p?.pengisian_list || []).filter(teksPengisian)
    onUbah({ penceramah: nama, idPenceramah: p?.id || "", ...(senarai.length === 1 ? { pengisian: teksPengisian(senarai[0]) } : senarai.length > 1 ? { pengisian: "" } : {}) })
  }
  const nombor = (label, kunci) => (
    <Baris label={label}>
      <input aria-label={label} type="number" inputMode="numeric" min={0} value={slot[kunci] ?? 0} onFocus={e => e.target.select()} onChange={e => onUbah({ [kunci]: Number(e.target.value) || 0 })} style={medan} />
    </Baris>
  )

  return (
    <Helaian tajuk={baharu ? "Tambah kuliah" : "Ubah butiran"} sub={baharu ? null : "Perubahan disimpan secara automatik"} onTutup={onTutup}>
      <div style={dua}>
        <Baris label="Tarikh">
          <input aria-label="Tarikh kuliah" type="date" value={tarikhKeISO(slot.tarikh, bulan)} min={`${bulan}-01`} max={`${bulan}-${new Date(+bulan.slice(0, 4), +bulan.slice(5), 0).getDate()}`}
            onChange={e => { const v = e.target.value; onUbah({ tarikh: v, ...(v ? { hari: hariDari(v) } : {}) }) }} style={medan} />
        </Baris>
        <Baris label="Waktu"><Lungsur label="Waktu" nilai={slot.waktu} onUbah={v => onUbah({ waktu: v, jenisProgram: "" })} pilihan={WAKTU_OPTS} style={medan} /></Baris>
      </div>
      <Baris label="Program">
        <Lungsur label="Program" nilai={slot.jenisProgram || ""} onUbah={v => onUbah({ jenisProgram: v, ...ubahanProgram(v) })} style={medan}
          pilihan={[{ nilai: "", label: DEFAULT_PROGRAM[slot.waktu] || "Pilih program" }, ...PROGRAM_OPTS.filter(o => (o?.nilai ?? o) !== DEFAULT_PROGRAM[slot.waktu] || o === slot.jenisProgram)]} />
      </Baris>
      <Baris label="Penceramah">
        <Lungsur cari label="Penceramah" tajuk="Pilih penceramah" kosong="Belum ada penceramah" nilai={profil?.nama ?? slot.penceramah} onUbah={pilihPenceramah} style={medan}
          pilihan={[
            { nilai: "", label: "Belum ada penceramah" },
            ...(slot.penceramah && !profil ? [{ nilai: slot.penceramah, label: `${slot.penceramah} (tiada dalam Rujukan)` }] : []),
            ...penceramahList.map(p => ({ nilai: p.nama, label: p.nama })),
            { nilai: "__baru__", label: "+ Tambah penceramah baharu" },
          ]} />
      </Baris>
      <Baris label="Pengisian atau kitab" petunjuk={pilihanPengisian.length === 1 ? "Ikut Rujukan penceramah ini." : null}>
        {pilihanPengisian.length === 1 ? <div style={{ ...medan, display: "flex", alignItems: "center", lineHeight: 1.4 }}>{teksPengisian(pilihanPengisian[0])}</div>
          : pilihanPengisian.length > 1 ? <Lungsur label="Pengisian atau kitab" kosong="Pilih pengisian" nilai={slot.pengisian} onUbah={v => onUbah({ pengisian: v })} pilihan={[{ nilai: "", label: "Belum dipilih" }, ...pilihanPengisian.map(teksPengisian)]} style={medan} />
            : <input aria-label="Pengisian atau kitab" value={slot.pengisian || ""} onChange={e => onUbah({ pengisian: e.target.value })} placeholder="cth: Sirah Nabawiyah" style={medan} />}
      </Baris>
      <Baris label="Masa" petunjuk={masaTemplat ? "Jika kosong, masa tidak dipaparkan." : "Jika kosong, ikut tetapan Masa kuliah."}>
        <input aria-label="Masa" value={slot.masaKustom || ""} onChange={e => onUbah({ masaKustom: e.target.value })} placeholder={masaLalai || "cth: 9.00 pagi – 10.30 pagi"} style={medan} />
      </Baris>
      {!slot.muslimat && (
        <div style={dua}>
          {nombor("Saguhati (RM)", "kadar")}
          {bolehSarapan(slot.waktu, slot.jenisProgram) && nombor("Sarapan (RM)", "sarapan")}
        </div>
      )}
      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
        {!baharu && !slot.muslimat && (slot.sebenar || slot.status) && <Tanda label="Saguhati sudah diberikan" nilai={slot.sebenar} onUbah={v => onUbah({ sebenar: v })} />}
        {(slot.jenisProgram === "Kelas Muslimat" || slot.muslimat) && <Tanda label="Kuliah muslimat (saguhati diuruskan HELWA)" nilai={slot.muslimat} onUbah={v => onUbah({ muslimat: v })} />}
        {bolehTasbih(slot.waktu, slot.jenisProgram) && <Tanda label="Didahului solat tasbih" nilai={slot.solatTasbih} onUbah={v => onUbah({ solatTasbih: v })} />}
        <Tanda label="Program rasmi (ditanda khas dalam jadual)" nilai={slot.programRasmi} onUbah={v => onUbah({ programRasmi: v })} />
        {!baharu && <Tanda label="Tangguhkan dalam jadual (dipaparkan sebagai ditangguhkan)" nilai={slot.ditangguhJadual} onUbah={v => onUbah({ ditangguhJadual: v })} />}
      </div>
      {(slot.programRasmi || (slot.jenisProgram || "").startsWith("Program ")) && (
        <Baris label="Nota program" petunjuk="Dipaparkan di jadual dan portal.">
          <input aria-label="Nota program" value={slot.notaProgram || ""} onChange={e => onUbah({ notaProgram: e.target.value })} placeholder="cth: Jamuan selepas Maghrib" style={medan} />
        </Baris>
      )}
      {!baharu && !slot.ditangguhJadual && slot.status !== "Ganti" && slot.status !== "Tangguh" && (
        <Baris label="Nota"><input aria-label="Nota" value={slot.ganti || ""} onChange={e => onUbah({ ganti: e.target.value })} placeholder="Jika perlu" style={medan} /></Baris>
      )}
      {!baharu && !modLejar && slot.status === "Tangguh" && (
        <Baris label="Saguhati dianjak ke" petunjuk="Dikira sendiri jika kosong."><input aria-label="Saguhati dianjak ke" value={slot.anjakanKe || ""} onChange={e => onUbah({ anjakanKe: e.target.value })} placeholder="cth: 8 Jun Isnin Maghrib" style={medan} /></Baris>
      )}
      {!baharu && !modLejar && slot.sebenar && (
        <Baris label="Saguhati dianjak dari" petunjuk="Jika dibayar guna saguhati kuliah yang ditangguh."><input aria-label="Saguhati dianjak dari" value={slot.anjakanDari || ""} onChange={e => onUbah({ anjakanDari: e.target.value })} placeholder="cth: 1 Jun Isnin Maghrib" style={medan} /></Baris>
      )}
      {slot.ditangguhJadual && (
        <Baris label="Sebab ditangguhkan">
          <input aria-label="Sebab ditangguhkan" value={slot.ganti || ""} onChange={e => onUbah({ ganti: e.target.value })} placeholder="Jika perlu" style={medan} />
        </Baris>
      )}
      <Butang onClick={onSiap} style={{ minHeight: 52, borderRadius: 16, fontSize: 16 }}>{baharu ? "Tambah ke jadual" : "Siap"}</Butang>
      {!baharu && <Butang varian="hantu" ikon={Trash2} onClick={onPadam} style={{ color: C.danger, fontSize: 15 }}>Padam kuliah</Butang>}
    </Helaian>
  )
}
